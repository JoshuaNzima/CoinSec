<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\HR\Employee;
use Illuminate\Validation\Rule;
use App\Models\Guards\Guard;
use App\Models\Zone;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Http\JsonResponse;
use Spatie\Permission\Models\Role;
use App\Support\HRSettings;
use App\Support\Finance\PayrollGroups;
use App\Models\PayProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\Eloquent\Builder;

class EmployeeController extends Controller
{
    public function guardDetails(Guard $guard): JsonResponse
    {
        $guard->load([
            'supervisor',
            'zone',
            'grade',
            'currentAssignmentRelation.site.client',
            'assignments' => fn ($query) => $query->where('is_active', true)->with('site.client')->limit(5),
        ]);

        $assignment = $guard->currentAssignmentRelation;

        return response()->json([
            ...$guard->toArray(),
            'current_assignment' => $assignment ? [
                'site' => $assignment->site ? [
                    'id' => $assignment->site->id,
                    'name' => $assignment->site->name,
                    'client' => $assignment->site->client ? [
                        'id' => $assignment->site->client->id,
                        'name' => $assignment->site->client->name,
                    ] : null,
                ] : null,
                'start_date' => $assignment->start_date,
                'end_date' => $assignment->end_date,
                'assignment_type' => $assignment->assignment_type,
            ] : null,
            'fingerprint_registered' => (bool) $guard->fingerprint_registered,
            'uniform_issued' => (bool) $guard->uniform_issued,
            'equipment_issued' => $guard->equipment_issued ?? [],
        ]);
    }

    public function index(Request $request): \Inertia\Response {
        $defaultPerPage = (int) HRSettings::all()['employee_page_size'];
        if (!in_array($defaultPerPage, [10, 20, 50], true)) {
            $defaultPerPage = 20;
        }
        $requestedPerPage = filter_var($request->input('per_page', $defaultPerPage), FILTER_VALIDATE_INT);
        $perPage = in_array($requestedPerPage, [10, 20, 50], true) ? $requestedPerPage : $defaultPerPage;
        $category = $request->input('category');
        if (! in_array($category, [
            'guards',
            'supervisors',
            'zone_commanders',
            'drivers',
            'control_room_operators',
            'officers_managers',
        ], true)) {
            $category = $request->input('employee_role') === 'driver' ? 'drivers' : 'guards';
        }
        $view = $request->input('view') === 'inactive' ? 'inactive' : 'active';
        $status = $request->input('status');
        $statusOptions = $view === 'inactive'
            ? [...Guard::INACTIVE_STATUSES, 'inactive']
            : [...Guard::ACTIVE_STATUSES, 'active'];
        $statusOptions = array_values(array_unique($statusOptions));
        $status = in_array($status, $statusOptions, true) ? $status : null;

        $search = $request->input('search');
        $roleUsers = $this->roleUsersQuery($category);
        $guardQuery = $this->guardDirectoryQuery($category, $search, $roleUsers);
        $userQuery = $this->userDirectoryQuery($category, $search, $guardQuery);

        $rows = $guardQuery->unionAll($userQuery);
        $baseQuery = DB::query()->fromSub($rows, 'employees');
        $stats = [
            'active' => (clone $baseQuery)->whereIn('status', Guard::ACTIVE_STATUSES)->count(),
            'inactive' => (clone $baseQuery)->whereIn('status', [...Guard::INACTIVE_STATUSES, 'inactive'])->count(),
        ];

        $viewStatuses = $view === 'inactive'
            ? [...Guard::INACTIVE_STATUSES, 'inactive']
            : [...Guard::ACTIVE_STATUSES, 'active'];
        $employees = (clone $baseQuery)
            ->whereIn('status', array_values(array_unique($viewStatuses)))
            ->when($status, fn ($query, $status) => $query->where('status', $status))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $userIds = $employees->getCollection()
            ->where('record_type', 'user')
            ->pluck('id');
        $rolesByUser = User::query()
            ->with('roles:id,name')
            ->whereIn('id', $userIds)
            ->get(['id'])
            ->mapWithKeys(fn (User $user) => [$user->id => $user->roles->pluck('name')->all()]);
        $employees->getCollection()->transform(function ($employee) use ($rolesByUser) {
            $employee->roles = $rolesByUser->get($employee->id, []);

            return $employee;
        });

        $zones = Zone::select(['id','name'])->orderBy('name')->get();

        return Inertia::render('HR/Employees', [
            'guards' => $employees,
            'filters' => [
                ...$request->only(['search']),
                'per_page' => $perPage,
                'status' => $status,
                'view' => $view,
                'category' => $category,
            ],
            'stats' => $stats,
            'statusOptions' => $statusOptions,
            'zones' => $zones,
            'positions' => PayrollGroups::positions(),
        ]);
    }

    private function roleUsersQuery(string $category): Builder
    {
        $roles = match ($category) {
            'supervisors' => ['supervisor', 'sergeant'],
            'zone_commanders' => ['zone_commander'],
            'control_room_operators' => ['control_room_operator'],
            default => [],
        };

        $query = User::query()
            ->whereDoesntHave('roles', fn ($rolesQuery) => $rolesQuery->whereIn('name', ['admin', 'super_admin', 'client']))
            ->whereHas('roles', fn ($rolesQuery) => $rolesQuery->whereNotIn('name', ['admin', 'super_admin', 'client']));

        if ($category === 'officers_managers') {
            return $query->hrOfficersAndManagers();
        }

        if ($roles === []) {
            return $query->whereRaw('1 = 0');
        }

        if ($category === 'supervisors') {
            $query->whereDoesntHave('roles', fn ($rolesQuery) => $rolesQuery->where('name', 'zone_commander'));
        } elseif ($category === 'control_room_operators') {
            $query->whereDoesntHave('roles', fn ($rolesQuery) => $rolesQuery->whereIn('name', [
                'supervisor',
                'sergeant',
                'zone_commander',
            ]));
        }

        return $query->whereHas('roles', fn ($rolesQuery) => $rolesQuery->whereIn('name', $roles));
    }

    private function guardDirectoryQuery(string $category, ?string $search, Builder $roleUsers): Builder
    {
        $positions = PayrollGroups::positions();
        $positionRoles = collect($positions)
            ->filter(fn (array $position) => $position['access_role'] !== null)
            ->keys()
            ->all();
        $supervisoryPositions = collect($positions)
            ->filter(fn (array $position) => in_array($position['access_role'], ['supervisor', 'sergeant'], true))
            ->keys()
            ->all();
        $zoneCommanderPositions = collect($positions)
            ->filter(fn (array $position) => $position['access_role'] === 'zone_commander')
            ->keys()
            ->all();

        $query = Guard::query()
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            });

        $query->when($category === 'guards', fn (Builder $query) => $query
            ->where(function ($query) {
                $query->where('employee_role', 'guard')->orWhereNull('employee_role');
            })
            ->where(function ($query) {
                $query->whereNull('position')->orWhereNotIn('position', ['supervisor', 'sergeant', 'zone_commander']);
            })
            ->where(function ($query) use ($positionRoles) {
                $query->whereNull('position_paygroup')->orWhereNotIn('position_paygroup', $positionRoles);
            }));
        $query->when($category === 'drivers', fn (Builder $query) => $query
            ->where('employee_role', 'driver')
            ->where(function ($query) {
                $query->whereNull('position')->orWhereNotIn('position', ['supervisor', 'sergeant', 'zone_commander']);
            })
            ->where(function ($query) use ($positionRoles) {
                $query->whereNull('position_paygroup')->orWhereNotIn('position_paygroup', $positionRoles);
            }));
        $query->when($category === 'supervisors', fn (Builder $query) => $query->where(function ($query) use ($supervisoryPositions, $zoneCommanderPositions, $roleUsers) {
            $query->where(function ($query) use ($zoneCommanderPositions) {
                $query->whereIn('position', ['supervisor', 'sergeant'])
                    ->where(function ($query) use ($zoneCommanderPositions) {
                        $query->whereNull('position_paygroup')
                            ->orWhereNotIn('position_paygroup', $zoneCommanderPositions);
                    });
            })->orWhereIn('position_paygroup', $supervisoryPositions);
            $employeeIds = (clone $roleUsers)->whereNotNull('employee_id')->select('employee_id');
            $query->orWhereIn('employee_id', $employeeIds);
        }));
        $query->when($category === 'zone_commanders', fn (Builder $query) => $query->where(function ($query) use ($zoneCommanderPositions, $roleUsers) {
            $query->where('position', 'zone_commander')
                ->orWhereIn('position_paygroup', $zoneCommanderPositions);
            $employeeIds = (clone $roleUsers)->whereNotNull('employee_id')->select('employee_id');
            $query->orWhereIn('employee_id', $employeeIds);
        }));
        $query->when($category === 'control_room_operators', function (Builder $query) use ($roleUsers) {
            $employeeIds = (clone $roleUsers)->whereNotNull('employee_id')->select('employee_id');
            $query->whereIn('employee_id', $employeeIds);
        });

        return $query->selectRaw(
            "'guard' as record_type, id, name, employee_id, email, phone, status, employee_role, position, position_paygroup"
        );
    }

    private function userDirectoryQuery(string $category, ?string $search, Builder $guardQuery): Builder
    {
        $query = $this->roleUsersQuery($category)
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            });

        if ($category !== 'officers_managers') {
            $query->where(function ($query) use ($guardQuery) {
                $employeeIds = (clone $guardQuery)->whereNotNull('employee_id')->select('employee_id');
                $query->whereNull('employee_id')->orWhereNotIn('employee_id', $employeeIds);
            });
        }

        return $query->selectRaw(
            "'user' as record_type, id, name, employee_id, email, phone, status, NULL as employee_role, NULL as position, NULL as position_paygroup"
        );
    }

    public function promote(Request $request, Guard $guard): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'position_paygroup' => ['required', 'string', Rule::in(PayrollGroups::positionKeys())],
            'zone_id' => ['nullable', 'integer', 'exists:zones,id'],
            'email' => ['nullable', 'email', 'max:255'],
        ]);
        $position = PayrollGroups::positions()[$validated['position_paygroup']] ?? null;
        if (! $position) {
            throw ValidationException::withMessages([
                'position_paygroup' => 'This position is no longer available. Refresh and try again.',
            ]);
        }
        $accessRole = $position['access_role'];
        if ($accessRole === 'zone_commander' && empty($validated['zone_id'])) {
            throw ValidationException::withMessages([
                'zone_id' => 'A zone is required for the Zone Commander access role.',
            ]);
        }

        $previousPosition = $guard->position_paygroup;
        $isNew = false;
        $generatedEmail = false;
        DB::transaction(function () use ($guard, $validated, $accessRole, &$isNew, &$generatedEmail): void {
            $user = null;
            if ($accessRole !== null) {
                $email = $validated['email'] ?? $guard->email;
                if (! $email) {
                    $email = $this->generatedGuardEmail($guard);
                    $generatedEmail = true;
                }

                $user = User::query()
                    ->where('employee_id', $guard->employee_id)
                    ->first();
                $emailUser = User::query()->where('email', $email)->first();
                if ($emailUser && (! $user || $emailUser->isNot($user))) {
                    if (! $user && $email === $guard->email && blank($emailUser->employee_id)) {
                        $user = $emailUser;
                    } else {
                        throw ValidationException::withMessages([
                            'email' => 'This email is already associated with another user account.',
                        ]);
                    }
                }
                if (! $user) {
                    $user = new User();
                    $user->name = $guard->name;
                    $user->email = $email;
                    $user->phone = $guard->phone;
                    $user->employee_id = $guard->employee_id;
                    $user->password = Str::random(12);
                    $user->status = 'active';
                    $isNew = true;
                } elseif ($user->email !== $email) {
                    $user->email = $email;
                }
                if ($user->employee_id && $user->employee_id !== $guard->employee_id) {
                    throw ValidationException::withMessages([
                        'email' => 'This email is already associated with another user account.',
                    ]);
                }
                $user->employee_id = $guard->employee_id;
                $guard->email = $email;
            }

            $legacyPromotionRoles = array_keys(PayrollGroups::PROMOTION_ROLES);
            if ($user) {
                $user->load('roles');
                $user->zone_id = $accessRole === 'zone_commander' ? $validated['zone_id'] : null;
                $user->save();

                if ($accessRole !== null) {
                    $user->roles
                        ->whereIn('name', $legacyPromotionRoles)
                        ->each(fn (Role $role) => $user->removeRole($role));
                    Role::findOrCreate($accessRole, 'web');
                    $user->assignRole($accessRole);
                }
            }

            $guard->position_paygroup = $validated['position_paygroup'];
            $guard->position = match ($accessRole) {
                'zone_commander' => 'supervisor',
                null => 'guard',
                default => $accessRole,
            };
            $guard->save();

            PayProfile::query()->updateOrCreate(
                ['payee_type' => 'guard', 'payee_id' => $guard->id],
                ['payroll_group' => $validated['position_paygroup']],
            );
        });

        $movement = PayrollGroups::movementBetween($previousPosition, $validated['position_paygroup']);
        $movementMessage = match ($movement) {
            'promotion' => 'promoted to',
            'demotion' => 'moved down to',
            'lateral' => 'moved laterally or across a parallel hierarchy to',
            'unchanged' => 'remains in',
            default => 'assigned to',
        };

        return back()->with(
            'success',
            $guard->name.' '.$movementMessage.' '.$position['label']
                .($isNew ? ' and a login was created.' : '.')
                .($generatedEmail ? ' Generated email: '.$guard->email.'.' : ''),
        );
    }

    private function generatedGuardEmail(Guard $guard): string
    {
        $base = 'guard.'.$guard->id.'@coinsecurity.local';
        if (! User::query()->where('email', $base)->exists()) {
            return $base;
        }

        $suffix = 2;
        do {
            $email = 'guard.'.$guard->id.'.'.$suffix.'@coinsecurity.local';
            $suffix++;
        } while (User::query()->where('email', $email)->exists());

        return $email;
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:employees,email'],
            'phone' => ['nullable', 'string', 'max:50'],
            'position' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'status' => ['required', Rule::in(['active','inactive','terminated'])],
            'hired_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        Employee::create($validated);

        return back()->with('success', 'Employee created successfully.');
    }

    public function update(Request $request, Employee $employee): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('employees', 'email')->ignore($employee->id)],
            'phone' => ['nullable', 'string', 'max:50'],
            'position' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'status' => ['required', Rule::in(['active','inactive','terminated'])],
            'hired_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $employee->update($validated);

        return back()->with('success', 'Employee updated successfully.');
    }

    public function destroy(Employee $employee): \Illuminate\Http\RedirectResponse {
        $employee->delete();
        return back()->with('success', 'Employee removed successfully.');
    }
}
