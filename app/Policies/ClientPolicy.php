<?php

namespace App\Policies;

use App\Models\Client;
use App\Models\User;

class ClientPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole([
            'admin',
            'super_admin',
            'finance_officer',
            'business_dev',
            'business_development',
            'bdo',
        ]) || $user->hasPermissionTo('clients.view');
    }

    public function view(User $user, Client $client): bool
    {
        return $this->viewAny($user);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'super_admin', 'business_dev', 'business_development', 'bdo'])
            || $user->hasPermissionTo('clients.create');
    }

    public function update(User $user, Client $client): bool
    {
        return $user->hasAnyRole(['admin', 'super_admin', 'business_dev', 'business_development', 'bdo'])
            || $user->hasPermissionTo('clients.edit');
    }

    public function delete(User $user, Client $client): bool
    {
        return $user->hasAnyRole(['admin', 'super_admin']) || $user->hasPermissionTo('clients.delete');
    }

    public function manageSites(User $user, Client|string|null $client = null): bool
    {
        return $user->hasAnyRole(['admin', 'super_admin', 'business_dev', 'business_development', 'bdo'])
            || $user->hasPermissionTo('clients.sites.manage');
    }
}
