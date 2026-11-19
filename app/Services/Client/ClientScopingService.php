<?php

namespace App\Services\Client;

use App\Models\Guards\Client;
use App\Models\Guards\ClientSite;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Unified service for scoping client-portal queries to the authenticated
 * client user's linked client(s).
 *
 * A client user can be linked to one or more clients via the `client_user`
 * pivot table. This service centralises the resolution of the linked client(s)
 * and their sites so controllers no longer duplicate the raw table lookup.
 *
 * Usage:
 *   $clientIds = app(ClientScopingService::class)->getClientIds($user);
 *   $client    = app(ClientScopingService::class)->getPrimaryClient($user);
 *   $siteIds   = app(ClientScopingService::class)->getClientSiteIds($user);
 *   $query     = app(ClientScopingService::class)->scopeByClientSite(Incident::query(), $user);
 */
class ClientScopingService
{
    /**
     * Get all client IDs linked to the given client user.
     */
    public function getClientIds(?User $user = null): Collection
    {
        $user = $user ?: auth()->user();

        return DB::table('client_user')
            ->where('user_id', $user->id)
            ->pluck('client_id');
    }

    /**
     * Get the primary (first) client linked to the given client user,
     * with commonly needed relations eager loaded.
     */
    public function getPrimaryClient(?User $user = null): ?Client
    {
        $clientIds = $this->getClientIds($user);

        if ($clientIds->isEmpty()) {
            return null;
        }

        return Client::with([
            'sites' => fn ($query) => $query->where('status', 'active'),
            'services',
            'supervisor:id,name',
        ])->find($clientIds->first());
    }

    /**
     * Get the primary client ID linked to the given client user.
     */
    public function getPrimaryClientId(?User $user = null): ?int
    {
        return $this->getClientIds($user)->first();
    }

    /**
     * Get all client site IDs across every client linked to the user.
     */
    public function getClientSiteIds(?User $user = null): Collection
    {
        $clientIds = $this->getClientIds($user);

        if ($clientIds->isEmpty()) {
            return collect();
        }

        return ClientSite::query()
            ->whereIn('client_id', $clientIds)
            ->pluck('id');
    }

    /**
     * Scope a query to records that belong to the user's linked client sites.
     *
     * The default column is `client_site_id` (used by incidents, attendance,
     * shifts, etc.). Pass a different column name when needed.
     */
    public function scopeByClientSite(Builder $query, ?User $user = null, string $column = 'client_site_id'): Builder
    {
        $user = $user ?: auth()->user();
        $siteIds = $this->getClientSiteIds($user);

        return $query->whereIn($column, $siteIds);
    }
}
