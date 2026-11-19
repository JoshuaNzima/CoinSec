<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Http\Resources\ClientContractResource;
use App\Mail\ContractSignedNotification;
use App\Models\ClientContract;
use App\Models\ControlRoomSetting;
use App\Models\User;
use App\Services\Client\ClientScopingService;
use App\Services\ContractPdfService;
use App\Services\ContractTextService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ContractController extends Controller
{
    /**
     * List every contract belonging to the signed-in client's linked clients.
     *
     * This is the "always accessible" entry point: a permanent nav item links
     * here, and each row offers View and Download for every state (pending,
     * signed, hard copy), not only once signed. The contract files themselves
     * keep serving the right copy per state via download()/view().
     */
    public function index(Request $request): \Inertia\Response
    {
        $scoping = app(ClientScopingService::class);
        $clientIds = $scoping->getClientIds($request->user());

        $contracts = $clientIds->isEmpty()
            ? collect()
            : ClientContract::whereIn('client_id', $clientIds)
                ->orderByDesc('created_at')
                ->get();

        return Inertia::render('Client/Contracts', [
            'contracts' => ClientContractResource::collection($contracts)->resolve(),
        ]);
    }

    /**
     * Sign a contract with a drawn or uploaded signature image.
     */
    public function sign(Request $request, ClientContract $contract, ContractPdfService $pdfService): \Illuminate\Http\RedirectResponse
    {
        $this->authorizeContract($request, $contract);

        if (!in_array($contract->status, ClientContract::PENDING_STATUSES, true)) {
            abort(422, 'Contract cannot be signed in its current state.');
        }

        $request->validate([
            'signed_by_name' => 'required|string|max:255',
            'signature_data' => 'required_without:signature_file|string',
            'signature_file' => 'required_without:signature_data|image|mimes:png,jpeg,jpg,webp|max:4096',
        ]);

        // Persist the signature image (data URL PNG or uploaded file).
        $signaturePath = $this->storeSignature($request, $contract);

        // Populate the in-memory signature metadata BEFORE generating the PDF
        // so the signature page carries the captured image, signer name,
        // timestamp and IP address. Nothing is persisted yet — if PDF
        // generation fails the contract stays in its current (pending) state
        // and the client can retry.
        $expiresAt = now()->addYear()->endOfDay();
        $contract->signature_path = $signaturePath;
        $contract->signed_by_name = $request->signed_by_name;
        $contract->signed_by_ip = $request->ip();
        $contract->signed_at = now();
        $contract->expires_at = $expiresAt;

        // Merge the signature page into the signed PDF.
        $signedPdfPath = $pdfService->generateSignedPdf($contract);

        // Persist the signed state (status, decision, dates and paths).
        $contract->markSigned([
            'signed_at' => $contract->signed_at,
            'signed_by_name' => $request->signed_by_name,
            'signed_by_ip' => $request->ip(),
            'signature_path' => $signaturePath,
            'signed_pdf_path' => $signedPdfPath,
            // Expiry = one year from the date of signing (term_years).
            'expires_at' => $expiresAt,
        ]);

        // Keep the client's contract window in sync with the signed agreement
        // so the dashboard status and billing window reflect the current term.
        $this->syncClientContractDates($contract);

        $this->dispatchSignedEmail($contract);

        activity('contract')
            ->performedOn($contract)
            ->causedBy($request->user())
            ->withProperties(['action' => 'signed', 'via' => 'digital'])
            ->log('Client digitally signed contract.');

        return back()->with('success', 'Contract signed successfully. A copy has been sent to Coin Security.');
    }

    /**
     * Record "remind me later" — contract re-prompts on next login.
     */
    public function remindLater(Request $request, ClientContract $contract): \Illuminate\Http\RedirectResponse
    {
        $this->authorizeContract($request, $contract);

        if (!in_array($contract->status, ClientContract::PENDING_STATUSES, true)) {
            abort(422, 'Contract cannot be deferred in its current state.');
        }

        $contract->markReminded();

        activity('contract')
            ->performedOn($contract)
            ->causedBy($request->user())
            ->withProperties(['action' => 'remind_later'])
            ->log('Client chose to be reminded about signing the contract later.');

        return back()->with('success', 'We will remind you to review and sign your contract on your next login.');
    }

    /**
     * Record that the client has already signed a hard copy.
     */
    public function hardCopy(Request $request, ClientContract $contract): \Illuminate\Http\RedirectResponse
    {
        $this->authorizeContract($request, $contract);

        if (!in_array($contract->status, ClientContract::PENDING_STATUSES, true)) {
            abort(422, 'Contract has already been resolved.');
        }

        $request->validate([
            'signed_by_name' => 'nullable|string|max:255',
            'signed_at' => 'nullable|date|before_or_equal:today',
        ]);

        $contract->markHardCopy($request->signed_by_name, $request->signed_at);

        activity('contract')
            ->performedOn($contract)
            ->causedBy($request->user())
            ->withProperties(['action' => 'hard_copy'])
            ->log('Client confirmed a signed hard copy of the contract.');

        return back()->with('success', 'Thank you. Your hard-copy contract has been recorded.');
    }

    /**
     * View / download the contract file.
     *
     * Signed contracts  → the personalised signed copy (contract text the
     *                     client reviewed, with the signature on the sign
     *                     line).
     * Pending contracts → the personalised preview copy carrying the client's
     *                     details, so downloads of the unsigned contract match
     *                     what the client sees online.
     * Custom PDFs       → the original uploaded file is served.
     */
    public function download(Request $request, ClientContract $contract, ?ContractPdfService $pdfService = null): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $this->authorizeAccess($request, $contract);

        $disk = Storage::disk('local');

        $path = null;
        $name = ($contract->title ?? 'Contract') . '.pdf';

        if ($contract->status === 'signed' && $contract->signed_pdf_path && $disk->exists($contract->signed_pdf_path)) {
            $path = $contract->signed_pdf_path;
            $name = 'Signed Contract - ' . ($contract->title ?? 'Contract') . '.pdf';
        } elseif (in_array($contract->status, ClientContract::PENDING_STATUSES, true) && $pdfService) {
            // Pending on the standard agreement → personalised preview (client
            // details, no signature yet).
            $previewPath = $pdfService->generatePreviewPdf($contract);
            if ($previewPath && $disk->exists($previewPath)) {
                $path = $previewPath;
                $name = ($contract->title ?? 'Contract') . '.pdf';
            }
        }

        if (!$path && $contract->contract_file_path && $disk->exists($contract->contract_file_path)) {
            $path = $contract->contract_file_path;
        }

        if (!$path) {
            abort(404, 'No contract file available.');
        }

        $this->recordDownload($request, $contract, $name);

        return $disk->download($path, $name);
    }

    /**
     * Stream the contract PDF inline (used by the review modal iframe).
     */
    public function view(Request $request, ClientContract $contract, ?ContractPdfService $pdfService = null): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $this->authorizeAccess($request, $contract);

        $disk = Storage::disk('local');

        $path = null;
        $name = ($contract->title ?? 'Contract') . '.pdf';

        if ($contract->status === 'signed' && $contract->signed_pdf_path && $disk->exists($contract->signed_pdf_path)) {
            $path = $contract->signed_pdf_path;
        } elseif (in_array($contract->status, ClientContract::PENDING_STATUSES, true) && $pdfService) {
            $previewPath = $pdfService->generatePreviewPdf($contract);
            if ($previewPath && $disk->exists($previewPath)) {
                $path = $previewPath;
            }
        }

        if (!$path && $contract->contract_file_path && $disk->exists($contract->contract_file_path)) {
            $path = $contract->contract_file_path;
        }

        if (!$path || !$disk->exists($path)) {
            abort(404, 'No contract file available.');
        }

        return $disk->response($path, $name, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . $name . '"',
        ]);
    }

    /**
     * Return the contract's readable text content (pages) as JSON, so the
     * client portal can render the contract inline without a PDF plugin.
     *
     * Falls back to an empty list when the PDF has no extractable text layer
     * (e.g. scanned documents) — the frontend then shows the iframe instead.
     */
    public function content(Request $request, ClientContract $contract, ContractTextService $textService): \Illuminate\Http\JsonResponse
    {
        $this->authorizeAccess($request, $contract);

        return response()->json([
            'id' => $contract->id,
            'title' => $contract->title,
            'pages' => $textService->pages($contract),
        ]);
    }

    /**
     * Validate the contract belongs to the authenticated user's client.
     */
    protected function authorizeContract(Request $request, ClientContract $contract): void
    {
        $user = $request->user();
        $client = $user?->client;

        if (!$client || $contract->client_id !== $client->id) {
            abort(403, 'Unauthorized access to contract.');
        }
    }

    /**
     * Allow both the owning client and staff to access contract files.
     *
     * Business Dev is the primary owner of client contracts; admins are
     * secondary. Finance officers, marketing leads and the business-dev
     * aliases are also granted read access to the contract archive.
     */
    protected function authorizeAccess(Request $request, ClientContract $contract): void
    {
        $user = $request->user();

        if ($user && $user->hasAnyRole([
            'business_dev', 'business_development', 'bdo',   // primary — contracts owner
            'super_admin', 'admin',                           // secondary — back-office
            'finance_officer', 'marketing', 'marketing_officer', 'marketing_manager',
        ])) {
            return;
        }

        $this->authorizeContract($request, $contract);
    }

    /**
     * Persist the signature image from a data URL or uploaded file.
     */
    protected function storeSignature(Request $request, ClientContract $contract): string
    {
        $disk = Storage::disk('local');
        $dir = 'contracts/signatures/' . $contract->client_id;
        $disk->makeDirectory($dir);

        $filename = 'sig-' . $contract->id . '-' . Str::random(6) . '.png';
        $relativePath = $dir . '/' . $filename;

        if ($request->hasFile('signature_file')) {
            $file = $request->file('signature_file');
            // Re-encode via GD if possible, else accept as-is.
            $contents = $this->normalizeImage($file->getRealPath(), $file->getMimeType());
        } else {
            $contents = $this->dataUrlToPng($request->signature_data);
        }

        if ($contents === null) {
            abort(422, 'Could not process the signature image.');
        }

        $disk->put($relativePath, $contents);

        return $relativePath;
    }

    /**
     * Decode a base64 data-URL into a PNG binary string.
     */
    protected function dataUrlToPng(string $dataUrl): ?string
    {
        if (!preg_match('/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+\/=]+)$/', $dataUrl, $matches)) {
            return null;
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false) {
            return null;
        }

        // Wrap into a temp file for normalization.
        $temp = tempnam(sys_get_temp_dir(), 'sig') . '.png';
        file_put_contents($temp, $binary);

        $normalized = $this->normalizeImage($temp, 'image/' . ($matches[1] === 'jpg' ? 'jpeg' : $matches[1]));
        @unlink($temp);

        return $normalized;
    }

    /**
     * Normalize an image to a clean PNG (white background, ink on top).
     */
    protected function normalizeImage(string $realPath, string $mime): ?string
    {
        try {
            $image = \Intervention\Image\ImageManager::gd()->read($realPath);

            // Flatten transparency to white so signatures read on white.
            $image->blendTransparency('ffffff');

            // Constrain to a reasonable size for embedding in a PDF.
            $image->resizeDown(width: 900, height: 400);

            return (string) $image->toPng();
        } catch (\Throwable $e) {
            Log::warning('ContractController: signature normalization failed, storing raw bytes', [
                'mime' => $mime,
                'error' => $e->getMessage(),
            ]);

            // Fallback: return raw file contents.
            return file_get_contents($realPath) ?: null;
        }
    }

    /**
     * Keep the client record's contract window in sync with the signed
     * agreement so the dashboard status and billing window reflect the
     * current term (1 year from the date of signing).
     */
    protected function syncClientContractDates(ClientContract $contract): void
    {
        try {
            $client = $contract->client;
            if (!$client) {
                return;
            }

            $expiresAt = $contract->expires_at ?? now()->addYear()->endOfDay();

            $client->update([
                'contract_start_date' => $contract->signed_at?->toDateString() ?? now()->toDateString(),
                'contract_end_date' => $expiresAt->toDateString(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('ContractController: could not sync client contract dates', [
                'contract' => $contract->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Resolve the recipient and dispatch the signed-contract email.
     */
    protected function dispatchSignedEmail(ClientContract $contract): void
    {
        try {
            $recipient = ControlRoomSetting::where('key', 'contracts_archive_email')->value('value');
            $recipient = is_string($recipient) ? json_decode($recipient) : $recipient;

            if (!$recipient) {
                $recipient = User::whereHas('roles', fn($q) => $q->where('name', 'admin'))
                    ->orderBy('id')
                    ->value('email');
            }

            if (!$recipient) {
                Log::warning('ContractSignedNotification: no recipient configured; email skipped.', [
                    'contract' => $contract->id,
                ]);
                return;
            }

            Mail::to($recipient)->send(new ContractSignedNotification($contract));
        } catch (\Throwable $e) {
            Log::error('ContractSignedNotification: dispatch failed', [
                'contract' => $contract->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Record who downloaded the contract PDF (activity log).
     */
    protected function recordDownload(Request $request, ClientContract $contract, string $name): void
    {
        try {
            activity('contract')
                ->performedOn($contract)
                ->causedBy($request->user())
                ->withProperties([
                    'action' => 'download',
                    'file' => $name,
                    'is_signed' => $contract->status === 'signed',
                ])
                ->log('Contract file downloaded.');
        } catch (\Throwable $e) {
            // Non-fatal: activity logging failure must not block a download.
        }
    }
}
