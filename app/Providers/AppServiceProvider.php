<?php

namespace App\Providers;

use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\App;
use Carbon\Carbon;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Eloquent\Relations\Relation;
use PDO;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Session;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Illuminate\Support\Facades\Log;
use App\Models\Down;
use App\Models\Client;
use App\Models\Guards\Attendance;
use App\Models\Guards\GuardAssignment;
use App\Services\Client\ClientContractProvisioner;
use App\Services\DownAttendanceSyncService;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Ensure the 'files' binding exists early in the container. Some
        // core service providers expect the 'files' singleton to be
        // available; bind it here as a fallback so artisan commands and
        // provider boot methods don't fail if the Filesystem provider
        // isn't registered yet in this environment.
        if (! $this->app->bound('files')) {
            $this->app->singleton('files', function () {
                return new Filesystem();
            });
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);
        App::setLocale(config('app.locale'));
        Carbon::setLocale(config('app.locale'));

        try {
            if (method_exists(RedirectResponse::class, 'macro')) {
                RedirectResponse::macro('withToast', function (string $message, string $type = 'info') {
                    $toasts = Session::get('toasts', []);
                    if (!is_array($toasts)) { $toasts = []; }
                    $toasts[] = ['id' => uniqid('t', true), 'message' => $message, 'type' => $type];
                    Session::flash('toasts', $toasts);
                    return $this;
                });
                RedirectResponse::macro('withSuccess', function (string $message) {
                    return $this->withToast($message, 'success');
                });
                RedirectResponse::macro('withError', function (string $message) {
                    return $this->withToast($message, 'error');
                });
                RedirectResponse::macro('withInfo', function (string $message) {
                    return $this->withToast($message, 'info');
                });
                RedirectResponse::macro('withWarning', function (string $message) {
                    return $this->withToast($message, 'warning');
                });
            }
        } catch (\Throwable $e) {
            // Non-fatal if macros fail to register
        }

        // Map legacy polymorphic short type names (e.g. 'guard') to FQCNs so
        // Eloquent's morphTo can resolve older DB rows that stored the short
        // type name instead of the full class name. This prevents exceptions
        // like "Class 'guard' not found" when loading polymorphic relations.
        try {
            Relation::morphMap([
                'guard' => \App\Models\Guards\Guard::class,
                'Guard' => \App\Models\Guards\Guard::class,
                'user' => \App\Models\User::class,
                'User' => \App\Models\User::class,
                'control_room' => \App\Models\User::class,
            ], false);
        } catch (\Throwable $e) {
            // Non-fatal: if morphMap fails for any reason, allow the app to continue
            // and let Eloquent throw the original error where appropriate.
        }

        // SQLite compatibility shim: define MONTH() and YEAR() functions when using sqlite
        // Some raw SQL (or older queries) may use MONTH(CURRENT_DATE) / YEAR(CURRENT_DATE)
        // which are not available in SQLite. Define lightweight equivalents on the
        // PDO connection so these SQL fragments don't cause hard errors in local/dev.
        try {
            if (DB::connection()->getDriverName() === 'sqlite') {
                $pdo = DB::getPdo();
                if (method_exists($pdo, 'sqliteCreateFunction')) {
                    // MONTH(date) -> numeric month (1-12)
                    $pdo->sqliteCreateFunction('MONTH', function ($date) {
                        $d = $date === 'CURRENT_DATE' || $date === null ? date('Y-m-d') : $date;
                        $ts = strtotime($d);
                        return $ts ? (int) date('n', $ts) : (int) date('n');
                    }, 1);

                    // YEAR(date) -> full year (e.g. 2025)
                    $pdo->sqliteCreateFunction('YEAR', function ($date) {
                        $d = $date === 'CURRENT_DATE' || $date === null ? date('Y-m-d') : $date;
                        $ts = strtotime($d);
                        return $ts ? (int) date('Y', $ts) : (int) date('Y');
                    }, 1);
                }
            }
        } catch (\Throwable $e) {
            // Don't break the app if this shim fails; it's only an optional convenience
            // for local sqlite environments. Fail silently.
        }

        try {
            $clear = function () {
                try { app(PermissionRegistrar::class)->forgetCachedPermissions(); } catch (\Throwable $e) {}
            };
            Role::saved($clear);
            Role::deleted($clear);
            Permission::saved($clear);
            Permission::deleted($clear);
        } catch (\Throwable $e) {
            // swallow
        }

		try {
			Attendance::saved(function (Attendance $attendance) {
				try {
					app(DownAttendanceSyncService::class)->syncFromAttendance($attendance);
				} catch (\Throwable $e) {
					// swallow
				}
			});
			Down::saved(function (Down $down) {
				try {
					app(DownAttendanceSyncService::class)->syncFromDown($down);
				} catch (\Throwable $e) {
					// swallow
				}
				try {
					if (in_array($down->status, ['open', 'escalated'], true) && ($down->wasRecentlyCreated || $down->wasChanged('status'))) {
						app(DownAttendanceSyncService::class)->notifyZoneCommanderDownOpened($down);
					}
				} catch (\Throwable $e) {
					// swallow
				}
			});
			GuardAssignment::created(function (GuardAssignment $assignment) {
				try {
					app(DownAttendanceSyncService::class)->syncFromGuardAssignment($assignment);
				} catch (\Throwable $e) {
					// swallow
				}
			});
		} catch (\Throwable $e) {
			// swallow
		}

		// Every client owns an e-sign agreement (`ClientContract`) - the
		// instrument the client reads and signs in the portal. The feature
		// shipped long after the first clients were onboarded and nothing ever
		// created a row for them, so the portal's review-and-sign flow had
		// nothing to show (docs/docs/contract-vs-client-contract-decision.md,
		// section 5). Provision one whenever a client record is created;
		// clients that predate this hook are covered by the backfill migration
		// that ships alongside it. `ensureForClient` is idempotent, so a client
		// that already holds a contract never gets a second one.
		//
		// Registered in boot(), not register(): Model::created() silently drops
		// its listener when Eloquent's event dispatcher is not yet set.
		try {
			$provisionClientContract = function (\App\Models\Guards\Client $client) {
				try {
					app(ClientContractProvisioner::class)->ensureForClient($client);
				} catch (\Throwable $e) {
					// A missing agreement is a portal gap, not a reason to fail
					// the client's creation.
					Log::warning('ClientContractProvisioner: could not provision a contract', [
						'client' => $client->id,
						'error' => $e->getMessage(),
					]);
				}
			};

			Client::created($provisionClientContract);

			// Seeders and bulk imports also reach clients through the legacy
			// wrapper's parent class, so hook both entry points.
			\App\Models\Guards\Client::created($provisionClientContract);
		} catch (\Throwable $e) {
			// swallow
		}
    }
}
