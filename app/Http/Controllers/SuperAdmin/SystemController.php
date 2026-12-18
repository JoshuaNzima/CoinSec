<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\InvoiceAuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class SystemController extends Controller
{
    // Render Logs page with initial tail
    public function logsIndex(Request $request)
    {
        $limit = (int) $request->get('limit', 200);
        $limit = max(20, min($limit, 2000));
        $lines = $this->tailLog($limit);

        return Inertia::render('SuperAdmin/Logs', [
            'logLines' => $lines,
        ]);
    }

    // JSON: return latest N log lines
    public function logsData(Request $request)
    {
        $limit = (int) $request->get('limit', 200);
        $limit = max(20, min($limit, 2000));
        return response()->json([
            'success' => true,
            'lines' => $this->tailLog($limit),
        ]);
    }

    // Download current laravel.log safely
    public function logsDownload()
    {
        $logFile = storage_path('logs/laravel.log');
        if (! File::exists($logFile)) {
            return back()->with('error', 'No log file found.');
        }
        return Response::download($logFile, 'laravel.log', [
            'Content-Type' => 'text/plain',
        ]);
    }

    // Render Audit page with sample/basic entries
    public function auditIndex(Request $request)
    {
        return Inertia::render('SuperAdmin/Audit', [
            'entries' => $this->getAuditEntries(),
        ]);
    }

    // JSON: Audit entries
    public function auditData(Request $request)
    {
        return response()->json([
            'success' => true,
            'entries' => $this->getAuditEntries(),
        ]);
    }

    // Render Maintenance with props
    public function maintenanceIndex(Request $request)
    {
        return Inertia::render('SuperAdmin/Maintenance', [
            'isMaintenance' => file_exists(storage_path('framework/down')),
            'maintenanceSecret' => config('app.maintenance_secret'),
        ]);
    }

    // POST: attempt to run backup if package exists, else inform
    public function backupRun(Request $request)
    {
        // If Spatie backup is installed, run it
        if (class_exists('Spatie\\Backup\\BackupServiceProvider')) {
            $default = (string) config('database.default');
            $driver = (string) (config("database.connections.$default.driver") ?? '');
            try {
                Artisan::call('backup:run');
                return back()->with('success', 'Backup started. Check logs for progress.');
            } catch (\Throwable $e) {
                $msg = (string) $e->getMessage();
                $shouldFilesOnly = $driver === 'sqlite' || str_contains(strtolower($msg), 'sqlite3');
                if ($shouldFilesOnly) {
                    try {
                        Artisan::call('backup:run', ['--only-files' => true, '--disable-notifications' => true]);
                        return back()->with('success', 'Files-only backup started (database dump unavailable).');
                    } catch (\Throwable $ee) {
                        return back()->with('error', 'Backup failed (files-only fallback also failed): ' . $ee->getMessage());
                    }
                }
                return back()->with('error', 'Backup failed: ' . $msg);
            }
        }
        return back()->with('error', 'Backup package not installed. Consider installing spatie/laravel-backup.');
    }

    // JSON: list backup files (supports Spatie default locations)
    public function backupsList()
    {
        $candidates = [
            storage_path('app/backups'),
            storage_path('app/backup'),
            storage_path('app/laravel'),
            storage_path('app/Laravel'),
            storage_path('app/laravel-backups'),
            storage_path('app/Laravel-backups'),
        ];

        // If Spatie backup config exists, also try name-based directories
        try {
            $name = config('backup.backup.name');
            if ($name) {
                $candidates[] = storage_path('app/' . $name);
                $candidates[] = storage_path('app/' . strtolower($name));
                $candidates[] = storage_path('app/' . $name . '-backups');
                $candidates[] = storage_path('app/' . strtolower($name) . '-backups');
            }
        } catch (\Throwable $e) {
            // ignore
        }

        $seen = [];
        $files = collect($candidates)
            ->filter(fn($dir) => File::isDirectory($dir))
            ->flatMap(function ($dir) use (&$seen) {
                return collect(File::files($dir))
                    ->filter(function ($f) use (&$seen) {
                        $path = $f->getPathname();
                        if (isset($seen[$path])) return false;
                        $seen[$path] = true;
                        return true;
                    });
            })
            ->sortByDesc(fn($f) => $f->getCTime())
            ->take(50)
            ->map(fn($f) => [
                'name' => $f->getFilename(),
                'size' => $f->getSize(),
                'modified_at' => date('c', $f->getMTime()),
            ])->values()->all();

        return response()->json(['success' => true, 'files' => $files]);
    }

    public function backupDownload(string $file)
    {
        $safe = basename($file);
        $candidates = [
            storage_path('app/backups'),
            storage_path('app/backup'),
            storage_path('app/laravel'),
            storage_path('app/Laravel'),
            storage_path('app/laravel-backups'),
            storage_path('app/Laravel-backups'),
        ];
        try {
            $name = config('backup.backup.name');
            if ($name) {
                $candidates[] = storage_path('app/' . $name);
                $candidates[] = storage_path('app/' . strtolower($name));
                $candidates[] = storage_path('app/' . $name . '-backups');
                $candidates[] = storage_path('app/' . strtolower($name) . '-backups');
            }
        } catch (\Throwable $e) {}

        foreach ($candidates as $dir) {
            if (! File::isDirectory($dir)) continue;
            $path = $dir . DIRECTORY_SEPARATOR . $safe;
            if (File::exists($path)) {
                return Response::download($path, $safe);
            }
        }
        return back()->with('error', 'Backup file not found.');
    }

    public function securityOverview(Request $request)
    {
        $sessionDriver = (string) config('session.driver');
        $sessionTable = (string) config('session.table', 'sessions');
        $passwordResetTable = (string) config('auth.passwords.users.table', 'password_reset_tokens');

        $hasSessionsTable = $sessionDriver === 'database' && Schema::hasTable($sessionTable);
        $hasPasswordResetTable = Schema::hasTable($passwordResetTable);
        $hasPersonalAccessTokens = Schema::hasTable('personal_access_tokens');

        $usersCount = Schema::hasTable('users') ? (int) DB::table('users')->count() : null;
        $activeUsersCount = Schema::hasTable('users') ? (int) DB::table('users')->where('status', 'active')->count() : null;
        $sessionsCount = $hasSessionsTable ? (int) DB::table($sessionTable)->count() : null;
        $passwordResetTokensCount = $hasPasswordResetTable ? (int) DB::table($passwordResetTable)->count() : null;
        $apiTokensCount = $hasPersonalAccessTokens ? (int) DB::table('personal_access_tokens')->count() : null;

        return response()->json([
            'success' => true,
            'app' => [
                'env' => (string) config('app.env'),
                'debug' => (bool) config('app.debug'),
                'url' => (string) config('app.url'),
            ],
            'session' => [
                'driver' => $sessionDriver,
                'encrypt' => (bool) config('session.encrypt'),
                'secure' => (bool) config('session.secure'),
                'http_only' => (bool) config('session.http_only'),
                'same_site' => config('session.same_site'),
            ],
            'auth' => [
                'default_guard' => (string) config('auth.defaults.guard'),
                'password_reset_table' => $passwordResetTable,
            ],
            'capabilities' => [
                'sessions_table' => $hasSessionsTable,
                'password_reset_table' => $hasPasswordResetTable,
                'personal_access_tokens_table' => $hasPersonalAccessTokens,
                'spatie_roles_table' => Schema::hasTable('roles'),
                'spatie_permissions_table' => Schema::hasTable('permissions'),
            ],
            'counts' => [
                'users' => $usersCount,
                'active_users' => $activeUsersCount,
                'sessions' => $sessionsCount,
                'password_reset_tokens' => $passwordResetTokensCount,
                'api_tokens' => $apiTokensCount,
            ],
        ]);
    }

    public function securityForceLogout(Request $request)
    {
        $sessionDriver = (string) config('session.driver');
        $sessionTable = (string) config('session.table', 'sessions');

        if ($sessionDriver !== 'database' || ! Schema::hasTable($sessionTable)) {
            return back()->with('error', 'Force logout requires database sessions.');
        }

        $currentSessionId = (string) $request->session()->getId();

        DB::table($sessionTable)
            ->where('id', '!=', $currentSessionId)
            ->delete();

        return back()->with('success', 'All other sessions have been revoked.');
    }

    public function securityInvalidateRememberTokens(Request $request)
    {
        $userId = (int) ($request->user()?->id ?? 0);
        if ($userId > 0) {
            User::query()->where('id', '!=', $userId)->update(['remember_token' => null]);
        } else {
            User::query()->update(['remember_token' => null]);
        }

        return back()->with('success', 'Remember tokens invalidated.');
    }

    public function securityClearPasswordResetTokens(Request $request)
    {
        $passwordResetTable = (string) config('auth.passwords.users.table', 'password_reset_tokens');
        if (! Schema::hasTable($passwordResetTable)) {
            return back()->with('error', 'Password reset token table not found.');
        }

        DB::table($passwordResetTable)->delete();
        return back()->with('success', 'Password reset tokens cleared.');
    }

    public function securityRevokeApiTokens(Request $request)
    {
        if (! Schema::hasTable('personal_access_tokens')) {
            return back()->with('error', 'API token table not found.');
        }

        DB::table('personal_access_tokens')->delete();
        return back()->with('success', 'API tokens revoked.');
    }

    private function tailLog(int $limit): array
    {
        $logFile = storage_path('logs/laravel.log');
        if (! File::exists($logFile)) {
            return [];
        }
        $lines = @file($logFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
        $slice = array_slice($lines, -$limit);
        return array_values($slice);
    }

    private function getAuditEntries(): array
    {
        $entries = AuditLog::query()
            ->with('user')
            ->latest('created_at')
            ->limit(100)
            ->get()
            ->map(fn (AuditLog $log) => [
                'id' => 'audit-' . $log->id,
                'source' => $log->entity_type === 'http_request' ? 'System request' : 'System',
                'who' => $log->user?->name ?? ($log->entity_type === 'http_request' ? 'Guest' : 'System'),
                'action' => $log->action,
                'subject' => $log->entity_type && $log->entity_type !== 'http_request'
                    ? $log->entity_type . ($log->entity_id ? '#' . $log->entity_id : '')
                    : null,
                'description' => $log->description,
                'at' => $log->created_at?->toIso8601String(),
                'ip_address' => $log->ip_address,
                'details' => $log->entity_type === 'http_request' ? $log->new_values : null,
            ]);

        $activityTable = (string) config('activitylog.table_name', 'activity_log');
        if (Schema::connection(config('activitylog.database_connection'))->hasTable($activityTable)) {
            $activityEntries = \Spatie\Activitylog\Models\Activity::query()
                ->with('causer')
                ->latest('created_at')
                ->limit(100)
                ->get()
                ->map(fn ($activity) => [
                    'id' => 'activity-' . $activity->id,
                    'source' => 'Activity',
                    'who' => $activity->causer?->name ?? 'System',
                    'action' => $activity->description ?: ($activity->event ?: 'activity'),
                    'subject' => $activity->subject_type
                        ? strtolower(class_basename($activity->subject_type)) . ($activity->subject_id ? '#' . $activity->subject_id : '')
                        : null,
                    'description' => null,
                    'at' => $activity->created_at?->toIso8601String(),
                    'ip_address' => null,
                    'details' => null,
                ]);

            $entries = $entries->merge($activityEntries);
        }

        if (Schema::hasTable('invoice_audit_logs')) {
            $invoiceEntries = InvoiceAuditLog::query()
                ->with('user')
                ->latest('created_at')
                ->limit(100)
                ->get()
                ->map(fn (InvoiceAuditLog $log) => [
                    'id' => 'invoice-' . $log->id,
                    'source' => 'Finance',
                    'who' => $log->user?->name ?? 'System',
                    'action' => $log->action,
                    'subject' => 'invoice#' . $log->invoice_id,
                    'description' => $log->notes,
                    'at' => $log->created_at?->toIso8601String(),
                    'ip_address' => null,
                    'details' => $log->field ? ['field' => $log->field] : null,
                ]);

            $entries = $entries->merge($invoiceEntries);
        }

        return $entries
            ->sortByDesc('at')
            ->take(100)
            ->values()
            ->all();
    }
}
