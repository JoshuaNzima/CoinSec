<?php

namespace App\Http\Middleware;

use App\Models\Requisition;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class DenyFinanceRequisitionMutations
{
    private const FINANCE_OWN_WRITE_ROUTES = [
        'requisitions.update',
        'requisitions.destroy',
        'requisitions.resubmit',
        'requisitions.items.store',
        'requisitions.items.update',
        'requisitions.items.destroy',
        'requisitions.attachments.store',
        'requisitions.attachments.destroy',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            !$user?->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'])
            || $user->hasAnyRole(['admin', 'super_admin', 'asset_manager', 'assets_manager'])
        ) {
            return $next($request);
        }

        $routeName = $request->route()?->getName();
        if ($routeName === 'requisitions.store') {
            return $next($request);
        }

        abort_unless(in_array($routeName, self::FINANCE_OWN_WRITE_ROUTES, true), 403);

        $requisition = $request->route('requisition');
        if (!$requisition instanceof Requisition) {
            $requisition = Requisition::findOrFail($requisition);
        }
        abort_unless((int) $requisition->requested_by === (int) $user->id, 403);

        return $next($request);
    }
}
