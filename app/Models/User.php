<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;
use Spatie\Permission\Traits\HasPermissions;
use Illuminate\Support\Collection;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use App\Notifications\ResetPasswordNotification as CustomResetPasswordNotification;
use App\Models\Communication\AgentStatus;
use Illuminate\Database\Eloquent\Builder;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;
    use LogsActivity;
    use HasRoles, HasPermissions {
        HasRoles::hasRole insteadof HasPermissions;
        HasRoles::hasPermissionTo insteadof HasPermissions;
        HasRoles::hasRole as private hasAssignedRole;
        HasRoles::hasAllRoles as private hasAssignedAllRoles;
        HasRoles::hasExactRoles as private hasAssignedExactRoles;
        HasRoles::getRoleNames as private getAssignedRoleNames;
        HasRoles::getDirectPermissions as private getAssignedDirectPermissions;
        HasPermissions::hasPermissionTo as private hasUnscopedPermissionTo;
        HasPermissions::hasDirectPermission as private hasUnscopedDirectPermission;
        HasPermissions::getPermissionsViaRoles as private getUnscopedPermissionsViaRoles;
        HasPermissions::getAllPermissions as private getUnscopedAllPermissions;
    }

    public function getDescriptionForEvent(string $eventName): string
    {
        return 'user.' . $eventName;
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('user')
            ->logOnly(['name', 'email', 'status', 'zone_id'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'employee_id',
        'department',
        'status',
        'zone_id',
        'avatar_path',
        'terms_accepted_at',
        'terms_version',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'terms_accepted_at' => 'datetime',
        'password' => 'hashed',
    ];

    public function hasRole($roles, ?string $guard = null): bool
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->hasAssignedRole($roles, $guard);
        }

        $activeRole = $roleContext->activeRole($this);

        return $activeRole !== null && $this->roleRequestIncludes($roles, $activeRole, $guard);
    }

    public function hasAllRoles($roles, ?string $guard = null): bool
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->hasAssignedAllRoles($roles, $guard);
        }

        $requestedRoles = $this->normalizeRoleRequest($roles);

        foreach ($requestedRoles as $role) {
            if (! $this->hasRole($role, $guard)) {
                return false;
            }
        }

        return true;
    }

    public function hasExactRoles($roles, ?string $guard = null): bool
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->hasAssignedExactRoles($roles, $guard);
        }

        $requestedRoles = $this->normalizeRoleRequest($roles);

        return count($requestedRoles) === 1 && $this->hasRole($requestedRoles[0], $guard);
    }

    public function getRoleNames(): Collection
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->getAssignedRoleNames();
        }

        $activeRole = $roleContext->activeRole($this);

        return $activeRole ? collect([$activeRole->name]) : collect();
    }

    public function hasPermissionTo($permission, $guardName = null): bool
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->hasUnscopedPermissionTo($permission, $guardName);
        }

        return $roleContext->activeRole($this)?->hasPermissionTo($permission, $guardName) ?? false;
    }

    public function hasDirectPermission($permission): bool
    {
        if (app(\App\Services\RoleContext::class)->requiresSelection($this)) {
            return false;
        }

        return $this->hasUnscopedDirectPermission($permission);
    }

    public function getDirectPermissions(): Collection
    {
        if (app(\App\Services\RoleContext::class)->requiresSelection($this)) {
            return collect();
        }

        return $this->getAssignedDirectPermissions();
    }

    public function getPermissionsViaRoles(): Collection
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->getUnscopedPermissionsViaRoles();
        }

        return $roleContext->activeRole($this)?->permissions->sort()->values() ?? collect();
    }

    public function getAllPermissions(): Collection
    {
        $roleContext = app(\App\Services\RoleContext::class);
        if (! $roleContext->requiresSelection($this)) {
            return $this->getUnscopedAllPermissions();
        }

        return $roleContext->activeRole($this)?->permissions->sort()->values() ?? collect();
    }

    private function roleRequestIncludes(mixed $requested, Role $activeRole, ?string $guard): bool
    {
        if ($requested instanceof \BackedEnum) {
            $requested = $requested->value;
        }

        if (is_string($requested) && str_contains($requested, '|')) {
            $requested = explode('|', $requested);
        }

        if (is_array($requested) || $requested instanceof Collection) {
            foreach ($requested as $role) {
                if ($this->roleRequestIncludes($role, $activeRole, $guard)) {
                    return true;
                }
            }

            return false;
        }

        if ($requested instanceof Role) {
            return $requested->getKey() === $activeRole->getKey();
        }

        if (is_int($requested) || (is_string($requested) && PermissionRegistrar::isUid($requested))) {
            return $requested == $activeRole->getKey()
                && (! $guard || $activeRole->guard_name === $guard);
        }

        if (is_string($requested)) {
            return $requested === $activeRole->name
                && (! $guard || $activeRole->guard_name === $guard);
        }

        throw new \TypeError('Unsupported type for $roles parameter to hasRole().');
    }

    private function normalizeRoleRequest(mixed $roles): array
    {
        if ($roles instanceof \BackedEnum) {
            return [$roles->value];
        }

        if (is_string($roles) && str_contains($roles, '|')) {
            return array_values(array_filter(array_map('trim', explode('|', $roles))));
        }

        if ($roles instanceof Role) {
            return [$roles];
        }

        if (is_array($roles) || $roles instanceof Collection) {
            return collect($roles)->all();
        }

        if (is_string($roles) || is_int($roles)) {
            return [$roles];
        }

        throw new \TypeError('Unsupported type for $roles parameter to hasAllRoles().');
    }

    public function scopeHrOfficersAndManagers(Builder $query): Builder
    {
        $excludedRoles = [
            'admin',
            'super_admin',
            'client',
            'supervisor',
            'sergeant',
            'zone_commander',
            'control_room_operator',
        ];

        return $query
            ->whereDoesntHave('roles', fn (Builder $roles) => $roles->whereIn('name', $excludedRoles))
            ->whereHas('roles', fn (Builder $roles) => $roles->whereNotIn('name', $excludedRoles));
    }

    /**
     * Get the user's flags.
     */
    public function flags()
    {
        return $this->morphMany(Flag::class, 'flaggable');
    }

    /**
     * Get the user's assigned zone.
     */
    public function zone()
    {
        return $this->belongsTo(Zone::class);
    }

    /**
     * Get guards managed by this user.
     * Delegates to GuardScopingService for unified role-based logic.
     */
    public function managedGuards()
    {
        return app(\App\Services\GuardScopingService::class)->getManagedGuardQuery($this);
    }

    // AgentStatus / presence functionality temporarily disabled

    public function agentStatus()
    {
        return $this->hasOne(AgentStatus::class);
    }


    /**
     * Get all conversations this user is part of.
     */
    public function conversations()
    {
        return $this->belongsToMany(Conversation::class, 'conversation_participants')
            ->withTimestamps();
    }

    /**
     * Get all messages sent by this user.
     */
    public function messages()
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    /**
     * Get all push subscriptions for this user.
     */
    public function pushSubscriptions()
    {
        return $this->hasMany(PushSubscription::class);
    }

    /**
     * Check if user is a super admin.
     */
    public function isSuperAdmin(): bool
    {
        return $this->hasRole('super_admin');
    }

    /**
     * Check if user is an admin.
     */
    public function isAdmin(): bool
    {
        return $this->hasRole('admin');
    }

    /**
     * Check if user is a supervisor.
     */
    public function isSupervisor(): bool
    {
        return $this->hasRole('supervisor');
    }

    /**
     * Check if user is a sergeant (roaming guard supervisor).
     */
    public function isSergeant(): bool
    {
        return $this->hasRole('sergeant');
    }

    /**
     * Check if user is a supervisor or sergeant (both manage guards).
     */
    public function isGuardManager(): bool
    {
        return $this->hasRole('supervisor') || $this->hasRole('sergeant');
    }

    /**
     * Get the clients this user is linked to (for client role users).
     */
    public function clients()
    {
        return $this->belongsToMany(\App\Models\Guards\Client::class, 'client_user')
            ->withPivot('role')
            ->withTimestamps();
    }

    /**
     * Get the primary client linked to this user.
     */
    public function getClientAttribute(): ?\App\Models\Guards\Client
    {
        if ($this->relationLoaded('clients')) {
            return $this->clients->first();
        }

        return $this->clients()->first();
    }

    /**
     * Get the primary client ID linked to this user.
     */
    public function getClientIdAttribute(): ?int
    {
        return $this->client?->id;
    }

    /**
     * Check if user is a client.
     */
    public function isClient(): bool
    {
        return $this->hasRole('client');
    }

    /**
     * Check if user is an assistant.
     */
    public function isAssistant(): bool
    {
        return $this->hasRole('assistant');
    }

    /**
     * Get assistant assignments where this user is the assistant.
     */
    public function assistantAssignments()
    {
        return $this->hasMany(\App\Models\FrontOffice\AssistantAssignment::class, 'assistant_id');
    }

    /**
     * Get assistant assignments where this user is assigned to an assistant.
     */
    public function assignedAssistants()
    {
        return $this->hasMany(\App\Models\FrontOffice\AssistantAssignment::class, 'assigned_to_id');
    }

    /**
     * Get the primary assistant for this user.
     */
    public function primaryAssistant()
    {
        return $this->assignedAssistants()
            ->where('is_primary', true)
            ->where('status', 'active')
            ->first();
    }

    /**
     * Get all active assistants for this user.
     */
    public function activeAssistants()
    {
        return $this->assignedAssistants()
            ->where('status', 'active')
            ->with('assistant');
    }

    /**
     * Send the password reset notification.
     */
    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new CustomResetPasswordNotification($token));
    }

    /**
     * Get the user's avatar URL.
     */
    public function getAvatarUrlAttribute(): ?string
    {
        if ($this->avatar_path) {
            return asset('storage/' . $this->avatar_path);
        }
        return null;
    }

    /**
     * Get user initials for avatar display.
     */
    public function getInitialsAttribute(): string
    {
        $parts = explode(' ', $this->name);
        if (count($parts) >= 2) {
            return strtoupper(substr($parts[0], 0, 1) . substr($parts[1], 0, 1));
        }
        return strtoupper(substr($this->name, 0, 2));
    }
}
