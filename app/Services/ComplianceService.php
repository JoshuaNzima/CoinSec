<?php

namespace App\Services;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardInfraction;
use Illuminate\Support\Facades\DB;

/**
 * Central service for HR compliance metrics.
 *
 * Extracts the profile-completeness and infraction aggregation logic that was
 * previously duplicated inside HR DashboardController so that other modules
 * (Supervisor, Super Admin) can reuse the same compliance calculations.
 */
class ComplianceService
{
    /**
     * Field keys that are checked for profile completeness.
     */
    public const REQUIRED_FIELDS = [
        'phone',
        'date_of_birth',
        'id_number',
        'hire_date',
        'emergency_contact',
    ];

    /**
     * Count of guards missing each required HR field.
     */
    public function missingFieldCounts(): array
    {
        return [
            'phone'              => Guard::whereNull('phone')->orWhere('phone', '')->count(),
            'date_of_birth'      => Guard::whereNull('date_of_birth')->count(),
            'id_number'          => Guard::whereNull('id_number')->orWhere('id_number', '')->count(),
            'hire_date'          => Guard::whereNull('hire_date')->count(),
            'emergency_contact'  => Guard::whereNull('emergency_contact_phone')->orWhere('emergency_contact_phone', '')->count(),
        ];
    }

    /**
     * Guards with at least one missing required HR field, limited for lists.
     *
     * @return array<int, array{id:int, name:string, employee_id:?string, missing:string[]}>
     */
    public function incompleteProfiles(int $limit = 10): array
    {
        return Guard::query()
            ->where(function ($q) {
                $q->whereNull('phone')->orWhere('phone', '')
                    ->orWhereNull('date_of_birth')
                    ->orWhereNull('id_number')->orWhere('id_number', '')
                    ->orWhereNull('hire_date')
                    ->orWhereNull('emergency_contact_phone')->orWhere('emergency_contact_phone', '');
            })
            ->orderBy('name')
            ->limit($limit)
            ->get(['id', 'name', 'employee_id', 'phone', 'date_of_birth', 'id_number', 'hire_date', 'emergency_contact_phone'])
            ->map(function ($g) {
                return [
                    'id'           => $g->id,
                    'name'         => $g->name,
                    'employee_id'  => $g->employee_id,
                    'missing'      => $this->missingFieldsFor($g),
                ];
            })
            ->toArray();
    }

    /**
     * Overall profile-completeness rate (0-100) across active guards.
     */
    public function completenessRate(): float
    {
        $total = Guard::where('status', 'active')->count();
        if ($total === 0) {
            return 0.0;
        }

        $complete = Guard::where('status', 'active')
            ->whereNotNull('phone')->where('phone', '!=', '')
            ->whereNotNull('date_of_birth')
            ->whereNotNull('id_number')->where('id_number', '!=', '')
            ->whereNotNull('hire_date')
            ->whereNotNull('emergency_contact_phone')->where('emergency_contact_phone', '!=', '')
            ->count();

        return round(($complete / $total) * 100, 1);
    }

    /**
     * List the missing-field keys for a single guard.
     *
     * @return string[]
     */
    public function missingFieldsFor(Guard $guard): array
    {
        $missing = [];
        if (empty($guard->phone)) $missing[] = 'phone';
        if (empty($guard->date_of_birth)) $missing[] = 'date_of_birth';
        if (empty($guard->id_number)) $missing[] = 'id_number';
        if (empty($guard->hire_date)) $missing[] = 'hire_date';
        if (empty($guard->emergency_contact_phone)) $missing[] = 'emergency_contact';
        return $missing;
    }

    /**
     * Infraction counts grouped by severity for the current window.
     */
    public function infractionBreakdown(int $days = 30): array
    {
        $since = now()->subDays($days)->startOfDay();

        return GuardInfraction::where('created_at', '>=', $since)
            ->select('severity', DB::raw('COUNT(*) as cnt'))
            ->groupBy('severity')
            ->pluck('cnt', 'severity')
            ->toArray();
    }

    /**
     * Top guards by infraction count within the current window.
     *
     * @return array<int, array{guard:?array{id:int,name:string,employee_id:?string}, count:int, last_incident_at:?string}>
     */
    public function topInfractions(int $days = 30, int $limit = 5): array
    {
        $since = now()->subDays($days)->startOfDay();

        return GuardInfraction::with('guardRelation:id,name,employee_id')
            ->where('created_at', '>=', $since)
            ->select('guard_id', DB::raw('COUNT(*) as cnt'), DB::raw('MAX(incident_date) as last_incident_at'))
            ->groupBy('guard_id')
            ->orderByDesc('cnt')
            ->limit($limit)
            ->get()
            ->map(function ($row) {
                return [
                    'guard'            => $row->guardRelation ? [
                        'id'          => $row->guardRelation->id,
                        'name'        => $row->guardRelation->name,
                        'employee_id' => $row->guardRelation->employee_id,
                    ] : null,
                    'count'            => (int) $row->cnt,
                    'last_incident_at' => optional($row->last_incident_at)?->toDateTimeString(),
                ];
            })
            ->toArray();
    }

    /**
     * Pending / reviewed infractions that need follow-up.
     *
     * @return array<int, array{id:int, type:?string, severity:?string, incident_date:?string, status:?string, guard:?array}>
     */
    public function followUpInfractions(int $limit = 20): array
    {
        return GuardInfraction::with('guardRelation:id,name,employee_id')
            ->whereIn('status', ['pending', 'reviewed'])
            ->orderByDesc('incident_date')
            ->limit($limit)
            ->get(['id', 'guard_id', 'type', 'severity', 'incident_date', 'status'])
            ->map(function ($i) {
                return [
                    'id'            => $i->id,
                    'type'          => $i->type,
                    'severity'      => $i->severity,
                    'incident_date' => optional($i->incident_date)?->toDateTimeString(),
                    'status'        => $i->status,
                    'guard'         => $i->guardRelation ? [
                        'id'          => $i->guardRelation->id,
                        'name'        => $i->guardRelation->name,
                        'employee_id' => $i->guardRelation->employee_id,
                    ] : null,
                ];
            })
            ->toArray();
    }

    /**
     * Infraction counts grouped by status for dashboard summary.
     */
    public function infractionStatusSummary(): array
    {
        $summary = GuardInfraction::select('status', DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->pluck('cnt', 'status')
            ->toArray();

        return [
            'pending'  => (int) ($summary['pending'] ?? 0),
            'reviewed' => (int) ($summary['reviewed'] ?? 0),
            'resolved' => (int) ($summary['resolved'] ?? 0),
            'total'    => (int) array_sum($summary),
        ];
    }
}
