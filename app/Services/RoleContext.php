<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Collection;
use Spatie\Permission\Models\Role;

class RoleContext
{
    public function assignedRoles(User $user): Collection
    {
        return $user->loadMissing('roles')->getRelation('roles');
    }

    public function assignedRoleNames(User $user): Collection
    {
        return $this->assignedRoles($user)->pluck('name');
    }

    public function requiresSelection(User $user): bool
    {
        if (! $this->isRequestUser($user)) {
            return false;
        }

        $roles = $this->assignedRoles($user);

        if ($roles->contains('name', 'super_admin')) {
            return false;
        }

        return $roles->count() > 1 || filled($user->preferred_role);
    }

    public function activeRole(User $user): ?Role
    {
        if (! $this->requiresSelection($user)) {
            return null;
        }

        $request = request();
        if (! $request instanceof Request || ! $request->hasSession() || ! $this->isRequestUser($user)) {
            return null;
        }

        $roleName = $request->session()->get($this->sessionKey($user));

        return is_string($roleName)
            ? $this->assignedRoles($user)->firstWhere('name', $roleName)
            : null;
    }

    public function activatePreferredRole(User $user, Request $request): bool
    {
        $roleName = $user->preferred_role;
        if (! is_string($roleName) || ! $this->isAssignedRole($user, $roleName)) {
            $request->session()->forget($this->sessionKey($user));

            return false;
        }

        $request->session()->put($this->sessionKey($user), $roleName);

        return true;
    }

    public function activateRole(User $user, string $roleName, Request $request): bool
    {
        if (! $this->requiresSelection($user) || ! $this->isAssignedRole($user, $roleName)) {
            return false;
        }

        $previousRole = $this->activeRole($user)?->name;

        DB::transaction(function () use ($user, $roleName, $previousRole): void {
            $user->preferred_role = $roleName;
            $user->save();

            activity('role_context')
                ->causedBy($user)
                ->withProperties([
                    'previous_role' => $previousRole,
                    'active_role' => $roleName,
                ])
                ->log('Active role changed');
        });

        $request->session()->put($this->sessionKey($user), $roleName);

        return true;
    }

    public function isAssignedRole(User $user, string $roleName): bool
    {
        return $this->assignedRoles($user)->contains('name', $roleName);
    }

    private function sessionKey(User $user): string
    {
        return "active_role_context.{$user->getKey()}";
    }

    private function isRequestUser(User $user): bool
    {
        $request = request();

        return $request instanceof Request
            && $request->hasSession()
            && $request->user()?->is($user) === true;
    }
}
