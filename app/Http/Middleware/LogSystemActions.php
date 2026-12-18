<?php

namespace App\Http\Middleware;

use App\Models\AuditLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogSystemActions
{
    public function handle(Request $request, Closure $next): Response
    {
        $route = $request->route();
        $actorId = $request->user()?->id;
        $response = $next($request);
        $actorId ??= $request->user()?->id;

        if ($route && ($actorId || ! in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true))) {
            $routeName = $route->getName();
            $routeUri = $route->uri();

            AuditLog::log(
                $actorId,
                strtoupper($request->method()),
                'http_request',
                null,
                $routeName ?: $routeUri,
                null,
                [
                    'method' => strtoupper($request->method()),
                    'route' => $routeName,
                    'path' => $routeUri,
                    'status' => $response->getStatusCode(),
                ],
            );
        }

        return $response;
    }
}
