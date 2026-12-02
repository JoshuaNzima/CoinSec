<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Illuminate\Http\JsonResponse;
use App\Traits\ManagesQRCodes;
use App\Models\Guards\Guard;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Attendance;
use App\Models\Guards\DownReport;
use App\Models\Camera;
use App\Models\CameraAlert;
use App\Models\Zone;
use App\Models\Guards\Client;
use App\Models\Incident;
use App\Models\Down;
use App\Models\ScanTag;
use App\Models\Setting;
use App\Models\User;
use App\Services\KpiAggregationService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Inertia\Response as InertiaResponse;

class ControlRoomDashboardController extends Controller
{
    use ManagesQRCodes;

    public function __construct(
        private readonly KpiAggregationService $kpis,
        private readonly \App\Services\ReliefStaffingService $reliefStaffing,
    ) {
    }

    /**
     * Maps each dashboard role to the Inertia page it renders.
     * Single source of truth for the role → page contract.
     */
    private const ROLE_DASHBOARD_MAP = [
        'operations_manager' => 'ControlRoom/OperationsDashboard',
        'operations_officer' => 'ControlRoom/OperationsDashboard',
    ];

    public function index(): InertiaResponse
    {
        $stats = $this->getDashboardStats();

        $basePayload = [
            'stats' => $stats,
            'recentIncidents' => $this->getRecentIncidents(),
            'activeAlerts' => $this->getActiveAlerts(),
            'coverageData' => $this->getCoverageData(),
            'attendanceData' => $this->getAttendanceData(),
            'zones' => $this->getZonesData(),
            'recentScans' => $this->getRecentScans(),
        ];

        $dashboardRole = $this->resolveDashboardRole(auth()->user());

        // Non-operations roles keep the standard control-room dashboard.
        if ($dashboardRole === null) {
            return Inertia::render('ControlRoom/Dashboard', $basePayload);
        }

        $siteStaffing = $this->getSitesStaffingData();
        $clientsWithoutActiveSites = $this->getClientsWithoutActiveSites();

        // Both operations roles render one role-driven page (master item 2.2).
        // The role travels as a prop; the payload is identical for both.
        return Inertia::render(self::ROLE_DASHBOARD_MAP[$dashboardRole], array_merge($basePayload, [
            'dashboardRole' => $dashboardRole,
            'escalatedIncidents' => $this->getEscalatedIncidents(),
            'escalatedDowns' => $this->getEscalatedDowns(),
            'personnel' => $this->getPersonnelSummary(),
            'sites' => $siteStaffing['sites'],
            'clientsWithoutActiveSites' => $clientsWithoutActiveSites,
            'reliefStaffing' => $this->reliefStaffing->summarize(
                ClientSite::with('client:id,name')->where('status', 'active')->get(),
            ),
            'deployments' => $this->getDeploymentsData(),
            'qrScans' => $this->buildQrScansData(),
            'stats' => array_merge($stats, [
                'understaffedSites' => $siteStaffing['understaffed_count'],
                'clientsWithoutActiveSites' => count($clientsWithoutActiveSites),
                'pendingReplacements' => $this->getPendingReplacementsCount(),
            ]),
        ]));
    }

    /**
     * Resolve the dashboard role for a given user based on the role map.
     * Falls back to null so the default control-room dashboard renders.
     */
    private function resolveDashboardRole(?User $user): ?string
    {
        if (!$user) {
            return null;
        }

        foreach (array_keys(self::ROLE_DASHBOARD_MAP) as $role) {
            if ($user->hasRole($role)) {
                return $role;
            }
        }

        return null;
    }

    private function getDashboardStats(): array
    {
        try {
            $today = Carbon::today();

            return [
                'overallCoverage' => $this->kpis->overallCoverage($today),
                'activeGuards' => $this->kpis->activeGuardCount(),
                'totalSites' => $this->kpis->activeSiteCount(),
                'activeIncidents' => DownReport::where('created_at', '>=', $today)->count(),
                'flaggedGuards' => Guard::where('risk_level', 'high')->count(),
                'totalClients' => Client::where('status', 'active')->count(),
                'totalCameras' => Camera::where('status', 'active')->count(),
                'todayAttendance' => $this->kpis->attendanceCount($today),
                'pendingIncidents' => DownReport::where('created_at', '>=', $today->copy()->subDays(3))->count(),
                'resolvedIncidents' => DownReport::where('created_at', '>=', $today->copy()->subDays(7))
                    ->where('created_at', '<', $today->copy()->subDays(3))->count(),
                'todayScans' => ScanTag::whereDate('created_at', $today)->count(),
            ];
        } catch (\Throwable $e) {
            Log::error('Control room dashboard stats failed: ' . $e->getMessage());
            return [
                'overallCoverage' => 0,
                'activeGuards' => 0,
                'totalSites' => 0,
                'activeIncidents' => 0,
                'flaggedGuards' => 0,
                'totalClients' => 0,
                'totalCameras' => 0,
                'todayAttendance' => 0,
                'pendingIncidents' => 0,
                'resolvedIncidents' => 0,
                'todayScans' => 0,
            ];
        }
    }

    private function getRecentIncidents(): array
    {
        try {
            return DownReport::with(['supervisor', 'clientSite.client'])
                ->orderBy('created_at', 'desc')
                ->limit(5)
                ->get()
                ->map(function ($incident) {
                    return [
                        'id' => $incident->id,
                        'title' => $incident->reason ?? 'Down Report',
                        'type' => 'down_report',
                        'status' => 'open',
                        'severity' => 'medium',
                        'guard_name' => $incident->supervisor?->name ?? 'Unknown',
                        'site_name' => $incident->clientSite?->name ?? 'Unknown',
                        'client_name' => $incident->clientSite?->client?->name ?? 'Unknown',
                        'created_at' => $incident->created_at?->format('Y-m-d H:i') ?? '',
                        'escalation_level' => 0,
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load recent incidents: ' . $e->getMessage());
            return [];
        }
    }

    private function getActiveAlerts(): array
    {
        try {
            $overdueHours = Setting::getOperationalSettings()['attendance']['alerts']['overdue_checkout_hours'];
            $now = Carbon::now();
            $today = Carbon::today();

            $overdueCount = Attendance::whereDate('date', $today)
                ->whereNotNull('check_in_time')
                ->whereNull('check_out_time')
                ->get(['id', 'date', 'check_in_time'])
                ->filter(function ($attendance) use ($now, $overdueHours) {
                    $dateString = $attendance->date?->toDateString() ?: (string) $attendance->getRawOriginal('date');
                    $rawCheckIn = $attendance->getRawOriginal('check_in_time') ?: null;
                    if (!$dateString || !$rawCheckIn) return false;
                    try {
                        $checkInAt = Carbon::parse($dateString . ' ' . $rawCheckIn);
                    } catch (\Throwable $e) {
                        return false;
                    }
                    return $now->greaterThanOrEqualTo($checkInAt->copy()->addHours($overdueHours));
                })
                ->count();

            return [
                'high_priority' => DownReport::where('created_at', '>=', $today)->count(),
                'medium_priority' => DownReport::where('created_at', '>=', $today->copy()->subDays(3))
                    ->where('created_at', '<', $today)->count(),
                'low_priority' => DownReport::where('created_at', '>=', $today->copy()->subDays(7))
                    ->where('created_at', '<', $today->copy()->subDays(3))->count(),
                'attendance_alerts' => $overdueCount,
                'camera_alerts' => CameraAlert::where('status', 'active')->count(),
            ];
        } catch (\Throwable $e) {
            Log::warning('Failed to load active alerts: ' . $e->getMessage());
            return [
                'high_priority' => 0,
                'medium_priority' => 0,
                'low_priority' => 0,
                'attendance_alerts' => 0,
                'camera_alerts' => 0,
            ];
        }
    }

    private function getCoverageData(): array
    {
        try {
            $last7Days = [];
            for ($i = 6; $i >= 0; $i--) {
                $date = Carbon::today()->subDays($i);
                $last7Days[] = [
                    'date' => $date->format('M d'),
                    'coverage' => $this->kpis->overallCoverage($date),
                ];
            }
            return $last7Days;
        } catch (\Throwable $e) {
            Log::warning('Failed to load coverage data: ' . $e->getMessage());
            return [];
        }
    }

    private function getAttendanceData(): array
    {
        try {
            $last7Days = [];
            for ($i = 6; $i >= 0; $i--) {
                $date = Carbon::today()->subDays($i);
                $last7Days[] = [
                    'date' => $date->format('M d'),
                    'attendance' => $this->kpis->attendanceCount($date),
                ];
            }
            return $last7Days;
        } catch (\Throwable $e) {
            Log::warning('Failed to load attendance data: ' . $e->getMessage());
            return [];
        }
    }

    private function getZonesData(): array
    {
        try {
            return Zone::query()
                ->withCount(['sites'])
                ->get()
                ->map(function ($zone) {
                    $activeGuards = Guard::where('status', 'active')
                        ->whereHas('assignments', function ($query) use ($zone) {
                            $query->where('is_active', true)
                                ->where('start_date', '<=', today())
                                ->where(function ($q) {
                                    $q->whereNull('end_date')->orWhere('end_date', '>=', today());
                                })
                                ->whereHas('clientSite', function ($q) use ($zone) {
                                    $q->where('zone_id', $zone->id);
                                });
                        })
                        ->count();

                    $requiredGuards = $zone->required_guard_count ?? 0;
                    $coverage = $requiredGuards > 0 ? round(($activeGuards / $requiredGuards) * 100, 1) : 0;

                    return [
                        'id' => $zone->id,
                        'name' => $zone->name,
                        'coverage' => $coverage,
                        'guards' => $activeGuards,
                        'required_guards' => $requiredGuards,
                        'sites' => $zone->sites_count ?? 0,
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load zones data: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Get recent scan tags for the dashboard feed
     */
    private function getRecentScans(): array
    {
        try {
            return ScanTag::with(['checkpointScan.supervisor'])
                ->orderBy('created_at', 'desc')
                ->limit(8)
                ->get()
                ->map(function ($tag) {
                    $tags = $tag->tags ?? [];
                    return [
                        'id' => $tag->id,
                        'supervisor_name' => $tags['supervisor_name']
                            ?? $tag->checkpointScan?->supervisor?->name
                            ?? 'Unknown',
                        'site_name' => $tags['site_name'] ?? 'Unknown',
                        'checkpoint_name' => $tags['checkpoint_name']
                            ?? $tag->checkpointScan?->checkpoint?->name
                            ?? '',
                        'client_name' => $tags['client_name'] ?? '',
                        'scanned_at' => $tags['scanned_at'] ?? $tag->created_at?->toIso8601String(),
                        'location_quality' => $tags['location_quality'] ?? 'unknown',
                        'location_verified' => $tags['location_verified'] ?? false,
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load recent scans: ' . $e->getMessage());
            return [];
        }
    }

    private function getEscalatedIncidents(): array
    {
        try {
            return Incident::with(['reporter', 'client', 'clientSite'])
                ->where('status', 'escalated')
                ->orderByDesc('updated_at')
                ->limit(10)
                ->get()
                ->map(function ($incident) {
                    return [
                        'id' => $incident->id,
                        'title' => $incident->title,
                        'severity' => $incident->severity,
                        'status' => $incident->status,
                        'escalation_level' => $incident->escalation_level,
                        'reported_by' => $incident->reporter?->name ?? 'Unknown',
                        'client_name' => $incident->client?->name ?? 'Unknown',
                        'site_name' => $incident->clientSite?->name ?? 'Unknown',
                        'updated_at' => optional($incident->updated_at ?? $incident->created_at)->format('Y-m-d H:i'),
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load escalated incidents: ' . $e->getMessage());
            return [];
        }
    }

    private function getEscalatedDowns(): array
    {
        try {
            return Down::with(['reporter', 'client', 'clientSite'])
                ->where('status', 'escalated')
                ->orderByDesc('updated_at')
                ->limit(10)
                ->get()
                ->map(function ($down) {
                    return [
                        'id' => $down->id,
                        'title' => $down->title,
                        'type' => $down->type,
                        'status' => $down->status,
                        'escalation_level' => $down->escalation_level,
                        'reported_by' => $down->reporter?->name ?? 'Unknown',
                        'client_name' => $down->client?->name ?? 'Unknown',
                        'site_name' => $down->clientSite?->name ?? 'Unknown',
                        'updated_at' => optional($down->updated_at ?? $down->created_at)->format('Y-m-d H:i'),
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load escalated downs: ' . $e->getMessage());
            return [];
        }
    }

    private function getPersonnelSummary(): array
    {
        try {
            $today = Carbon::today();

            $guardsTotal = Guard::count();
            $guardsActive = $this->kpis->activeGuardCount();
            $guardsOnDuty = Guard::onDuty()->count();
            $guardsUnassigned = Guard::where('status', 'active')
                ->whereDoesntHave('assignments', function ($q) use ($today) {
                    $q->where('is_active', true)
                        ->where('start_date', '<=', $today)
                        ->where(function ($q2) use ($today) {
                            $q2->whereNull('end_date')->orWhere('end_date', '>=', $today);
                        });
                })
                ->count();

            $supervisorsTotal = User::role('supervisor')->count();
            $supervisorsActiveToday = Attendance::whereDate('date', $today)
                ->whereHas('supervisor', function ($q) {
                    $q->role('supervisor');
                })
                ->distinct('supervisor_id')
                ->count('supervisor_id');

            $zoneCommandersTotal = User::role('zone_commander')->count();

            $zonesTotal = Zone::count();
            $zonesWithCommander = Zone::whereHas('commander')->count();

            return [
                'guards' => [
                    'total' => $guardsTotal,
                    'active' => $guardsActive,
                    'on_duty' => $guardsOnDuty,
                    'unassigned' => $guardsUnassigned,
                ],
                'supervisors' => [
                    'total' => $supervisorsTotal,
                    'active_today' => $supervisorsActiveToday,
                ],
                'zone_commanders' => [
                    'total' => $zoneCommandersTotal,
                    'zones_with_commander' => $zonesWithCommander,
                    'zones_total' => $zonesTotal,
                ],
            ];
        } catch (\Throwable $e) {
            Log::warning('Failed to load personnel summary: ' . $e->getMessage());
            return [
                'guards' => ['total' => 0, 'active' => 0, 'on_duty' => 0, 'unassigned' => 0],
                'supervisors' => ['total' => 0, 'active_today' => 0],
                'zone_commanders' => ['total' => 0, 'zones_with_commander' => 0, 'zones_total' => 0],
            ];
        }
    }

    /**
     * Get detailed site data for field operations
     */
    private function getSitesStaffingData(): array
    {
        $today = Carbon::today();
        $sites = ClientSite::with(['client', 'zone'])
            ->where('status', 'active')
            ->orderBy('id')
            ->get();
        $siteIds = $sites->pluck('id');
        $guardCounts = \App\Models\Guards\GuardAssignment::query()
            ->selectRaw('client_site_id, COUNT(DISTINCT guard_id) as guard_count')
            ->whereIn('client_site_id', $siteIds)
            ->where('is_active', true)
            ->where('start_date', '<=', $today)
            ->where(function ($query) use ($today) {
                $query->whereNull('end_date')->orWhere('end_date', '>=', $today);
            })
            ->groupBy('client_site_id')
            ->pluck('guard_count', 'client_site_id');

        $siteData = $sites->map(function ($site) use ($today, $guardCounts) {
            $guardCount = (int) ($guardCounts[$site->id] ?? 0);
            $requiredGuards = max(0, (int) ($site->required_guards ?? 1));
            $attendanceToday = Attendance::where('client_site_id', $site->id)
                ->whereDate('date', $today)
                ->count();
            $lastIncident = Down::where('client_site_id', $site->id)
                ->orderByDesc('created_at')
                ->first();

            return [
                'id' => $site->id,
                'name' => $site->name,
                'client_name' => $site->client?->name ?? 'Unknown',
                'zone_name' => $site->zone?->name ?? 'No Zone',
                'guard_count' => $guardCount,
                'required_guards' => $requiredGuards,
                'attendance_today' => $attendanceToday,
                'status' => $guardCount < $requiredGuards ? 'understaffed' : 'active',
                'last_incident' => $lastIncident?->created_at?->toIso8601String(),
            ];
        });

        return [
            'sites' => $siteData->values()->all(),
            'understaffed_count' => $siteData->where('status', 'understaffed')->count(),
        ];
    }

    /**
     * Get deployment data by zone
     */
    private function getDeploymentsData(): array
    {
        try {
            $today = Carbon::today();

            return Zone::with(['sites', 'sites.guardAssignments'])
                ->get()
                ->map(function ($zone) use ($today) {
                    $totalSites = $zone->sites->count();
                    $coveredSites = $zone->sites->filter(function ($site) use ($today) {
                        return $site->guardAssignments
                            ->where('is_active', true)
                            ->where('start_date', '<=', $today)
                            ->where(function ($assignment) use ($today) {
                                return $assignment->end_date === null || $assignment->end_date >= $today;
                            })
                            ->isNotEmpty();
                    })->count();

                    $totalGuards = Guard::where('zone_id', $zone->id)->count();
                    $activeGuards = Guard::where('zone_id', $zone->id)
                        ->where('status', 'active')
                        ->count();

                    $coveragePercentage = $totalSites > 0 ? round(($coveredSites / $totalSites) * 100, 1) : 0;

                    return [
                        'zone_name' => $zone->name,
                        'total_sites' => $totalSites,
                        'covered_sites' => $coveredSites,
                        'total_guards' => $totalGuards,
                        'active_guards' => $activeGuards,
                        'coverage_percentage' => $coveragePercentage,
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load deployments data: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Active clients without an active site are tracked separately from site staffing.
     *
     * @return array<int, array{id: int, name: string}>
     */
    private function getClientsWithoutActiveSites(): array
    {
        return Client::query()
            ->select(['id', 'name'])
            ->where('status', 'active')
            ->whereDoesntHave('sites', fn ($query) => $query->where('status', 'active'))
            ->orderBy('name')
            ->get()
            ->map(fn (Client $client) => ['id' => $client->id, 'name' => $client->name])
            ->all();
    }

    /**
     * Count guards needing replacement (downs, absences, etc.)
     */
    private function getPendingReplacementsCount(): int
    {
        try {
            $today = Carbon::today();

            // Count active downs that need guard replacement
            return Down::whereIn('status', ['open', 'escalated'])
                ->whereDate('created_at', '>=', $today->copy()->subDays(7))
                ->count();
        } catch (\Throwable $e) {
            Log::warning('Failed to count pending replacements: ' . $e->getMessage());
            return 0;
        }
    }

    /**
     * Live QR scan payload for the dashboard's polling endpoint.
     */
    public function getQrScansData(): JsonResponse
    {
        return response()->json(array_merge(['success' => true], $this->buildQrScansData()));
    }

    /**
     * Build the flat QR scan payload.
     *
     * One definition per figure (module standard S8): the dashboard's initial
     * `qrScans` prop and the live `qr-scans` endpoint both read this, so the two
     * can never drift.
     */
    private function buildQrScansData(): array
    {
        try {
            // Use last 24 hours for better timezone handling
            $todayScans = ScanTag::with(['checkpointScan.supervisor', 'checkpointScan.checkpoint.clientSite.client'])
                ->where('created_at', '>=', Carbon::now()->subHours(24))
                ->orderByDesc('created_at')
                ->get();

            $successful = $todayScans->filter(function ($scan) {
                return ($scan->tags['location_verified'] ?? false) || ($scan->checkpointScan?->location_verified ?? false);
            })->count();
            $failed = $todayScans->count() - $successful;

            $bySite = $todayScans
                ->groupBy(function ($scan) {
                    return $scan->tags['site_name'] ?? $scan->checkpointScan?->checkpoint?->clientSite?->name ?? 'Unknown Site';
                })
                ->map(function ($scans, $siteName) {
                    return [
                        'site_name' => $siteName,
                        'scan_count' => $scans->count(),
                        'last_scan' => $scans->first()?->created_at?->toIso8601String(),
                    ];
                })
                ->sortByDesc('scan_count')
                ->values()
                ->toArray();

            $byHour = collect(range(0, 23))->map(function ($hour) use ($todayScans) {
                $count = $todayScans->filter(function ($scan) use ($hour) {
                    return $scan->created_at->hour === $hour;
                })->count();
                return [
                    'hour' => sprintf('%02d:00', $hour),
                    'count' => $count,
                ];
            })->toArray();

            $recentScans = $todayScans->take(20)->map(function ($scan) {
                $tags = $scan->tags ?? [];
                $checkpointScan = $scan->checkpointScan;
                return [
                    'id' => $scan->id,
                    'checkpoint_scan_id' => $checkpointScan?->id,
                    'guard_name' => $tags['guard_name'] 
                        ?? $tags['supervisor_name'] 
                        ?? $checkpointScan?->supervisor?->name 
                        ?? 'Unknown',
                    'site_name' => $tags['site_name'] 
                        ?? $checkpointScan?->checkpoint?->clientSite?->name 
                        ?? 'Unknown',
                    'checkpoint_name' => $tags['checkpoint_name'] 
                        ?? $checkpointScan?->checkpoint?->name 
                        ?? 'Unknown',
                    'type' => $tags['scan_type'] ?? 'check_in',
                    'status' => ($tags['location_verified'] ?? false) || ($checkpointScan?->location_verified ?? false) ? 'success' : 'failed',
                    'scanned_at' => $scan->created_at->toIso8601String(),
                    'latitude' => $checkpointScan?->latitude ?? $tags['latitude'] ?? null,
                    'longitude' => $checkpointScan?->longitude ?? $tags['longitude'] ?? null,
                    'location_verified' => $tags['location_verified'] ?? $checkpointScan?->location_verified ?? false,
                ];
            })->toArray();

            // By type today
            $byType = $todayScans
                ->groupBy(function ($scan) {
                    return $scan->tags['scan_type'] ?? 'check_in';
                })
                ->map(function ($scans, $type) {
                    return [
                        'type' => $type ?: 'check_in',
                        'count' => $scans->count(),
                    ];
                })
                ->values()
                ->toArray();

            // Week data for trends and top scanners
            $weekScans = ScanTag::with(['checkpointScan.supervisor'])
                ->where('created_at', '>=', Carbon::today()->subDays(6))
                ->orderByDesc('created_at')
                ->get();

            // Daily trend for week
            $dailyTrend = collect(range(0, 6))->map(function ($dayOffset) use ($weekScans) {
                $date = Carbon::today()->subDays($dayOffset);
                $count = $weekScans->filter(function ($scan) use ($date) {
                    return $scan->created_at->toDateString() === $date->toDateString();
                })->count();
                return [
                    'date' => $date->toDateString(),
                    'count' => $count,
                ];
            })->reverse()->values()->toArray();

            // Top guards for week
            $byGuard = $weekScans
                ->filter(function ($scan) {
                    return ($scan->tags['location_verified'] ?? false) || ($scan->checkpointScan?->location_verified ?? false);
                })
                ->groupBy(function ($scan) {
                    return $scan->tags['guard_name'] 
                        ?? $scan->tags['supervisor_name'] 
                        ?? $scan->checkpointScan?->supervisor?->name 
                        ?? 'Unknown';
                })
                ->map(function ($scans, $guardName) {
                    return [
                        'guard_name' => $guardName,
                        'scan_count' => $scans->count(),
                        'site_name' => $scans->first()?->tags['site_name'] ?? 'Unknown',
                    ];
                })
                ->sortByDesc('scan_count')
                ->take(10)
                ->values()
                ->toArray();

            // Issues
            $failedScans = $todayScans->filter(function ($scan) {
                return !($scan->tags['location_verified'] ?? false) && !($scan->checkpointScan?->location_verified ?? false);
            })->count();

            $gpsMismatches = $todayScans->filter(function ($scan) {
                return ($scan->tags['location_quality'] ?? '') === 'poor' 
                    || ($scan->tags['gps_mismatch'] ?? false);
            })->count();

            return [
                'totalToday' => $todayScans->count(),
                'successful' => $successful,
                'failed' => $failed,
                'bySite' => $bySite,
                'byHour' => $byHour,
                'byType' => $byType,
                'recentScans' => $recentScans,
                'week' => [
                    'total' => $weekScans->count(),
                    'dailyTrend' => $dailyTrend,
                    'byGuard' => $byGuard,
                ],
                'issues' => [
                    'failedScans' => $failedScans,
                    'gpsMismatches' => $gpsMismatches,
                    'duplicateScans' => 0,
                    'suspiciousActivity' => [],
                ],
            ];
        } catch (\Throwable $e) {
            Log::warning('Failed to load QR scans data: ' . $e->getMessage());
            return [
                'totalToday' => 0,
                'successful' => 0,
                'failed' => 0,
                'bySite' => [],
                'byHour' => [],
                'byType' => [],
                'recentScans' => [],
                'week' => [
                    'total' => 0,
                    'dailyTrend' => [],
                    'byGuard' => [],
                ],
                'issues' => [
                    'failedScans' => 0,
                    'gpsMismatches' => 0,
                    'duplicateScans' => 0,
                    'suspiciousActivity' => [],
                ],
            ];
        }
    }

    /**
     * Get detailed QR scan information
     */
    public function getQrScanDetail($scanId): JsonResponse
    {
        try {
            $scanTag = ScanTag::with(['checkpointScan.supervisor', 'checkpointScan.checkpoint.clientSite.client'])
                ->where('id', $scanId)
                ->firstOrFail();

            $checkpointScan = $scanTag->checkpointScan;
            $checkpoint = $checkpointScan?->checkpoint;
            $site = $checkpoint?->clientSite;
            $client = $site?->client;
            $supervisor = $checkpointScan?->supervisor;
            $tags = $scanTag->tags ?? [];

            return response()->json([
                'success' => true,
                'id' => $scanTag->id,
                'checkpoint_scan_id' => $checkpointScan?->id,
                'scanned_at' => $scanTag->created_at?->toIso8601String(),
                'guard' => [
                    'name' => $tags['guard_name'] ?? $tags['supervisor_name'] ?? $supervisor?->name ?? 'Unknown',
                    'phone' => $supervisor?->phone ?? null,
                    'position' => $supervisor?->position ?? 'Guard',
                ],
                'checkpoint' => [
                    'id' => $checkpoint?->id,
                    'name' => $checkpoint?->name ?? $tags['checkpoint_name'] ?? 'Unknown',
                    'code' => $checkpoint?->code ?? null,
                    'type' => $checkpoint?->type ?? 'qr',
                    'scan_radius_meters' => $checkpoint?->scan_radius_meters ?? 50,
                ],
                'site' => [
                    'id' => $site?->id,
                    'name' => $site?->name ?? $tags['site_name'] ?? 'Unknown',
                    'address' => $site?->address ?? null,
                ],
                'client' => [
                    'id' => $client?->id,
                    'name' => $client?->name ?? $tags['client_name'] ?? 'Unknown',
                ],
                'scan_type' => $tags['scan_type'] ?? 'check_in',
                'location' => [
                    'latitude' => $checkpointScan?->latitude ?? $tags['latitude'] ?? null,
                    'longitude' => $checkpointScan?->longitude ?? $tags['longitude'] ?? null,
                    'verified' => $tags['location_verified'] ?? $checkpointScan?->location_verified ?? false,
                    'quality' => $tags['location_quality'] ?? 'unknown',
                ],
                'device_info' => $checkpointScan?->device_info ?? null,
                'notes' => $checkpointScan?->notes ?? $tags['notes'] ?? null,
                'tags' => $tags,
            ]);
        } catch (\Throwable $e) {
            Log::warning('Failed to load QR scan detail: ' . $e->getMessage());
            return $this->errorResponse('Scan not found.', 404);
        }
    }

    /**
     * Get checkpoint information with scan history
     */
    public function getCheckpointInfo($checkpointId): JsonResponse
    {
        try {
            $checkpoint = \App\Models\Guards\Checkpoint::with(['clientSite.client', 'clientSite.zone'])
                ->findOrFail($checkpointId);

            $todayScans = \App\Models\Guards\CheckpointScan::where('checkpoint_id', $checkpointId)
                ->whereDate('scanned_at', Carbon::today())
                ->count();

            $weekScans = \App\Models\Guards\CheckpointScan::where('checkpoint_id', $checkpointId)
                ->whereDate('scanned_at', '>=', Carbon::today()->subDays(7))
                ->count();

            $lastScan = \App\Models\Guards\CheckpointScan::with('supervisor')
                ->where('checkpoint_id', $checkpointId)
                ->orderByDesc('scanned_at')
                ->first();

            return response()->json([
                'success' => true,
                'id' => $checkpoint->id,
                'name' => $checkpoint->name,
                'code' => $checkpoint->code,
                'type' => $checkpoint->type,
                'description' => $checkpoint->description,
                'is_active' => $checkpoint->is_active,
                'requires_photo' => $checkpoint->requires_photo,
                'scan_radius_meters' => $checkpoint->scan_radius_meters,
                'latitude' => $checkpoint->latitude,
                'longitude' => $checkpoint->longitude,
                'site' => [
                    'id' => $checkpoint->clientSite?->id,
                    'name' => $checkpoint->clientSite?->name,
                    'address' => $checkpoint->clientSite?->address,
                    'status' => $checkpoint->clientSite?->status,
                ],
                'client' => $checkpoint->clientSite?->client ? [
                    'id' => $checkpoint->clientSite->client->id,
                    'name' => $checkpoint->clientSite->client->name,
                ] : null,
                'zone' => $checkpoint->clientSite?->zone ? [
                    'id' => $checkpoint->clientSite->zone->id,
                    'name' => $checkpoint->clientSite->zone->name,
                ] : null,
                'stats' => [
                    'today_scans' => $todayScans,
                    'week_scans' => $weekScans,
                    'last_scan_at' => $lastScan?->scanned_at?->toIso8601String(),
                    'last_scan_by' => $lastScan?->supervisor?->name,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::warning('Failed to load checkpoint info: ' . $e->getMessage());
            return $this->errorResponse('Checkpoint not found.', 404);
        }
    }

    /**
     * Get scan history for a specific checkpoint
     */
    public function getCheckpointScanHistory($checkpointId): JsonResponse
    {
        try {
            $scans = \App\Models\Guards\CheckpointScan::with(['supervisor'])
                ->where('checkpoint_id', $checkpointId)
                ->whereDate('scanned_at', '>=', Carbon::today()->subDays(7))
                ->orderByDesc('scanned_at')
                ->limit(50)
                ->get()
                ->map(function ($scan) {
                    return [
                        'id' => $scan->id,
                        'scanned_at' => $scan->scanned_at?->toIso8601String(),
                        'supervisor_name' => $scan->supervisor?->name ?? 'Unknown',
                        'latitude' => $scan->latitude,
                        'longitude' => $scan->longitude,
                        'location_verified' => $scan->location_verified,
                        'device_info' => $scan->device_info,
                    ];
                });

            return response()->json([
                'success' => true,
                'checkpoint_id' => (int) $checkpointId,
                'scans' => $scans,
            ]);
        } catch (\Throwable $e) {
            Log::warning('Failed to load checkpoint scan history: ' . $e->getMessage());
            return $this->errorResponse('Failed to load scan history.', 500);
        }
    }

    /**
     * Get dashboard stats for live polling (JSON response)
     */
    public function getLiveStats(): JsonResponse
    {
        return response()->json(['success' => true, 'stats' => $this->buildDashboardStats()]);
    }

    /**
     * Build dashboard stats array
     */
    private function buildDashboardStats(): array
    {
        try {
            $today = Carbon::today();

            return [
                'coverage' => $this->kpis->overallCoverage($today),
                'active_alerts' => $this->getActiveAlerts(),
                'personnel' => $this->getPersonnelSummary(),
                'qr_summary' => [
                    'total_today' => ScanTag::where('created_at', '>=', Carbon::now()->subHours(24))->count(),
                    'successful' => ScanTag::where('created_at', '>=', Carbon::now()->subHours(24))
                        ->where(function ($q) {
                            $q->whereJsonContains('tags->location_verified', true)
                                ->orWhereHas('checkpointScan', function ($q) {
                                    $q->where('location_verified', true);
                                });
                        })->count(),
                ],
                'updated_at' => now()->toIso8601String(),
            ];
        } catch (\Throwable $e) {
            Log::warning('Failed to build dashboard stats: ' . $e->getMessage());
            return [
                'coverage' => 0,
                'active_alerts' => [],
                'personnel' => [],
                'qr_summary' => ['total_today' => 0, 'successful' => 0],
                'updated_at' => now()->toIso8601String(),
            ];
        }
    }
}
