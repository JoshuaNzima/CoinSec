<?php

namespace App\Policies;

use App\Models\Guards\Guard;
use App\Models\User;

class GuardPolicy
{
    /**
     * Determine whether the user can view any guards.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole([
            'admin',
            'super_admin',
            'finance_officer',
            'supervisor',
            'sergeant',
            'zone_commander',
        ])
            || $user->hasAnyPermission(['guards.view', 'attendance.view']);
    }

    public function assign(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'super_admin', 'zone_commander'])
            || $user->hasPermissionTo('guards.assign');
    }

    /**
     * Determine whether the user can view the guard.
     */
    public function view(User $user, Guard $guard): bool
    {
        // super_admin and admin can view any guard
        if ($user->hasAnyRole(['super_admin', 'admin'])) return true;
        // zone commanders and supervisors can view guards in their zone/supervision
        if ($user->hasRole('zone_commander')) return true;
        if ($user->hasRole('supervisor') && $guard->supervisor_id === $user->id) return true;
        if ($user->hasRole('finance_officer')) return true;

        // fall back to allow if user has a broad permission
        return $user->hasPermissionTo('guards.view');
    }

    /**
     * Determine whether the user can create guards.
     */
    public function create(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'admin', 'supervisor', 'zone_commander', 'finance_officer'])
            || $user->hasPermissionTo('guards.create');
    }

    /**
     * Determine whether the user can update the guard.
     */
    public function update(User $user, Guard $guard): bool
    {
        if ($user->hasAnyRole(['admin', 'super_admin', 'zone_commander'])) return true;
        if ($user->hasRole('supervisor') && $guard->supervisor_id === $user->id) return true;

        return false;
    }

    /**
     * Determine whether the user can tick a guard's compliance checklist
     * (fingerprint, uniform, issued equipment).
     *
     * This is deliberately its own ability rather than `update`. The Control
     * Room route lets operations_officer and control_room_operator through, but
     * `update` only admits admin, super_admin, zone_commander and the guard's own
     * supervisor, so those roles passed the route and were then refused here with
     * a 403 the checklist swallowed - the box simply never saved. Ticking a
     * compliance box is not the same power as editing a guard's record.
     */
    public function updateCompliance(User $user, Guard $guard): bool
    {
        if ($user->hasAnyRole([
            'admin',
            'super_admin',
            'zone_commander',
            'operations_officer',
            'control_room_operator',
            'hr',
            'hr_manager',
        ])) {
            return true;
        }

        return $this->update($user, $guard);
    }

    /**
     * Determine whether the user can delete the guard.
     */
    public function delete(User $user, Guard $guard): bool
    {
        return $user->hasAnyRole(['super_admin', 'admin', 'zone_commander']);
    }
}
