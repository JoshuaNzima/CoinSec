<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class DenyFinanceRequisitionMutations
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            !$user?->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'])
            || $user->hasAnyRole(['admin', 'super_admin', 'asset_manager', 'assets_manager'])
        ) {
            return $next($request);
        }

        abort(403);
    }
}
