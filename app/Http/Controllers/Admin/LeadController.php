<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Lead;
use App\Models\MarketingCampaign;
use App\Services\MarketingSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class LeadController extends Controller
{
    /**
     * How many leads the pipeline board loads. The board is deliberately not
     * paginated - a funnel split across pages is not a funnel - so it is capped
     * instead and the UI says when the cap is reached.
     */
    private const PIPELINE_LIMIT = 200;

    public function index(): \Inertia\Response
    {
        $status = request('status');
        $source = request('source');
        $search = request('search');

        $query = Lead::query()->with(['assignedUser:id,name', 'campaign:id,name']);

        if ($status) {
            $query->where('status', $status);
        }
        if ($source) {
            $query->where('source', $source);
        }
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $leads = (clone $query)
            ->orderByDesc('created_at')
            ->paginate(15)
            ->through(fn (Lead $lead) => $this->toRow($lead));

        // The board renders the whole filtered funnel, so it is capped on its
        // own rather than sharing the table's paginator. Best leads first.
        $pipelineTotal = (clone $query)->count();
        $pipeline = (clone $query)
            ->orderByDesc('score')
            ->orderByDesc('created_at')
            ->limit(self::PIPELINE_LIMIT)
            ->get()
            ->map(fn (Lead $lead) => $this->toRow($lead));

        $summary = [
            'total' => Lead::count(),
            'new' => Lead::where('status', 'new')->count(),
            'contacted' => Lead::where('status', 'contacted')->count(),
            'qualified' => Lead::where('status', 'qualified')->count(),
            'converted' => Lead::where('status', Lead::STATUS_CONVERTED)->count(),
        ];

        return Inertia::render('Admin/MarketingLeads', [
            'leads' => $leads,
            'pipeline' => $pipeline,
            'pipelineTruncated' => $pipelineTotal > $pipeline->count(),
            'filters' => [
                'status' => $status,
                'source' => $source,
                'search' => $search,
            ],
            'summary' => $summary,
            'statuses' => Lead::STATUSES,
            'sources' => $this->leadSourceOptions(),
            'campaigns' => MarketingCampaign::orderBy('name')->get(['id', 'name']),
        ]);
    }

    /**
     * The source options the lead form offers.
     *
     * Everything configured in marketing settings, plus every source the scorer
     * already weights, so a value a user can pick is never one the scorer
     * silently falls back to the baseline for. The settings list comes first so
     * a configured order is preserved.
     *
     * @return string[]
     */
    private function leadSourceOptions(): array
    {
        return array_values(array_unique(array_merge(
            MarketingSettingService::leadSources(),
            Lead::sources(),
        )));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->applyAutomaticScore($this->validateData($request));

        Lead::create($data);

        return redirect()
            ->route('admin.marketing.leads.index')
            ->withSuccess('Lead created.');
    }

    public function update(Request $request, Lead $lead): RedirectResponse
    {
        $lead->update($this->applyAutomaticScore($this->validateData($request), $lead));

        return redirect()
            ->route('admin.marketing.leads.index')
            ->withSuccess('Lead updated.');
    }

    public function destroy(Lead $lead): RedirectResponse
    {
        $lead->delete();

        return redirect()
            ->route('admin.marketing.leads.index')
            ->withSuccess('Lead deleted.');
    }

    public function showJson(Lead $lead): JsonResponse
    {
        return response()->json($lead->load(['assignedUser:id,name', 'campaign:id,name']));
    }

    /**
     * Convert a lead into a Client, so the sales pipeline feeds the Client
     * module.
     *
     * The lead records which client it became, which is what lets the pipeline
     * show a converted lead as genuinely linked rather than merely labelled.
     * Client, site and lead are written in one transaction so a failure cannot
     * leave an orphaned client behind.
     */
    public function convertToClient(Request $request, Lead $lead): RedirectResponse|JsonResponse
    {
        if ($lead->converted_client_id !== null) {
            return $this->conversionResult($request, [
                'success' => false,
                'client_id' => $lead->converted_client_id,
                'message' => "This lead has already been converted to client #{$lead->converted_client_id}.",
            ], 422);
        }

        $client = DB::transaction(function () use ($lead) {
            $client = Client::create([
                'name' => $lead->name,
                'contact_person' => $lead->name,
                'phone' => $lead->phone,
                'email' => $lead->email,
                'status' => 'active',
                'notes' => 'Converted from lead #' . $lead->id
                    . ($lead->notes ? ': ' . $lead->notes : ''),
            ]);

            // A default site makes the new client immediately usable; the real
            // address is filled in from the client record afterwards.
            $client->sites()->create([
                'name' => 'Default Site',
                'address' => 'Address not specified',
                'status' => 'active',
                'contact_person' => $lead->name,
                'phone' => $lead->phone,
                'required_guards' => 1,
            ]);

            $lead->fill([
                'status' => Lead::STATUS_CONVERTED,
                'converted_client_id' => $client->id,
                'converted_at' => now(),
            ]);
            // Re-score: reaching the converted stage is worth a stage bonus, so
            // leaving the old score would misreport the funnel.
            $lead->score = $lead->calculateScore();
            $lead->save();

            return $client;
        });

        return $this->conversionResult($request, [
            'success' => true,
            'client_id' => $client->id,
            'message' => 'Lead converted to client successfully.',
        ]);
    }

    /**
     * Move a lead to another funnel stage.
     *
     * The pipeline board moves a lead with one control, so this takes only the
     * stage - posting the whole lead from the board would mean re-sending every
     * field the edit form owns and would let a stale board overwrite a name,
     * phone or score that changed elsewhere. Going through the funnel also
     * changes the stage bonus, so the score is recomputed on the way out.
     */
    public function updateStatus(Request $request, Lead $lead): RedirectResponse|JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', Rule::in(Lead::STATUSES)],
        ]);

        $lead->status = $data['status'];
        $lead->score = $lead->calculateScore();
        $lead->save();

        $message = 'Lead moved to ' . $data['status'] . '.';

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'status' => $lead->status,
                'score' => $lead->score,
            ]);
        }

        return redirect()->back()->withSuccess($message);
    }

    /**
     * Recompute a lead's score from the model's scoring rules.
     */
    public function recalculateScore(Request $request, Lead $lead): RedirectResponse|JsonResponse
    {
        $lead->score = $lead->calculateScore();
        $lead->save();

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'score' => $lead->score,
            ]);
        }

        return redirect()->back()->withSuccess('Lead score recalculated to ' . $lead->score . '.');
    }

    /**
     * The row shape the leads table and the pipeline board both render, so a
     * field added here reaches both surfaces at once.
     *
     * @return array<string, mixed>
     */
    private function toRow(Lead $lead): array
    {
        return [
            'id' => $lead->id,
            'name' => $lead->name,
            'email' => $lead->email,
            'phone' => $lead->phone,
            'source' => $lead->source,
            'status' => $lead->status,
            'score' => $lead->score,
            'assigned' => $lead->assignedUser?->name,
            'campaign' => $lead->campaign?->name,
            'campaign_id' => $lead->campaign_id,
            'notes' => $lead->notes,
            'converted_client_id' => $lead->converted_client_id,
            'converted_at' => optional($lead->converted_at)->toDateTimeString(),
            'created_at' => optional($lead->created_at)->toDateTimeString(),
        ];
    }

    /**
     * A blank score means "score this lead for me", not "score zero". Both an
     * absent field and an empty string count as blank, because the form sends
     * an empty string when the user clears the box.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function applyAutomaticScore(array $data, ?Lead $lead = null): array
    {
        $submitted = $data['score'] ?? null;

        if ($submitted !== null && $submitted !== '') {
            return $data;
        }

        $subject = $lead ? $lead->fill($data) : new Lead($data);
        $data['score'] = $subject->calculateScore();

        return $data;
    }

    /**
     * Shape a conversion outcome for whichever caller asked - the JSON endpoint
     * or an Inertia visit.
     *
     * @param  array<string, mixed>  $payload
     */
    private function conversionResult(Request $request, array $payload, int $status = 200)
    {
        if ($request->wantsJson() || $request->ajax()) {
            return response()->json($payload, $status);
        }

        if ($status >= 400) {
            return redirect()->back()->withErrors(['lead' => $payload['message']]);
        }

        return redirect()
            ->route('admin.marketing.leads.index')
            ->withSuccess($payload['message']);
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:100'],
            'source' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'string', 'max:100'],
            'score' => ['nullable', 'integer', 'min:0', 'max:100'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'campaign_id' => ['nullable', 'integer', 'exists:marketing_campaigns,id'],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
