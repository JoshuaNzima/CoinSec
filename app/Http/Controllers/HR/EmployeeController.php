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
use Spatie\Permission\Models\Role;
use App\Support\HRSettings;
use App\Support\Finance\PayrollGroups;
use App\Models\PayProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class EmployeeController extends Controller
{
    public function index(Request $request): \Inertia\Response {
        $defaultPerPage = (int) HRSettings::all()['employee_page_size'];
        if (!in_array($defaultPerPage, [10, 20, 50], true)) {
            $defaultPerPage = 20;
        }
        $requestedPerPage = filter_var($request->input('per_page', $defaultPerPage), FILTER_VALIDATE_INT);
        $perPage = in_array($requestedPerPage, [10, 20, 50], true) ? $requestedPerPage : $defaultPerPage;
        $view = $request->input('view') === 'inactive' ? 'inactive' : 'active';
        $viewStatuses = $view === 'inactive' ? Guard::INACTIVE_STATUSES : Guard::ACTIVE_STATUSES;
        $status = in_array($request->input('status'), $viewStatuses, true)
            ? $request->input('status')
            : null;

        $query = Guard::query()
            ->whereIn('status', $viewStatuses)
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('email', 'like', "%{$search}%")
                       ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($status, function ($q, $status) {
                $q->where('status', $status);
            })
            ->when($request->input('employee_role'), function ($q, $role) {
                if (in_array($role, ['guard','driver'])) {
                    $q->where('employee_role', $role);
                }
            })
            ->orderBy('name');

        $guards = $query->paginate($perPage)->withQueryString();

        $zones = Zone::select(['id','name'])->orderBy('name')->get();

        return Inertia::render('HR/Employees', [
            'guards' => $guards,
            'filters' => [
                ...$request->only(['search', 'employee_role']),
                'per_page' => $perPage,
                'status' => $status,
                'view' => $view,
            ],
            'stats' => [
                'active' => Guard::query()->whereIn('status', Guard::ACTIVE_STATUSES)->count(),
                'inactive' => Guard::query()->whereIn('status', Guard::INACTIVE_STATUSES)->count(),
            ],
            'zones' => $zones,
            'positions' => PayrollGroups::positions(),
        ]);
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
