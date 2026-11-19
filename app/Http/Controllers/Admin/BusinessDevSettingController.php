<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\ClientEvent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class BusinessDevSettingController extends Controller
{
    public function index(): \Inertia\Response
    {
        $defaults = [
            'default_event_status' => 'planned',
            'default_billing_type' => 'per_event',
            'k9_default_units' => 0,
            'invoice_tax_percentage' => 0,
            'invoice_due_days' => 30,
        ];

        $row = Setting::where('key', 'business_dev.settings')->first();
        $settings = $row && is_array($row->value) ? array_merge($defaults, $row->value) : $defaults;

        $signatory = $this->signatorySettings();

        $user = auth()->user();

        return Inertia::render('Admin/BusinessDevSettings', [
            'settings' => $settings,
            'signatory' => $signatory,
            'options' => [
                'statuses' => ClientEvent::STATUSES,
                'billing_types' => ClientEvent::BILLING_TYPES,
            ],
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
            'default_event_status' => ['required','string','max:50'],
            'default_billing_type' => ['required','string','max:50'],
            'k9_default_units' => ['required','integer','min:0'],
            'invoice_tax_percentage' => ['required','numeric','min:0','max:100'],
            'invoice_due_days' => ['required','integer','min:1','max:120'],
        ]);

        $row = Setting::firstOrNew(['key' => 'business_dev.settings']);
        $row->module = 'business_dev';
        $row->value = $data;
        $row->save();

        return redirect()->route('admin.business-dev.settings');
    }

    /**
     * Save the CoinSec contract signatory (name, designation and optional
     * signature image data-URL). The signature is stored on the private local
     * disk and referenced by path from the setting.
     */
    public function updateSignatory(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'designation' => ['required','string','max:255'],
            'signature_data' => ['nullable','string'],
        ]);

        $current = $this->signatorySettings();
        $signaturePath = $current['signature_path'] ?? null;

        // A new signature image replaces the previous one.
        if (!empty($data['signature_data'])) {
            $signaturePath = $this->storeSignatorySignature($data['signature_data']);
        }

        Setting::setValue('contracts.signatory', [
            'name' => $data['name'],
            'designation' => $data['designation'],
            'signature_path' => $signaturePath,
        ], 'business_dev');

        return redirect()->route('admin.business-dev.settings')
            ->with('success', 'Contract signatory updated.');
    }

    /**
     * Stream the stored CoinSec signatory signature image for the settings
     * preview (the file lives on the private local disk).
     */
    public function signature(): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $path = $this->signatorySettings()['signature_path'] ?? '';

        if ($path === '') {
            abort(404, 'No signatory signature uploaded yet.');
        }

        $disk = Storage::disk('local');
        if (!$disk->exists($path)) {
            abort(404, 'Signatory signature file not found.');
        }

        return $disk->response($path, 'signatory-signature.png', [
            'Content-Type' => 'image/png',
        ]);
    }

    /**
     * The currently configured CoinSec signatory block.
     */
    protected function signatorySettings(): array
    {
        try {
            $value = Setting::where('key', 'contracts.signatory')->value('value');

            if (is_array($value)) {
                return [
                    'name' => (string) ($value['name'] ?? ''),
                    'designation' => (string) ($value['designation'] ?? ''),
                    'signature_path' => (string) ($value['signature_path'] ?? ''),
                ];
            }
        } catch (\Throwable $e) {
            // Setting table may not exist yet — fall through to defaults.
        }

        return ['name' => '', 'designation' => '', 'signature_path' => ''];
    }

    /**
     * Decode a base64 data-URL into a normalised PNG on the private disk.
     */
    protected function storeSignatorySignature(string $dataUrl): string
    {
        if (!preg_match('/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+\/=]+)$/', $dataUrl, $matches)) {
            abort(422, 'The signature image is not a valid image data URL.');
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false) {
            abort(422, 'The signature image could not be decoded.');
        }

        $mime = $matches[1] === 'jpg' ? 'jpeg' : $matches[1];
        $temp = tempnam(sys_get_temp_dir(), 'csig');
        file_put_contents($temp, $binary);

        $normalized = $this->normalizeImage($temp, 'image/' . $mime);

        $disk = Storage::disk('local');
        $disk->makeDirectory('contracts/signatory');

        $filename = 'signatory-' . Str::random(8) . '.png';
        $relativePath = 'contracts/signatory/' . $filename;

        if ($normalized !== null) {
            $disk->put($relativePath, $normalized);
        } else {
            $disk->put($relativePath, $binary);
        }

        @unlink($temp);

        return $relativePath;
    }

    /**
     * Normalise a signature image (white background, constrained size).
     */
    protected function normalizeImage(string $realPath, string $mime): ?string
    {
        try {
            $image = \Intervention\Image\ImageManager::gd()->read($realPath);
            $image->blendTransparency('ffffff');
            $image->resizeDown(width: 900, height: 400);

            return (string) $image->toPng();
        } catch (\Throwable $e) {
            Log::warning('BusinessDevSettingController: signature normalisation failed, storing raw bytes', [
                'mime' => $mime,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }
}
