<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MarketingCampaign;
use App\Models\Setting;
use App\Models\User;
use App\Services\MarketingSettingService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MarketingSettingController extends Controller
{
    public function index(): \Inertia\Response
    {
        // The defaults and the merge live in `MarketingSettingService`, so the
        // lead form's source dropdown reads exactly the list this page edits.
        $settings = MarketingSettingService::all();

        $user = auth()->user();

        return Inertia::render('Admin/MarketingSettings', [
            'settings' => $settings,
            'options' => [
                'channels' => MarketingCampaign::CHANNELS,
                'statuses' => MarketingCampaign::STATUSES,
                'lead_sources' => $settings['lead_sources'],
            ],
            'users' => User::orderBy('name')->get(['id','name']),
            'auth' => [
                'user' => [
                    'name' => $user?->name,
                ],
            ],
        ]);
    }

    public function update(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'campaign_default_status' => ['required','string','max:50'],
            'notify_on_new_lead' => ['required','boolean'],
            'auto_assign_user_id' => ['nullable','integer','exists:users,id'],
            'lead_sources' => ['nullable','array'],
            'lead_sources.*' => ['string','max:100'],
            'social_links' => ['nullable','array'],
            'social_links.facebook' => ['nullable','string','max:255'],
            'social_links.instagram' => ['nullable','string','max:255'],
            'social_links.linkedin' => ['nullable','string','max:255'],
            'social_links.x' => ['nullable','string','max:255'],
            'social_links.youtube' => ['nullable','string','max:255'],
            'show_social_on_public' => ['required','boolean'],
            'show_social_in_email_footer' => ['required','boolean'],
        ]);

        $row = Setting::firstOrNew(['key' => MarketingSettingService::KEY]);
        $row->module = MarketingSettingService::MODULE;
        $row->value = $data;
        $row->save();

        return redirect()->route('admin.marketing.settings');
    }
}
