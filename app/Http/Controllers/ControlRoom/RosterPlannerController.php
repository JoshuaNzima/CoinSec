<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use App\Models\Roster\SiteShiftRequirement;
use App\Models\Shift as ShiftTemplate;
use App\Services\Roster\GuardScheduleService;
use App\Services\Roster\ReliefBatchSuggester;
use App\Services\Roster\ReliefGroupService;
use App\Services\Roster\RosterEngine;
use App\Services\Roster\RosterGenerator;
use App\Services\Roster\SiteRequirementService;
use App\Services\Roster\SiteStaffingService;
use App\Services\Roster\SupervisionBinding;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The Roster Planner: where an operator puts guards on posts, groups them under
 * relievers, and says what each site needs.
 *
 * Everything here writes to the schedule tables and then asks `RosterGenerator`
 * to bring the shifts into line, so no screen ever builds a shift by hand.
 */
class RosterPlannerController extends Controller
{
    public function index(Request $request, SiteStaffingService $staffing, RosterGenerator $generator, SupervisionBinding $binding): Response
    {
        $today = Carbon::today();

        $schedules = GuardSchedule::query()
            ->covering($today->toDateString())
            ->with(['site:id,name', 'template:id,name'])
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->get()
            ->unique('guard_id')
            ->keyBy('guard_id');

        $groupOf = \App\Models\Roster\ReliefGroupMember::query()->pluck('relief_group_id', 'guard_id');

        $guards = Guard::query()
            ->where('status', 'active')
            ->where('guard_type', 'permanent')
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id'])
            ->map(function (Guard $guard) use ($schedules, $groupOf): array {
                /** @var GuardSchedule|null $schedule */
                $schedule = $schedules->get($guard->id);

                return [
                    'id' => (int) $guard->id,
                    'name' => (string) $guard->name,
                    'employee_id' => $guard->employee_id,
                    'relief_group_id' => $groupOf->has($guard->id) ? (int) $groupOf->get($guard->id) : null,
                    'schedule' => $schedule === null ? null : [
                        'id' => (int) $schedule->id,
                        'client_site_id' => (int) $schedule->client_site_id,
                        'site_name' => $schedule->site?->name,
                        'schedule_shift_id' => (int) $schedule->schedule_shift_id,
                        'shift_name' => $schedule->template?->name,
                        'off_weekday' => $schedule->off_weekday === null ? null : (int) $schedule->off_weekday,
                        'effective_from' => $schedule->effective_from->toDateString(),
                    ],
                ];
            })
            ->values();

        $groups = ReliefGroup::query()
            ->with(['reliever:id,name,employee_id', 'template:id,name', 'members'])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (ReliefGroup $group): array => [
                'id' => (int) $group->id,
                'name' => (string) $group->name,
                'reliever_guard_id' => (int) $group->reliever_guard_id,
                'reliever_name' => $group->reliever?->name,
                'schedule_shift_id' => (int) $group->schedule_shift_id,
                'shift_name' => $group->template?->name,
                'member_ids' => $group->members->pluck('guard_id')->map(fn ($id) => (int) $id)->values()->all(),
            ])
            ->values();

        $templates = ShiftTemplate::query()
            ->where('is_global', true)
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'shift_type', 'start_time', 'end_time'])
            ->map(fn (ShiftTemplate $template): array => [
                'id' => (int) $template->id,
                'name' => (string) $template->name,
                'shift_type' => (string) ($template->shift_type ?? 'day'),
                'start_time' => $template->start_time,
                'end_time' => $template->end_time,
            ])
            ->values();

        $requirements = SiteShiftRequirement::query()->get()->groupBy('client_site_id');

        $staffedBySite = $schedules->groupBy('client_site_id');

        $sites = ClientSite::query()
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'required_guards'])
            ->map(function (ClientSite $site) use ($requirements, $staffedBySite): array {
                $rows = $requirements->get($site->id) ?? collect();

                return [
                    'id' => (int) $site->id,
                    'name' => (string) $site->name,
                    'required_guards' => (int) $site->required_guards,
                    'confirmed' => $rows->isEmpty() ? false : $rows->every(fn ($row) => (bool) $row->confirmed),
                    'requirements' => $rows->map(fn (SiteShiftRequirement $row): array => [
                        'schedule_shift_id' => (int) $row->schedule_shift_id,
                        'guards_required' => (int) $row->guards_required,
                        'starts_on' => $row->starts_on?->toDateString(),
                        'ends_on' => $row->ends_on?->toDateString(),
                    ])->values()->all(),
                    'staffed' => ($staffedBySite->get($site->id) ?? collect())
                        ->countBy('schedule_shift_id')
                        ->mapWithKeys(fn ($count, $templateId) => [(int) $templateId => (int) $count])
                        ->all(),
                ];
            })
            ->values();

        $names = $guards->pluck('name', 'id');
        $siteNames = $sites->pluck('name', 'id');
        $gaps = collect($generator->generate(null, $today->copy()->addDays(13), null, true)->gaps)
            ->map(fn (array $gap): array => $gap + [
                'guard_name' => $names->get($gap['guard_id']),
                'site_name' => $siteNames->get($gap['client_site_id']),
            ])
            ->values();

        return Inertia::render('ControlRoom/Roster/Planner', [
            'guards' => $guards,
            'relievers' => Guard::query()
                ->where('status', 'active')->where('guard_type', 'reliever')
                ->orderBy('name')->get(['id', 'name', 'employee_id'])->values(),
            'groups' => $groups,
            'shiftTemplates' => $templates,
            'sites' => $sites,
            'reliefNeed' => $staffing->reliefNeed()->values(),
            'gaps' => $gaps,
            'binding' => $binding->report(),
            'engine' => RosterEngine::current(),
            'maxPerReliever' => max(1, (int) config('roster.guards_per_reliever', 6)),
            'canManage' => (bool) $request->user()?->hasAnyRole(['control_room_operator', 'operations_officer', 'super_admin']),
        ]);
    }

    /** Proposed relief groups for one shift (JSON). */
    public function suggestions(Request $request, ReliefBatchSuggester $suggester): JsonResponse
    {
        $data = $request->validate(['schedule_shift_id' => ['required', 'integer', 'exists:schedule_shifts,id']]);

        return response()->json(['batches' => $suggester->suggest((int) $data['schedule_shift_id'])]);
    }

    public function storeSchedule(Request $request, GuardScheduleService $schedules): RedirectResponse
    {
        $data = $request->validate([
            'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('guard_type', 'permanent')->where('status', 'active')],
            'client_site_id' => ['required', 'integer', 'exists:client_sites,id'],
            'schedule_shift_id' => ['required', 'integer', 'exists:schedule_shifts,id'],
            'off_weekday' => ['required', 'integer', 'between:1,7'],
        ]);

        $report = $schedules->set(
            Guard::query()->findOrFail($data['guard_id']),
            (int) $data['client_site_id'],
            (int) $data['schedule_shift_id'],
            (int) $data['off_weekday'],
            $request->user()?->id,
        );

        return back()->with('success', 'Schedule saved. Roster updated: '.$report->summary());
    }

    public function destroySchedule(GuardSchedule $schedule, GuardScheduleService $schedules): RedirectResponse
    {
        $report = $schedules->end($schedule);

        return back()->with('success', 'Guard taken off their post. Roster updated: '.$report->summary());
    }

    public function storeGroup(Request $request, ReliefGroupService $relief, RosterGenerator $generator): RedirectResponse
    {
        return $this->saveGroup($request, $relief, $generator, null);
    }

    public function updateGroup(Request $request, ReliefGroup $group, ReliefGroupService $relief, RosterGenerator $generator): RedirectResponse
    {
        return $this->saveGroup($request, $relief, $generator, $group);
    }

    public function destroyGroup(ReliefGroup $group, RosterGenerator $generator): RedirectResponse
    {
        $group->load('members');
        $affected = $this->groupGuardIds($group);

        $group->members()->delete();
        $group->delete();

        $report = $generator->regenerateFor($affected);

        return back()->with('success', 'Relief group removed. Roster updated: '.$report->summary());
    }

    public function saveRequirements(Request $request, ClientSite $site, SiteRequirementService $requirements): RedirectResponse
    {
        $data = $request->validate([
            'rows' => ['present', 'array', 'max:20'],
            'rows.*.schedule_shift_id' => ['required', 'integer', 'exists:schedule_shifts,id'],
            'rows.*.guards_required' => ['required', 'integer', 'min:0', 'max:500'],
            'rows.*.starts_on' => ['nullable', 'date'],
            'rows.*.ends_on' => ['nullable', 'date', 'after_or_equal:rows.*.starts_on'],
        ]);

        $requirements->sync($site, $data['rows'], $request->user()?->id);

        return back()->with('success', $site->name.' requirements saved.');
    }

    /**
     * Fill the supervision gaps that are safe to fill. Anything where two links
     * disagree about who the supervisor is stays for a person to decide.
     */
    public function repairBinding(SupervisionBinding $binding): RedirectResponse
    {
        $result = $binding->repair();

        return back()->with('success', sprintf(
            '%d supervision gap(s) filled. %d still need a decision.',
            $result['fixed'],
            $result['remaining'],
        ));
    }

    /** Bring the whole roster into line now rather than waiting for the nightly run. */
    public function generate(RosterGenerator $generator): RedirectResponse
    {
        return back()->with('success', 'Roster updated: '.$generator->generate()->summary());
    }

    private function saveGroup(Request $request, ReliefGroupService $relief, RosterGenerator $generator, ?ReliefGroup $group): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'reliever_guard_id' => ['required', 'integer', 'exists:guards,id'],
            'schedule_shift_id' => ['required', 'integer', 'exists:schedule_shifts,id'],
            'member_ids' => ['required', 'array', 'min:1'],
            'member_ids.*' => ['integer', 'exists:guards,id'],
        ]);

        $before = $group === null ? [] : $this->groupGuardIds($group->load('members'));

        $saved = $relief->save([
            'name' => $data['name'],
            'reliever_guard_id' => (int) $data['reliever_guard_id'],
            'schedule_shift_id' => (int) $data['schedule_shift_id'],
            'created_by' => $request->user()?->id,
        ], $data['member_ids'], $group);

        $report = $generator->regenerateFor(array_values(array_unique(array_merge($before, $this->groupGuardIds($saved)))));

        return back()->with('success', 'Relief group saved. Roster updated: '.$report->summary());
    }

    /**
     * The reliever and every member: the guards whose shifts a change to the group moves.
     *
     * @return list<int>
     */
    private function groupGuardIds(ReliefGroup $group): array
    {
        return array_values(array_unique(array_merge(
            [(int) $group->reliever_guard_id],
            $group->members->pluck('guard_id')->map(fn ($id) => (int) $id)->all(),
        )));
    }
}
