<?php

namespace App\Http\Controllers\ZoneCommander;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use App\Models\Guards\Attendance;
use App\Models\Guards\Guard;
use App\Models\Guards\ClientSite;
use App\Models\Guards\GuardAssignment;
use Illuminate\Validation\Rule;

class AttendanceController extends Controller
{
	public function index()
	{
		$user = Auth::user();
		if (!$user->zone_id) {
			return redirect()->route('dashboard')->with('error', 'No zone assigned to your account. Please contact an administrator.');
		}

		$sites = ClientSite::query()
			->where('zone_id', $user->zone_id)
			->where('status', 'active')
			->with(['client:id,name'])
			->orderBy('name')
			->get(['id', 'name', 'client_id']);

		$sitePayload = $sites->map(function ($site) {
			$clientName = (string) (optional($site->client)->name ?? '');
			$fullName = trim($clientName ? ($clientName . ' • ' . $site->name) : $site->name);
			return [
				'id' => $site->id,
				'name' => $site->name,
				'client_name' => $clientName,
				'full_name' => $fullName,
			];
		});

		$assignmentRows = GuardAssignment::query()
			->select(['guard_id', 'client_site_id'])
			->whereHas('clientSite', fn ($q) => $q->where('zone_id', $user->zone_id))
			->active()
			->current()
			->get();

		$guardIds = $assignmentRows->pluck('guard_id')->filter()->unique()->values();
		$primarySiteByGuard = $assignmentRows
			->groupBy('guard_id')
			->map(fn ($rows) => (int) optional($rows->first())->client_site_id)
			->all();

		$guards = $guardIds->isEmpty()
			? collect()
			: Guard::query()
				->whereIn('id', $guardIds)
				->where('status', 'active')
				->orderBy('name')
				->get(['id', 'name', 'employee_id', 'phone', 'zone_id']);

		$attendanceByGuard = $guardIds->isEmpty()
			? collect()
			: Attendance::query()
				->whereDate('date', today())
				->whereIn('guard_id', $guardIds)
				->get()
				->keyBy('guard_id');

		$guardsPayload = $guards->map(function ($guard) use ($attendanceByGuard, $primarySiteByGuard) {
			$attendance = $attendanceByGuard->get($guard->id);
			$inPhoto = $attendance?->check_in_photo;
			$outPhoto = $attendance?->check_out_photo;

			return [
				'id' => $guard->id,
				'name' => $guard->name,
				'employee_id' => $guard->employee_id,
				'phone' => $guard->phone,
				'default_site_id' => (int) ($primarySiteByGuard[$guard->id] ?? 0) ?: null,
				'attendance' => $attendance ? [
					'id' => $attendance->id,
					'client_site_id' => $attendance->client_site_id,
					'status' => $attendance->status,
					'check_in_time' => $attendance->getRawOriginal('check_in_time') ?: null,
					'check_out_time' => $attendance->getRawOriginal('check_out_time') ?: null,
					'check_in_photo_url' => $inPhoto ? asset('storage/' . ltrim($inPhoto, '/')) : null,
					'check_out_photo_url' => $outPhoto ? asset('storage/' . ltrim($outPhoto, '/')) : null,
				] : null,
			];
		});

		return Inertia::render('Attendance/Index', [
			'mode' => 'zone-commander',
			'sites' => $sitePayload->values(),
			'guards' => $guardsPayload->values(),
		]);
	}

	public function checkIn(Request $request)
	{
		$validated = $request->validate([
			'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('status', 'active')],
			'client_site_id' => ['required','integer','exists:client_sites,id'],
			'notes' => ['nullable','string','max:500'],
			'time' => ['nullable','date_format:H:i'],
			'photo' => ['required','image','max:5120'],
		]);

		$guard = Guard::findOrFail($validated['guard_id']);
		if (in_array($guard->status, ['dismissed', 'absconded'], true)) {
			return back()->withErrors(['guard_id' => 'Cannot check in dismissed or absconded guards.']);
		}

		$user = Auth::user();
		$site = ClientSite::findOrFail($validated['client_site_id']);
		if ((int)$site->zone_id !== (int)$user->zone_id) {
			abort(403, 'Site not in your zone');
		}

		$guardZoneId = (int) ($guard->zone_id ?? 0);
		if ($guardZoneId && (int) $user->zone_id !== $guardZoneId) {
			abort(403, 'Guard not in your zone');
		}
		if (!$guardZoneId) {
			$hasZoneAssignment = GuardAssignment::query()
				->where('guard_id', $guard->id)
				->active()
				->current()
				->whereHas('clientSite', fn ($q) => $q->where('zone_id', $user->zone_id))
				->exists();
			if (!$hasZoneAssignment) {
				abort(403, 'Guard not assigned within your zone');
			}
		}

		$checkInTime = $validated['time']
			? \Carbon\Carbon::parse(today()->toDateString() . ' ' . $validated['time'])
			: now();

		$path = $request->file('photo')->store('attendance/'.now()->format('Y-m-d'), 'public');

		$attendance = Attendance::query()
			->where('guard_id', $validated['guard_id'])
			->whereDate('date', today())
			->first();
		if ($attendance && $attendance->check_in_time) {
			return back()->withErrors(['message' => 'Guard has already checked in today']);
		}
		$attendance = $attendance ?: new Attendance([
			'guard_id' => $validated['guard_id'],
			'date' => today(),
		]);

		$attendance->supervisor_id = $user->id;
		$attendance->client_site_id = $validated['client_site_id'];
		$attendance->check_in_time = $checkInTime;
		$attendance->check_in_notes = $validated['notes'] ?? null;
		$attendance->check_in_photo = $path;
		$attendance->status = 'present';
		$attendance->backdated = false;
		$attendance->backdated_reason = null;
		$attendance->source = 'zone_commander_manual';
		$attendance->save();

		return back()->with('success', 'Attendance checked in');
	}

	public function checkOut(Request $request)
	{
		$validated = $request->validate([
			'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('status', 'active')],
			'client_site_id' => ['required','integer','exists:client_sites,id'],
			'notes' => ['nullable','string','max:500'],
			'photo' => ['nullable','image','max:5120'],
		]);

		$user = Auth::user();
		$attendance = Attendance::where('guard_id', $validated['guard_id'])
			->whereDate('date', today())
			->first();
		if (!$attendance || !$attendance->check_in_time) {
			return back()->withErrors(['message' => 'No active check-in found for this guard']);
		}
		if ($attendance->check_out_time) {
			return back()->withErrors(['message' => 'Guard has already checked out today']);
		}

		$guard = Guard::findOrFail($validated['guard_id']);
		$guardZoneId = (int) ($guard->zone_id ?? 0);
		if ($guardZoneId && (int) $user->zone_id !== $guardZoneId) {
			abort(403, 'Guard not in your zone');
		}
		if (!$guardZoneId) {
			$hasZoneAssignment = GuardAssignment::query()
				->where('guard_id', $guard->id)
				->active()
				->current()
				->whereHas('clientSite', fn ($q) => $q->where('zone_id', $user->zone_id))
				->exists();
			if (!$hasZoneAssignment) {
				abort(403, 'Guard not assigned within your zone');
			}
		}

		$site = ClientSite::findOrFail($validated['client_site_id']);
		if ((int)$site->zone_id !== (int)$user->zone_id) {
			abort(403, 'Site not in your zone');
		}

		$checkOutTime = now();
		$path = $request->hasFile('photo') ? $request->file('photo')->store('attendance/'.now()->format('Y-m-d'), 'public') : null;

		$updateData = [
			'check_out_time' => $checkOutTime,
			'check_out_notes' => $validated['notes'] ?? null,
			'source' => $attendance->source ?: 'zone_commander_manual',
		];
		if ($path) {
			$updateData['check_out_photo'] = $path;
		}
		$attendance->update($updateData);
		$attendance->calculateHours();

		return back()->with('success', 'Attendance checked out');
	}

	public function markPresent(Request $request)
	{
		$validated = $request->validate([
			'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('status', 'active')],
			'client_site_id' => ['nullable','integer','exists:client_sites,id'],
			'notes' => ['nullable','string','max:500'],
		]);

		$guard = Guard::findOrFail($validated['guard_id']);
		if (in_array($guard->status, ['dismissed', 'absconded'], true)) {
			return back()->withErrors(['guard_id' => 'Cannot mark attendance for dismissed or absconded guards.']);
		}

		$user = Auth::user();
		$siteId = $validated['client_site_id'] ?? null;

		// Validate site is in zone
		if ($siteId) {
			$site = ClientSite::findOrFail($siteId);
			if ((int)$site->zone_id !== (int)$user->zone_id) {
				abort(403, 'Site not in your zone');
			}
		}

		// Validate guard is in zone
		$guardZoneId = (int) ($guard->zone_id ?? 0);
		if ($guardZoneId && (int) $user->zone_id !== $guardZoneId) {
			abort(403, 'Guard not in your zone');
		}
		if (!$guardZoneId) {
			$hasZoneAssignment = GuardAssignment::query()
				->where('guard_id', $guard->id)
				->active()
				->current()
				->whereHas('clientSite', fn ($q) => $q->where('zone_id', $user->zone_id))
				->exists();
			if (!$hasZoneAssignment) {
				abort(403, 'Guard not assigned within your zone');
			}
		}

		$date = \Carbon\Carbon::today();
		$notes = $validated['notes'] ?? null;

		$attendance = Attendance::where('guard_id', $validated['guard_id'])
			->whereDate('date', $date)
			->orderByDesc('id')
			->first();

		if ($attendance) {
			if ($attendance->check_in_time) {
				return back()->with('success', 'Guard already checked in.');
			}
			if ($attendance->status === 'present') {
				return back()->with('success', 'Guard already marked present.');
			}
			$attendance->status = 'present';
			$attendance->supervisor_id = $user->id;
			if (!$attendance->client_site_id && $siteId) {
				$attendance->client_site_id = $siteId;
			}
			$attendance->check_in_notes = trim(($attendance->check_in_notes ?: '') . ' Marked present by zone commander.' . ($notes ? ' ' . $notes : ''));
			$attendance->source = 'zone_commander_mark_present';
			$attendance->save();
		} else {
			$guard = Guard::with('assignments')->findOrFail($validated['guard_id']);
			$currentAssignment = $guard->currentAssignment();
			$attendance = new Attendance([
				'guard_id' => $validated['guard_id'],
				'supervisor_id' => $user->id,
				'client_site_id' => $siteId ?: $currentAssignment?->client_site_id,
				'date' => $date,
				'check_in_time' => null,
				'check_out_time' => null,
				'hours_worked' => null,
				'overtime_hours' => 0,
				'status' => 'present',
				'check_in_notes' => trim('Marked present by zone commander.' . ($notes ? ' ' . $notes : '')),
				'check_out_notes' => null,
				'backdated' => false,
				'backdated_reason' => null,
				'source' => 'zone_commander_mark_present',
			]);
			$attendance->save();
		}

		try {
			event(new \App\Events\AttendanceUpdated($attendance->id, 'Marked present by zone commander', [
				'supervisor_id' => $user->id,
				'guard_id' => $attendance->guard_id,
				'client_site_id' => $attendance->client_site_id,
				'date' => $attendance->date?->toDateString(),
				'status' => $attendance->status,
				'source' => $attendance->source,
			]));
		} catch (\Throwable $e) {}

		return back()->with('success', 'Guard marked present.');
	}

	public function markAbsent(Request $request)
	{
		$validated = $request->validate([
			'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('status', 'active')],
			'notes' => ['nullable', 'string', 'max:500'],
		]);

		$user = Auth::user();
		if (!$user->zone_id) {
			abort(403, 'No zone assigned to your account.');
		}

		$guard = Guard::findOrFail($validated['guard_id']);
		if (in_array($guard->status, ['dismissed', 'absconded'], true)) {
			return back()->withErrors(['guard_id' => 'Cannot mark attendance for dismissed or absconded guards.']);
		}

		$guardZoneId = (int) ($guard->zone_id ?? 0);
		if ($guardZoneId && (int) $user->zone_id !== $guardZoneId) {
			abort(403, 'Guard not in your zone');
		}
		if (!$guardZoneId) {
			$hasZoneAssignment = GuardAssignment::query()
				->where('guard_id', $guard->id)
				->active()
				->current()
				->whereHas('clientSite', fn ($query) => $query->where('zone_id', $user->zone_id))
				->exists();
			if (!$hasZoneAssignment) {
				abort(403, 'Guard not assigned within your zone');
			}
		}

		$attendance = Attendance::query()
			->where('guard_id', $guard->id)
			->whereDate('date', today())
			->first();

		if (!$attendance || $attendance->status !== 'present') {
			return back()->withErrors(['guard_id' => 'Only a provisional present record can be marked absent here.']);
		}
		if ($attendance->check_in_time) {
			return back()->withErrors(['guard_id' => 'Guard is already checked in; cannot mark absent.']);
		}

		$attendance->status = 'absent';
		$attendance->supervisor_id = $user->id;
		$attendance->check_in_notes = trim(
			($attendance->check_in_notes ?: '')
				.' Marked absent by zone commander.'
				.(!empty($validated['notes']) ? ' '.$validated['notes'] : '')
		);
		$attendance->source = 'zone_commander_mark_absent';
		$attendance->save();

		event(new \App\Events\AttendanceUpdated($attendance->id, 'Marked absent by zone commander', [
			'supervisor_id' => $user->id,
			'guard_id' => $attendance->guard_id,
			'client_site_id' => $attendance->client_site_id,
			'date' => $attendance->date?->toDateString(),
			'status' => $attendance->status,
			'source' => $attendance->source,
		]));

		return back()->with('success', 'Guard marked absent.');
	}
}
