<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Flag;
use App\Models\Guards\Guard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class FlagController extends Controller
{
    /**
     * The polymorphic spellings `flaggable_type` has held for guards and users.
     *
     * The create form posts the short `guard` / `user`; the Down and Incident
     * services write the fully-qualified class name. A plain
     * `where('flaggable_type', 'guard')` would therefore miss every row those
     * services wrote, so the type filter matches the whole set.
     */
    private const FLAGGABLE_TYPES = [
        'guard' => ['guard', 'Guard', \App\Models\Guards\Guard::class],
        'user' => ['user', 'User', \App\Models\User::class],
    ];

    public function index(Request $request)
    {
        $query = Flag::with(['flaggable', 'reporter', 'reviewer'])->latest();

        $status = $request->filled('status') ? (string) $request->input('status') : '';
        $type = $request->filled('type') ? (string) $request->input('type') : '';

        if ($status !== '') {
            $query->where('status', $status);
        }

        if (isset(self::FLAGGABLE_TYPES[$type])) {
            $query->whereIn('flaggable_type', self::FLAGGABLE_TYPES[$type]);
        }

        if ($request->boolean('my_flags') && $request->user()) {
            $query->where('reported_by', $request->user()->id);
        }

        $flags = $query->paginate(20)->withQueryString();

        $user = $request->user();
        $canReview = false;
        if ($user) {
            $canReview = $user->can('review flags')
                || (method_exists($user, 'hasAnyRole') && $user->hasAnyRole([
                    'super_admin', 'control_room_operator', 'operations_officer', 'supervisor',
                ]));
        }

        // Compute stats from all flags (not just current page)
        $stats = [
            'total' => Flag::count(),
            'pending_review' => Flag::where('status', 'pending_review')->count(),
            'under_review' => Flag::where('status', 'under_review')->count(),
            'resolved' => Flag::where('status', 'resolved')->count(),
        ];

        return Inertia::render('ControlRoom/Flags/Index', [
            'flags' => $flags,
            'guards' => Guard::query()->where('status', 'active')->orderBy('name')->get(['id', 'name']),
            'statuses' => Flag::STATUSES,
            'canReview' => $canReview,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'type' => isset(self::FLAGGABLE_TYPES[$type]) ? $type : '',
            ],
        ]);
    }

    public function create()
    {
        // The UI currently provides a modal create form; keep route in case it's needed
        return Inertia::render('ControlRoom/Flags/Create');
    }

    public function store(Request $request)
    {
        $type = (string) $request->input('flaggable_type');
        $table = $type === 'guard' ? 'guards' : 'users';

        $validated = $request->validate([
            'flaggable_type' => ['required', Rule::in(array_keys(self::FLAGGABLE_TYPES))],
            'flaggable_id' => ['required_if:flaggable_type,user', 'nullable', 'integer', Rule::exists($table, 'id')],
            'flaggable_ids' => ['exclude_unless:flaggable_type,guard', 'required', 'array', 'min:1', 'max:100'],
            'flaggable_ids.*' => ['required', 'integer', 'distinct', Rule::exists($table, 'id')],
            'reason' => 'required|string|max:255',
            'details' => 'required|string',
            'client_id' => 'nullable|exists:clients,id',
        ]);

        $targetIds = $validated['flaggable_type'] === 'guard'
            ? $validated['flaggable_ids']
            : [(int) $validated['flaggable_id']];

        $flags = DB::transaction(function () use ($validated, $targetIds) {
            return collect($targetIds)->map(fn (int $targetId) => Flag::create([
                'flaggable_type' => $validated['flaggable_type'],
                'flaggable_id' => $targetId,
                'reason' => $validated['reason'],
                'details' => $validated['details'],
                'reported_by' => auth()->id(),
                'status' => 'pending_review',
                'meta' => [],
            ]));
        });

        if ($flags->count() === 1) {
            return redirect()->route('control-room.flags.show', $flags->first())
                ->withSuccess('Flag created successfully.');
        }

        return redirect()->route('control-room.flags.index')
            ->withSuccess($flags->count().' flags created successfully.');
    }

    public function show(Flag $flag)
    {
        $flag->load(['flaggable', 'reporter', 'reviewer']);

        $user = auth()->user();
        $canReview = false;
        if ($user) {
            // Allow users with explicit permission OR typical control room roles to review
            $canReview = $user->can('review flags')
                || (method_exists($user, 'hasAnyRole') && $user->hasAnyRole([
                    'super_admin', 'control_room_operator', 'operations_officer', 'supervisor', 
                ]));
        }

        return Inertia::render('ControlRoom/Flags/Show', [
            'flag' => $flag,
            'canReview' => $canReview,
        ]);
    }

    public function edit(Flag $flag)
    {
        return Inertia::render('ControlRoom/Flags/Edit', [
            'flag' => $flag,
        ]);
    }

    public function update(Request $request, Flag $flag)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(Flag::STATUSES)],
            'review_notes' => 'nullable|string',
            'details' => 'nullable|string',
        ]);

        $data = [
            'status' => $validated['status'],
        ];

        if (isset($validated['review_notes'])) {
            $data['review_notes'] = $validated['review_notes'];
        }

        if (isset($validated['details'])) {
            $data['details'] = $validated['details'];
        }

        // If being reviewed/resolved, record reviewer and date
        if (in_array($validated['status'], ['under_review', 'resolved', 'dismissed'])) {
            $data['reviewed_by'] = auth()->id();
            $data['review_date'] = now();
        }

        $flag->update($data);

        return redirect()->route('control-room.flags.show', $flag)
            ->withSuccess('Flag updated successfully.');
    }

    public function destroy(Flag $flag)
    {
        $flag->delete();

        return redirect()->route('control-room.flags.index')
            ->withSuccess('Flag deleted successfully.');
    }

    public function acknowledge(Request $request, Flag $flag)
    {
        $flag->update([
            'status' => 'under_review',
            'reviewed_by' => auth()->id(),
            'review_date' => now(),
        ]);

        return back()->withSuccess('Flag acknowledged successfully.');
    }

    public function resolve(Request $request, Flag $flag)
    {
        $flag->update([
            'status' => 'resolved',
            'reviewed_by' => auth()->id(),
            'review_date' => now(),
        ]);

        return back()->withSuccess('Flag resolved successfully.');
    }

    public function escalate(Request $request, Flag $flag)
    {
        $meta = $flag->meta ?? [];
        $meta['escalation_level'] = ($meta['escalation_level'] ?? 0) + 1;

        $flag->update([
            'meta' => $meta,
            'status' => 'under_review',
        ]);

        return back()->withSuccess('Flag escalated successfully.');
    }
}
