<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\RoleContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireActiveRoleContext
{
    public function __construct(private readonly RoleContext $roleContext)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user instanceof User || ! $this->roleContext->requiresSelection($user)) {
            return $next($request);
        }

        if (in_array($request->route()?->getName(), [
            'role-context.choose',
            'role-context.switch',
            'logout',
        ], true)) {
            return $next($request);
        }

        if ($this->roleContext->activeRole($user) || $this->roleContext->activatePreferredRole($user, $request)) {
            return $next($request);
        }

        return redirect()->route('role-context.choose');
    }
}
