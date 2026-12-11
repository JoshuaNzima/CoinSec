<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\RoleContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RoleContextController extends Controller
{
    public function create(Request $request, RoleContext $roleContext): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $roleContext->requiresSelection($user), 403);

        return Inertia::render('Auth/ChooseRole', [
            'roles' => $roleContext->assignedRoleNames($user)->values(),
        ]);
    }

    public function switch(Request $request, RoleContext $roleContext): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $roleContext->requiresSelection($user), 403);

        $validated = $request->validate([
            'role' => ['required', 'string', 'max:100'],
        ]);

        if (! $roleContext->activateRole($user, $validated['role'], $request)) {
            throw ValidationException::withMessages([
                'role' => 'Choose a role assigned to your account.',
            ]);
        }

        return redirect()->route('dashboard');
    }
}
