<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\GuardShiftPattern;
use App\Models\Shift;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ShiftController extends Controller
{
    /**
     * Keep old bookmarks working while Shift Setup is the only setup surface.
     */
    public function index()
    {
        return redirect()->route('control-room.roster.patterns.index');
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        Shift::create([
            ...$data,
            'description' => null,
            'supervisor_id' => null,
            'required_guards' => null,
            'sites' => [],
            'status' => 'active',
            'created_by' => $request->user()?->id,
            'is_global' => true,
        ]);

        return redirect()->route('control-room.roster.patterns.index')
            ->with('success', 'Shift time added.');
    }

    public function update(Request $request, Shift $shift)
    {
        abort_unless($shift->is_global, 404);

        $shift->update($this->validated($request));

        return redirect()->route('control-room.roster.patterns.index')
            ->with('success', 'Shift time updated.');
    }

    public function destroy(Shift $shift)
    {
        abort_unless($shift->is_global, 404);

        if (
            GuardShiftPattern::query()->where('schedule_shift_id', $shift->id)->exists()
            || \App\Models\ReliefBundle::query()->where('schedule_shift_id', $shift->id)->exists()
            // The Roster Planner's tables reference shift times with foreign keys: deleting one in
            // use would fail at the database instead of explaining why.
            || \App\Models\Roster\GuardSchedule::query()->where('schedule_shift_id', $shift->id)->exists()
            || \App\Models\Roster\ReliefGroup::query()->where('schedule_shift_id', $shift->id)->exists()
            || \App\Models\Roster\SiteShiftRequirement::query()->where('schedule_shift_id', $shift->id)->exists()
            || \App\Models\Roster\ScheduleException::query()->where('schedule_shift_id', $shift->id)->exists()
        ) {
            throw ValidationException::withMessages([
                'shift_template' => 'This shift time is used by a guard, reliever or site. Edit its times instead.',
            ]);
        }

        $shift->delete();

        return back()->with('success', 'Shift time deleted.');
    }

    /**
     * @return array{name:string,shift_type:string,start_time:string,end_time:string}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'shift_type' => ['required', Rule::in(['day', 'night', 'morning', 'evening', 'custom'])],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
        ]);
    }
}
