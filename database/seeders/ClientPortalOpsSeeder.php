<?php

namespace Database\Seeders;

use App\Models\Guards\Attendance;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\Shift;
use App\Models\Incident;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class ClientPortalOpsSeeder extends Seeder
{
    public function run(): void
    {
        $client = \App\Models\Guards\Client::where('name', ClientPortalDemoSeeder::DEMO_CLIENT)->first();
        if (!$client) {
            return;
        }

        $sites = $client->sites()->where('status', 'active')->get()->keyBy('name');
        $guards = Guard::whereIn('employee_id', [
            'G-DEMO-001', 'G-DEMO-002', 'G-DEMO-003', 'G-DEMO-004', 'G-DEMO-005',
        ])->get()->keyBy('employee_id');

        $main = $sites->get('Satellite City Mall — Main Mall');
        $carPark = $sites->get('Satellite City Mall — Car Park');
        $fuel = $sites->get('Satellite City Mall — Fuel Station');

        if (!$main || !$carPark || !$fuel) {
            return;
        }

        $reporterId = User::where('email', 'admin@coinsec.com')->value('id');
        $pattern = $this->weeklyPattern($main, $carPark, $fuel);

        // ── Attendance: derive from the roster for today + the last 2 days ──
        // Keeps the "on duty" list consistent with the shift schedule and is
        // idempotent: existing attendance rows are left untouched.
        foreach ([2, 1, 0] as $offset) {
            $date = today()->subDays($offset);
            $dateString = $date->toDateString();

            foreach ($pattern[strtolower($date->format('l'))] ?? [] as [$site, $employeeId, $start, $end]) {
                $startAt = Carbon::parse($dateString . ' ' . $start . ':00');
                $endAt = Carbon::parse($dateString . ' ' . $end . ':00');
                if ($endAt->lessThanOrEqualTo($startAt)) {
                    $endAt->addDay();
                }

                // Skip shifts that have not started yet (e.g. tonight's night shift).
                if ($startAt->gt(now())) {
                    continue;
                }

                // Deterministic demo touch: yesterday's car park guard was late.
                $isLate = $offset === 1 && $site->name === $carPark->name;
                $checkInTime = $isLate
                    ? $startAt->copy()->addMinutes(16)->format('H:i')
                    : $startAt->copy()->addMinutes(2)->format('H:i');

                $this->checkIn(
                    $guards->get($employeeId),
                    $site,
                    $dateString,
                    $checkInTime,
                    $isLate ? 'late' : 'present',
                    $reporterId
                );

                if ($endAt->lte(now())) {
                    $this->checkOut($guards->get($employeeId), $dateString, $endAt->copy()->subMinutes(2)->format('H:i'));
                }
            }
        }

        // ── Shifts: this week (Mon→Sun) ────────────────────────────────────
        $adminId = User::where('email', 'admin@coinsec.com')->value('id');
        foreach ($pattern as $day => $entries) {
            $date = today()->startOfWeek()->addDays($this->dayOffset($day))->toDateString();

            foreach ($entries as [$site, $employeeId, $start, $end, $shiftType]) {
                if (!$site) {
                    continue;
                }

                $guard = $guards->get($employeeId);
                if (!$guard) {
                    continue;
                }

                $this->createShift($guard, $site, $date, $start, $end, $shiftType, $adminId);
            }
        }

        // ── Incidents: deterministic, mixed statuses ────────────────────────
        $incidents = [
            [
                'title' => 'Suspicious person near the main entrance',
                'type' => 'security_breach',
                'severity' => 'low',
                'description' => 'A person loitering near the main entrance was challenged by the guard on duty and left the premises without incident. Reported for awareness.',
                'location' => $main->name,
                'status' => 'open',
                'escalation_level' => 0,
                'client_site_id' => $main->id,
                'guard' => 'G-DEMO-003',
                'created_days_ago' => 3,
            ],
            [
                'title' => 'Unauthorized parking in the loading bay',
                'type' => 'security_breach',
                'severity' => 'high',
                'description' => 'A vehicle without a parking permit was found in the loading bay. Driver was identified and warned. Moving forward, all offenders should be issued a written warning.',
                'location' => $carPark->name,
                'status' => 'in_progress',
                'escalation_level' => 1,
                'client_site_id' => $carPark->id,
                'guard' => 'G-DEMO-004',
                'created_days_ago' => 7,
            ],
            [
                'title' => 'Lighting failure in the parking area',
                'type' => 'equipment_failure',
                'severity' => 'medium',
                'description' => 'Two floodlights in the car park are not working. This presents a security risk at night. Maintenance ticket raised.',
                'location' => $carPark->name,
                'status' => 'resolved',
                'escalation_level' => 0,
                'client_site_id' => $carPark->id,
                'guard' => 'G-DEMO-005',
                'created_days_ago' => 14,
                'resolved_days_ago' => 12,
            ],
            [
                'title' => 'Fuel station cash pickup escorted safely',
                'type' => 'other',
                'severity' => 'low',
                'description' => 'Escorted the fuel station cash pickup. Handover to the bank courier completed. No issues.',
                'location' => $fuel->name,
                'status' => 'closed',
                'escalation_level' => 0,
                'client_site_id' => $fuel->id,
                'guard' => 'G-DEMO-002',
                'created_days_ago' => 20,
                'resolved_days_ago' => 20,
            ],
        ];

        foreach ($incidents as $data) {
            $guard = $guards->get($data['guard']);

            $createdAt = now()->subDays($data['created_days_ago'])->startOfDay()->addHours(9);
            $resolvedAt = isset($data['resolved_days_ago'])
                ? now()->subDays($data['resolved_days_ago'])->startOfDay()->addHours(15)
                : null;

            $incident = Incident::firstOrCreate(
                ['client_site_id' => $data['client_site_id'], 'title' => $data['title']],
                [
                    'type' => $data['type'],
                    'severity' => $data['severity'],
                    'description' => $data['description'],
                    'location' => $data['location'],
                    'status' => $data['status'],
                    'escalation_level' => $data['escalation_level'],
                    'client_id' => $client->id,
                    'reporter_id' => $reporterId,
                    'guard_id' => $guard?->id,
                    'created_at' => $createdAt,
                    'resolved_at' => $resolvedAt,
                ]
            );

            if ($incident->wasRecentlyCreated && $resolvedAt !== null) {
                $incident->update(['resolved_at' => $resolvedAt]);
            }
        }
    }

    /**
     * Weekly roster: [weekday] => [site, employee_id, start, end, shift_type]
     */
    private function weeklyPattern($main, $carPark, $fuel): array
    {
        return [
            'monday' => [
                [$main, 'G-DEMO-002', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-003', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-004', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
            'tuesday' => [
                [$main, 'G-DEMO-003', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-002', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-005', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-004', '22:00', '06:00', 'night'],
                [$main, 'G-DEMO-001', '08:00', '16:00', 'day'], // sergeant supervision
            ],
            'wednesday' => [
                [$main, 'G-DEMO-002', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-004', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-003', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
            'thursday' => [
                [$main, 'G-DEMO-003', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-002', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-004', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
            'friday' => [
                [$main, 'G-DEMO-002', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-003', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-004', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
            'saturday' => [
                [$main, 'G-DEMO-004', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-002', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-003', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
            'sunday' => [
                [$main, 'G-DEMO-003', '06:00', '14:00', 'day'],
                [$main, 'G-DEMO-004', '14:00', '22:00', 'day'],
                [$carPark, 'G-DEMO-002', '06:00', '14:00', 'day'],
                [$fuel, 'G-DEMO-005', '22:00', '06:00', 'night'],
            ],
        ];
    }

    private function dayOffset(string $day): int
    {
        return [
            'monday' => 0, 'tuesday' => 1, 'wednesday' => 2, 'thursday' => 3,
            'friday' => 4, 'saturday' => 5, 'sunday' => 6,
        ][$day] ?? 0;
    }

    private function checkIn(?Guard $guard, ClientSite $site, string $dateString, string $time, string $status, ?int $reporterId): void
    {
        if (!$guard) {
            return;
        }

        // Use a Carbon instance so the `date` match is format-consistent
        // with the stored value (SQLite stores datetimes, not plain dates).
        $attendance = Attendance::firstOrNew([
            'guard_id' => $guard->id,
            'date' => Carbon::parse($dateString),
        ]);

        if ($attendance->exists) {
            return;
        }

        $attendance->fill([
            'supervisor_id' => $reporterId,
            'client_site_id' => $site->id,
            'check_in_time' => $time,
            'status' => $status,
        ])->save();
    }

    private function checkOut(?Guard $guard, string $dateString, string $time): void
    {
        if (!$guard) {
            return;
        }

        $attendance = Attendance::where('guard_id', $guard->id)
            ->where('date', $dateString)
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->first();

        if ($attendance) {
            $attendance->update(['check_out_time' => $time]);
        }
    }

    private function createShift(Guard $guard, ClientSite $site, string $date, string $start, string $end, string $shiftType, ?int $assignedBy): void
    {
        $startAt = Carbon::parse($date . ' ' . $start . ':00');
        $endAt = Carbon::parse($date . ' ' . $end . ':00');
        if ($endAt->lessThanOrEqualTo($startAt)) {
            $endAt->addDay();
        }

        $exists = Shift::withoutEvents(function () use ($guard, $site, $startAt) {
            return Shift::where('guard_id', $guard->id)
                ->where('client_site_id', $site->id)
                ->where('start_time', $startAt)
                ->exists();
        });

        if ($exists) {
            return;
        }

        // Derive status from now so the portal shows a realistic roster.
        $status = 'scheduled';
        if ($startAt->lte(now()) && $endAt->gte(now())) {
            $status = 'in_progress';
        } elseif ($endAt->lt(now())) {
            $status = 'completed';
        }

        $payload = [
            'guard_id' => $guard->id,
            'client_site_id' => $site->id,
            'assigned_by' => $assignedBy,
            'date' => $date,
            'start_time' => $startAt,
            'end_time' => $endAt,
            'shift_type' => $shiftType,
            'status' => $status,
            'source' => 'manual_roster_entry',
        ];

        if (in_array($status, ['in_progress', 'completed'], true)) {
            $payload['actual_start_time'] = $startAt->copy()->addMinutes(2);
        }
        if ($status === 'completed') {
            $payload['actual_end_time'] = $endAt->copy()->subMinutes(3);
        }

        Shift::withoutEvents(function () use ($payload) {
            Shift::create($payload);
        });
    }
}
