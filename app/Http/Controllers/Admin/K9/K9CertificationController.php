<?php

namespace App\Http\Controllers\Admin\K9;

use App\Http\Controllers\Controller;
use App\Models\K9\K9Certification;
use App\Models\K9\K9Dog;
use Illuminate\Http\Request;

/**
 * Certifications belong to a dog, so they are added and removed from the dog
 * they attach to rather than from a list of their own - the question a user
 * asks is "what is this dog certified for", not "show me every certification".
 */
class K9CertificationController extends Controller
{
    public function store(Request $request, K9Dog $dog): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'issued_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:issued_at'],
            'notes' => ['nullable', 'string'],
        ]);

        $dog->certifications()->create($data);

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess("Certification added to {$dog->name}.");
    }

    public function update(Request $request, K9Certification $certification): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'issued_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:issued_at'],
            'notes' => ['nullable', 'string'],
        ]);

        $certification->update($data);

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess('Certification updated.');
    }

    public function destroy(K9Certification $certification): \Illuminate\Http\RedirectResponse
    {
        $name = $certification->name;
        $certification->delete();

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess("{$name} removed.");
    }
}
