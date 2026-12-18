<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use App\Models\Guards\Client;
use App\Models\Zone;
use App\Notifications\ZoneCommanderUnassigned;
use Illuminate\Support\Facades\Notification as NotificationFacade;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use App\Mail\WelcomeEmail;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    private function redirectAfterWrite(): \Illuminate\Http\RedirectResponse
    {
        return redirect()->route('admin.users.index');
    }

    public function index(Request $request): \Inertia\Response
    {
        if ($request->query('type') === 'clients') {
            abort_unless($request->user()?->hasRole('super_admin'), 403);

            $perPage = (int) $request->input('per_page', 20);
            $users = User::whereHas('roles', fn ($query) => $query->where('name', 'client'))
                ->with(['clients' => fn ($query) => $query->select('clients.id', 'clients.name', 'clients.status')])
                ->when($request->input('search'), function ($query, $search) {
                    $query->where(function ($userQuery) use ($search) {
                        $userQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });
                })
                ->when($request->input('status'), fn ($query, $status) => $query->where('status', $status))
                ->when($request->input('client_id'), function ($query, $clientId) {
                    $query->whereHas('clients', fn ($clientQuery) => $clientQuery->where('clients.id', $clientId));
                })
                ->orderByDesc('created_at')
                ->paginate($perPage)
                ->withQueryString();

            return Inertia::render('Admin/Users/Index', [
                'mode' => 'clients',
                'isSuperAdmin' => true,
                'users' => $users,
                'filters' => $request->only(['search', 'per_page', 'status', 'client_id']),
                'clients' => \App\Models\Client::orderBy('name')->get(['id', 'name', 'status']),
                'availableClients' => \App\Models\Client::where('status', 'active')
                    ->orderBy('name')
                    ->get(['id', 'name']),
            ]);
        }

        $perPage = request('per_page', 20);
        $sortField = request('sort', 'name');
        $sortDirection = request('direction', 'asc');

        $allowedSorts = ['name', 'email', 'created_at', 'status'];
        if (!in_array($sortField, $allowedSorts)) {
            $sortField = 'name';
        }

        $users = User::with('roles', 'zone', 'clients:id')
            ->whereDoesntHave('roles', function ($query) {
                $query->where('name', 'client');
            })
            ->when(request('search'), function($q, $search) {
                $q->where(function($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                          ->orWhere('email', 'like', "%{$search}%")
                          ->orWhere('employee_id', 'like', "%{$search}%")
                          ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when(request('role'), function($q, $role) {
                if ($role === '!client') {
                    $q->whereDoesntHave('roles', function($query) {
                        $query->where('name', 'client');
                    });
                } else {
                    $q->whereHas('roles', function($query) use ($role) {
                        $query->where('name', $role);
                    });
                }
            })
            ->when(request('status'), function($q, $status) {
                $q->where('status', $status);
            })
            ->when(request('zone_id'), function($q, $zoneId) {
                $q->where('zone_id', $zoneId);
            })
            ->orderBy($sortField, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();
        $users->through(function (User $user) {
            $client = $user->clients->first();
            $user->setAttribute('client_id', $client?->id);
            $user->setAttribute('client_role', $client?->pivot?->role);
            $user->unsetRelation('clients');

            return $user;
        });

        $roles = Role::where('name', '!=', 'client')->get();
        $zones = Zone::orderBy('name')->get(['id','name']);
        $clients = Client::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Admin/Users/Index', [
            'mode' => 'staff',
            'isSuperAdmin' => $request->user()?->hasRole('super_admin') ?? false,
            'users' => $users,
            'filters' => request()->only('search', 'per_page', 'role', 'status', 'zone_id', 'sort', 'direction'),
            'roles' => $roles,
            'zones' => $zones,
            'clients' => $clients,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users',
            'phone' => 'nullable|string',
            'employee_id' => 'nullable|string|unique:users',
            'role' => ['required', 'exists:roles,name', Rule::notIn(['client'])],
            'zone_id' => 'nullable|exists:zones,id',
            'status' => 'nullable|in:active,inactive',
            'client_id' => 'nullable|exists:clients,id',
            'client_role' => 'nullable|in:primary,contact,viewer',
        ]);

        // Auto-generate employee_id if not provided
        if (empty($validated['employee_id'])) {
            $validated['employee_id'] = $this->generateUserEmployeeId();
        }

        // Generate a random temporary password
        $tempPassword = Str::random(16);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($tempPassword),
            'phone' => $validated['phone'] ?? null,
            'employee_id' => $validated['employee_id'] ?? null,
            'status' => $validated['status'] ?? 'active',
            'zone_id' => $validated['zone_id'] ?? null,
        ]);

        $user->assignRole($validated['role']);

        // Link user to client if client_id provided and role is client
        if (!empty($validated['client_id']) && $validated['role'] === 'client') {
            $user->clients()->attach($validated['client_id'], [
                'role' => $validated['client_role'] ?? 'contact',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Send password reset link to user so they can set their own password
        try {
            Password::sendResetLink(['email' => $user->email]);
        } catch (\Throwable $e) {
            // Log error but don't fail user creation
            \Illuminate\Support\Facades\Log::warning('Failed to send password reset link to new user: ' . $user->email . ' - ' . $e->getMessage());
        }

        return $this->redirectAfterWrite()
            ->with('success', 'User created successfully. A password reset email has been sent to set their password.');
    }

    private function generateUserEmployeeId(): string
    {
        do {
            $candidate = 'EMP-'.now()->format('ym').'-'.sprintf('%04d', random_int(0, 9999));
        } while (User::where('employee_id', $candidate)->exists());
        return $candidate;
    }

    public function update(Request $request, User $user): \Illuminate\Http\RedirectResponse
    {
        abort_if($user->hasRole('client'), 404);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:8|confirmed',
            'phone' => 'nullable|string',
            'employee_id' => 'nullable|string|unique:users,employee_id,' . $user->id,
            'role' => ['nullable', 'exists:roles,name', Rule::notIn(['client'])],
            'status' => 'nullable|in:active,inactive',
            'zone_id' => 'nullable|exists:zones,id',
            'client_id' => 'nullable|exists:clients,id',
            'client_role' => 'nullable|in:primary,contact,viewer',
        ]);

        if (isset($validated['name'])) $user->name = $validated['name'];
        if (isset($validated['email'])) $user->email = $validated['email'];
        if (isset($validated['password'])) $user->password = Hash::make($validated['password']);
        if (isset($validated['phone'])) $user->phone = $validated['phone'];
        if (isset($validated['employee_id'])) $user->employee_id = $validated['employee_id'];
        if (isset($validated['status'])) $user->status = $validated['status'];
        if (array_key_exists('zone_id', $validated)) {
            $user->zone_id = $validated['zone_id'];
        }

        $user->save();

        if (!empty($validated['role'])) {
            $user->syncRoles([$validated['role']]);
            // If the user is a zone_commander but has no zone assigned, notify admins
            if ($validated['role'] === 'zone_commander' && !$user->zone_id) {
                if (\Illuminate\Support\Facades\Schema::hasTable('notifications')) {
                    $admins = \App\Models\User::role('admin')->get();
                    NotificationFacade::send($admins, new ZoneCommanderUnassigned($user));
                } else {
                    // Fallback: log so admins can be informed via logs until notifications table exists
                    \Illuminate\Support\Facades\Log::warning('ZoneCommander without zone assigned: ' . $user->email);
                }
            }
        }

        // Handle client linking update
        if (array_key_exists('client_id', $validated)) {
            // Detach existing client relationships
            $user->clients()->detach();
            
            // Attach new client if provided and role is client
            if (!empty($validated['client_id']) && ($validated['role'] === 'client' || $user->hasRole('client'))) {
                $user->clients()->attach($validated['client_id'], [
                    'role' => $validated['client_role'] ?? 'contact',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        return $this->redirectAfterWrite()
            ->with('success', 'User updated successfully.');
    }

    public function destroy(User $user): \Illuminate\Http\RedirectResponse
    {
        abort_if($user->hasRole('client'), 404);

        $user->delete();

        return $this->redirectAfterWrite()
            ->with('success', 'User deleted successfully.');
    }
}
