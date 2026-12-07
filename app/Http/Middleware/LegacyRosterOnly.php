<?php

namespace App\Http\Middleware;

use App\Services\Roster\RosterEngine;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Stops the old pattern and relief-bundle screens writing once the Roster Planner builds the
 * roster. Their data is no longer read, so an edit would look saved and do nothing.
 */
class LegacyRosterOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! RosterEngine::isPlanner()) {
            return $next($request);
        }

        $message = 'Guard posts and relief are now managed in the Roster Planner. Make this change there.';

        if ($request->expectsJson()) {
            return response()->json(['message' => $message], 409);
        }

        return redirect()->route('control-room.roster.planner.index')->with('error', $message);
    }
}
