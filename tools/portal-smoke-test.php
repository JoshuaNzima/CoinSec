<?php

/**
 * Client portal HTTP smoke test.
 *
 * Boots the application kernel and issues a GET request for each known
 * client-portal route, acting as a given user, then reports the HTTP status of
 * each response. Intended as a manual regression aid when working on the
 * client portal or its middleware; it is not part of the PHPUnit suite and
 * makes no assertions.
 *
 * Usage:
 *   php tools/portal-smoke-test.php [userId]
 *
 * If no user id is given, the first user holding the `client` role is used.
 */

require dirname(__DIR__) . '/vendor/autoload.php';

$app = require dirname(__DIR__) . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Http\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Auth;

$userId = isset($argv[1]) ? (int) $argv[1] : null;

$user = $userId ? User::find($userId) : null;

if (! $user) {
    // No id given (or it did not resolve): fall back to the first client user,
    // so the script works on any seeded database.
    $user = User::whereHas('roles', fn ($query) => $query->where('name', 'client'))->first();
}

if (! $user) {
    fwrite(STDERR, "No client user found" . ($userId ? " with id {$userId}" : '') . ".\n");
    exit(1);
}

// Bind a request into the container so the session guard can be resolved,
// then authenticate as the target user.
$firstRequest = Illuminate\Http\Request::create('/client/dashboard', 'GET');
$app->instance('request', $firstRequest);
Auth::login($user);

$paths = [
    '/client/dashboard',
    '/client/sites',
    '/client/reports',
    '/client/guards',
    '/client/invoices',
    '/client/profile',
    '/client/settings',
    '/client/support',
];

$failures = 0;

foreach ($paths as $path) {
    try {
        $request = Illuminate\Http\Request::create($path, 'GET');
        $response = $app->handle($request);
        $status = $response->getStatusCode();

        if ($status >= 400) {
            $failures++;
            echo str_pad($path, 24) . ' => ' . $status . '  << PROBLEM' . "\n";
            $snippet = substr(strip_tags($response->getContent()), 0, 200);
            echo '    snippet: ' . preg_replace('/\s+/', ' ', $snippet) . "\n";
        } else {
            echo str_pad($path, 24) . ' => ' . $status . "\n";
        }
    } catch (Throwable $e) {
        $failures++;
        echo str_pad($path, 24) . ' => EXCEPTION ' . get_class($e) . ': ' . $e->getMessage() . "\n";
    }
}

echo "\n" . ($failures === 0 ? 'All client portal routes responded OK.' : "{$failures} route(s) failed.") . "\n";

exit($failures === 0 ? 0 : 1);
