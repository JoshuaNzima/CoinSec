<?php

namespace App\Services\Client;

use App\Models\ControlRoomSetting;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ClientPortalContactsService
{
    public function getContacts(Collection $siteIds): array
    {
        $contacts = [];

        $hotline = ControlRoomSetting::where('key', 'emergency_hotline')->value('value');
        $hotline = is_string($hotline) ? json_decode($hotline) : $hotline;
        $hotline ??= '+265 999 000 000';

        $contacts[] = [
            'name' => $hotline,
            'role' => '24/7 Emergency Hotline',
            'phone' => $hotline,
            'email' => null,
            'type' => 'hotline',
            'icon' => 'PhoneCall',
        ];

        $zoneIds = DB::table('client_sites')
            ->whereIn('id', $siteIds)
            ->whereNotNull('zone_id')
            ->distinct()
            ->pluck('zone_id');

        $zoneCommander = $zoneIds->isNotEmpty()
            ? User::whereHas('roles', fn ($query) => $query->where('name', 'zone_commander'))
                ->whereIn('zone_id', $zoneIds)
                ->first()
            : null;

        $contacts[] = $zoneCommander
            ? [
                'name' => $zoneCommander->name,
                'role' => 'Zone Commander',
                'phone' => $zoneCommander->phone,
                'email' => $zoneCommander->email,
                'type' => 'personnel',
                'icon' => 'UserCheck',
            ]
            : [
                'name' => 'Not Assigned',
                'role' => 'Zone Commander',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'UserCheck',
            ];

        $operationsManager = User::whereHas('roles', fn ($query) => $query->where('name', 'operations_manager'))
            ->where('status', 'active')
            ->first();

        $contacts[] = $operationsManager
            ? [
                'name' => $operationsManager->name,
                'role' => 'Operations Manager',
                'phone' => $operationsManager->phone,
                'email' => $operationsManager->email,
                'type' => 'personnel',
                'icon' => 'Briefcase',
            ]
            : [
                'name' => 'Not Assigned',
                'role' => 'Operations Manager',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'Briefcase',
            ];

        $commercialDirector = User::whereHas('roles', fn ($query) => $query->where('name', 'commercial_director'))
            ->where('status', 'active')
            ->first();

        $contacts[] = $commercialDirector
            ? [
                'name' => $commercialDirector->name,
                'role' => 'Commercial Director',
                'phone' => $commercialDirector->phone,
                'email' => $commercialDirector->email,
                'type' => 'personnel',
                'icon' => 'TrendingUp',
            ]
            : [
                'name' => 'Not Assigned',
                'role' => 'Commercial Director',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'TrendingUp',
            ];

        return $contacts;
    }
}
