<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\Attendance;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\Shift;
use App\Models\Setting;
use App\Services\AttendanceEditWindow;
use App\Services\Roster\AttendanceLedger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Rostered days that have no attendance update, and a way to record them.
 *
 * The roster says a guard was due to work a day; if nobody recorded anything that day,
 * it used to vanish from every figure. This lists those days as "No attendance update"
 * and lets the Control Room catch them up as present or absent - inside the same
 * Tuesday, previous-week window as every other Control Room attendance edit. A super
 * admin can catch up any day.
 */
class AttendanceCatchUpController extends Controller
{
    /** How far back the list looks. */
    private const LOOKBACK_DAYS = 21;

    public function index(Request $request, AttendanceLedger $ledger, AttendanceEditWindow $window): Response
    {
        $user = $request->user();

        $gaps = $ledger->gaps(Carbon::today()->subDays(self::LOOKBACK_DAYS), Carbon::yesterday());
        $guards = Guard::query()
            ->whereIn('id', array_unique(array_column($gaps, 'guard_id')))
            ->whereIn('status', Guard::ACTIVE_STATUSES)
            ->get(['id', 'name', 'employee_id'])
            ->keyBy('id');
        $gaps = array_values(array_filter($gaps, fn (array $gap) => $guards->has($gap['guard_id'])));
        $sites = ClientSite::query()->whereIn('id', array_filter(array_unique(array_column($gaps, 'site_id'))))->pluck('name', 'id');

        $entries = array_map(fn (array $gap): array => [
            'guard_id' => $gap['guard_id'],
            'guard_name' => $guards->get($gap['guard_id'])?->name,
            'employee_id' => $guards->get($gap['guard_id'])?->employee_id,
            'site_id' => $gap['site_id'],
            'site_name' => $gap['site_id'] === null ? null : ($sites[$gap['site_id']] ?? null),
            'date' => $gap['date'],
            'editable' => $window->allows($user, $gap['date']),
        ], $gaps);

        usort($entries, fn (array $a, array $b) => [$b['date'], $a['guard_name']] <=> [$a['date'], $b['guard_name']]);

        $methods = Setting::getAttendanceMethods();
        $week = $window->previousWeek();

        return Inertia::render('ControlRoom/Attendance/CatchUp', [
            'entries' => $entries,
            'mode' => ! empty($methods['auto_present']) ? 'auto_present' : (! empty($methods['auto_absent']) ? 'auto_absent' : 'manual'),
            'window' => [
                'open' => $window->isOpen($user),
                'is_super_admin' => $window->isSuperAdmin($user),
                'is_tuesday' => Carbon::today()->isTuesday(),
                'previous_week' => ['start' => $week['start']->toDateString(), 'end' => $week['end']->toDateString()],
            ],
            'lookbackDays' => self::LOOKBACK_DAYS,
        ]);
    }

    public function store(Request $request, AttendanceLedger $ledger, AttendanceEditWindow $window): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'entries' => ['required', 'array', 'min:1', 'max:200'],
            'entries.*.guard_id' => ['required', 'integer'],
            'entries.*.date' => ['required', 'date_format:Y-m-d'],
            'status' => ['required', Rule::in(['present', 'absent'])],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $dates = array_column($data['entries'], 'date');
        $guardIds = array_values(array_unique(array_map('intval', array_column($data['entries'], 'guard_id'))));
        $activeGuardIds = Guard::query()
            ->whereIn('id', $guardIds)
            ->whereIn('status', Guard::ACTIVE_STATUSES)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $activeGuardIdSet = array_fill_keys($activeGuardIds, true);

        // Trust the ledger, not the request: only days that really have no update can be caught up.
        $gapSites = [];
        if ($activeGuardIds !== []) {
            foreach ($ledger->gaps(Carbon::parse(min($dates)), Carbon::yesterday(), $activeGuardIds) as $gap) {
                $gapSites[$gap['guard_id'].'|'.$gap['date']] = $gap['site_id'];
            }
        }

        $recorded = 0;
        $skipped = ['inactive guard' => 0, 'no longer missing' => 0, 'outside the edit window' => 0];

        DB::transaction(function () use ($data, $gapSites, $activeGuardIdSet, $window, $user, &$recorded, &$skipped): void {
            foreach ($data['entries'] as $entry) {
                if (!isset($activeGuardIdSet[(int) $entry['guard_id']])) {
                    $skipped['inactive guard']++;

                    continue;
                }

                $key = (int) $entry['guard_id'].'|'.$entry['date'];

                if (! array_key_exists($key, $gapSites)) {
                    $skipped['no longer missing']++;

                    continue;
                }

                if (! $window->allows($user, $entry['date'])) {
                    $skipped['outside the edit window']++;

                    continue;
                }

                // Someone may have recorded it since the page loaded.
                if (Attendance::query()->where('guard_id', $entry['guard_id'])->whereDate('date', $entry['date'])->exists()) {
                    $skipped['no longer missing']++;

                    continue;
                }

                $attendance = Attendance::create([
                    'guard_id' => (int) $entry['guard_id'],
                    'supervisor_id' => $user->id,
                    'client_site_id' => $gapSites[$key],
                    'date' => $entry['date'],
                    'check_in_time' => null,
                    'check_out_time' => null,
                    'hours_worked' => null,
                    'overtime_hours' => 0,
                    'status' => $data['status'],
                    'check_in_notes' => '[Catch-up] '.$data['reason'],
                    'check_out_notes' => null,
                    'backdated' => true,
                    'backdated_reason' => $data['reason'],
                    'source' => 'catch_up',
                ]);

                // An absence means the rostered shift was missed, as it does everywhere else.
                if ($data['status'] === 'absent') {
                    Shift::query()
                        ->where('guard_id', $entry['guard_id'])
                        ->whereDate('date', $entry['date'])
                        ->whereIn('status', ['scheduled', 'in_progress'])
                        ->update(['status' => 'missed']);
                }

                $recorded++;

                try {
                    event(new \App\Events\AttendanceUpdated($attendance->id, 'Recorded in catch-up', [
                        'guard_id' => $attendance->guard_id,
                        'client_site_id' => $attendance->client_site_id,
                        'status' => $attendance->status,
                        'date' => $entry['date'],
                        'source' => 'catch_up',
                    ]));
                } catch (\Throwable) {
                    // A broadcast failure must not undo a recorded attendance.
                }
            }
        });

        $notes = [];
        foreach ($skipped as $reason => $count) {
            if ($count > 0) {
                $notes[] = "{$count} skipped ({$reason})";
            }
        }

        if ($recorded === 0) {
            return back()->withErrors(['entries' => 'Nothing was recorded: '.implode(', ', $notes).'.']);
        }

        return back()->with('success', sprintf(
            '%d day(s) recorded as %s.%s',
            $recorded,
            $data['status'],
            $notes === [] ? '' : ' '.implode(', ', $notes).'.',
        ));
    }
}
