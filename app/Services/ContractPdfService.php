<?php

namespace App\Services;

use App\Models\ClientContract;
use App\Models\Setting;
use App\Services\Contract\ContractDocumentLayout;
use App\Services\Contract\ContractDocumentParser;
use App\Services\Contract\ContractLineStyle;
use App\Services\Contract\ContractTextEncoding;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use setasign\Fpdi\Fpdi;

/**
 * Generates contract PDFs for the client portal.
 *
 * For the standard CoinSec agreement the PDF is built from the same
 * personalised text copy the client sees inline (ContractDefaultText filled
 * with live client data):
 *
 *   1. the cover page is drawn on its own;
 *   2. the agreement body is parsed into typed elements (sections, headings,
 *      clauses, signature block) and flowed onto as many A4 pages as the text
 *      actually needs — no clause is cut in half at a page break;
 *   3. signatures are drawn onto the sign-space lines the layout captured, so
 *      CoinSec's signature rests on the first line and the client's on the
 *      second.
 *
 * Contracts that reference a custom uploaded PDF keep the previous behaviour:
 * original pages are imported (FPDI) and a signature page is appended, since
 * the sign-space location in an arbitrary PDF cannot be determined reliably.
 */
class ContractPdfService
{
    /** Reference contract PDF used when a contract has no file attached. */
    public const DEFAULT_CONTRACT_PATH = 'contracts/coin-contract.pdf';

    /**
     * Bumped whenever the rendering pipeline changes in a way that makes an
     * already generated preview stale. It namespaces the preview path, so a
     * layout change takes effect on the next view instead of being masked by
     * the cached PDF.
     */
    private const RENDER_VERSION = 4;

    /** A4 page size (mm). */
    private const PAGE_WIDTH = 210.0;
    private const PAGE_HEIGHT = 297.0;

    /** Left/right margin (mm); the layout engine owns the vertical box. */
    private const MARGIN_X = 18.0;

    /** Colour of clause text (headings are drawn in the brand red). */
    private const BODY_TEXT = [40, 40, 40];

    /** Signature image height (mm) when drawn on its sign-space line. */
    private const SIGNATURE_HEIGHT = 7.0;

    /** Widest a signature image may be drawn (mm). */
    private const SIGNATURE_MAX_WIDTH = 52.0;

    /** How far (mm) the signature bottom sits below the top of the sign line. */
    private const SIGNATURE_BASELINE_OFFSET = 1.5;

    /** Cover logo file (square PNG). */
    private const COVER_LOGO = __DIR__ . '/../../public/images/Coin-logo.png';

    /** CoinSec brand red (RGB). */
    private const BRAND_RED = [176, 8, 20];

    /**
     * Generate the signed PDF.
     *
     * Standard agreement  → personalised copy rendered from the curated text,
     *                       CoinSec signature + client signature embedded on
     *                       their sign-space lines.
     * Custom uploaded PDF  → original pages + appended signature page.
     *
     * @throws \RuntimeException
     */
    public function generateSignedPdf(ClientContract $contract): string
    {
        if ($this->isDefaultContract($contract)) {
            return $this->renderPersonalisedPdf(
                $contract,
                $this->resolveSignatureImage($contract),
                true,
                $this->resolveCoinsecSignatureImage()
            );
        }

        return $this->generateSignedPdfFromSource($contract);
    }

    /**
     * Generate (or return the cached) personalised preview PDF for a pending
     * contract on the standard agreement, so downloads/views of the unsigned
     * contract also carry the client details the client sees online. CoinSec's
     * own signature is embedded because the agreement is made by CoinSec when
     * the client record is created; the client's sign line stays blank.
     *
     * Returns null for custom uploaded PDFs (no reliable text source).
     */
    public function generatePreviewPdf(ClientContract $contract): ?string
    {
        if (!$this->isDefaultContract($contract)) {
            return null;
        }

        $values = ContractDefaultText::tokenValues($contract);
        $revision = hash(
            'sha256',
            json_encode($values, JSON_THROW_ON_ERROR) . '|' . ($this->coinsecSignatoryTimestamp() ?? 0)
        );
        $filename = $contract->id . '-' . $revision;
        $disk = Storage::disk('local');
        $relativePath = $this->previewDir($contract) . '/' . $filename . '.pdf';

        if ($disk->exists($relativePath)) {
            return $relativePath;
        }

        return $this->renderPersonalisedPdf(
            $contract,
            null,
            false,
            $this->resolveCoinsecSignatureImage(),
            $values,
            $filename
        );
    }

    /**
     * Whether the contract uses the standard agreement (no custom PDF), for
     * which we can render the personalised copy the client sees.
     */
    public function isDefaultContract(ClientContract $contract): bool
    {
        $path = trim((string) $contract->contract_file_path);

        return $path === ''
            || $path === self::DEFAULT_CONTRACT_PATH
            || basename($path) === 'coin-contract.pdf';
    }

    // ─────────────────────────────────────────────────────────────────────
    // Personalised rendering (standard agreement)
    // ─────────────────────────────────────────────────────────────────────

    /**
     * Render the personalised agreement from the curated, filled text copy.
     *
     * The optional client signature image is drawn onto the client's
     * sign-space line; the optional CoinSec signature image is drawn onto
     * CoinSec's sign-space line in the final signature block.
     */
    protected function renderPersonalisedPdf(
        ClientContract $contract,
        ?string $signaturePath,
        bool $signed,
        ?string $coinsecSignaturePath = null,
        ?array $values = null,
        ?string $filename = null
    ): string {
        $templatePages = ContractDefaultText::pages();
        $values ??= ContractDefaultText::tokenValues($contract);

        $pdf = new Fpdi();
        $pdf->SetAutoPageBreak(false);
        $pdf->AliasNbPages('{total}');

        // Page 0 of the curated template is the cover; the remaining pages are
        // classified into typed elements and flowed onto as many physical pages
        // as the text needs.
        $this->renderCoverPage(
            $pdf,
            ContractTextEncoding::toPdfText(strtr($templatePages[0], $values))
        );

        $elements = (new ContractDocumentParser())->parse(array_slice($templatePages, 1), $values);
        $pages = (new ContractDocumentLayout($pdf))->paginate($elements);

        foreach ($pages as $page) {
            $this->renderLayoutPage($pdf, $page);
            $this->drawPageSignatures($pdf, $page['signSlots'], $signaturePath, $coinsecSignaturePath);
        }

        $relativeDir = $signed
            ? 'contracts/signed/' . $contract->client_id
            : $this->previewDir($contract);

        return $this->persistPdf($pdf, $relativeDir, $filename ?? (string) $contract->id);
    }

    /**
     * Directory holding a contract's cached preview PDF. Namespaced by the
     * renderer version so a layout change invalidates every cached preview.
     */
    protected function previewDir(ClientContract $contract): string
    {
        return 'contracts/preview/v' . self::RENDER_VERSION . '/' . $contract->client_id;
    }

    /**
     * Cover page: brand block + client name + tagline.
     */
    protected function renderCoverPage(Fpdi $pdf, string $text): void
    {
        $pdf->AddPage('P', [self::PAGE_WIDTH, self::PAGE_HEIGHT]);

        // Parse the curated cover content ("CLIENT: ..." + tagline).
        $clientName = '';
        $tagline = '';
        foreach (preg_split('/\r\n|\r|\n/', $text) ?: [] as $line) {
            if (stripos($line, 'CLIENT:') === 0) {
                $clientName = trim(substr($line, 7));
            } elseif (trim($line) !== '') {
                $tagline = trim($line);
            }
        }

        // Top band
        $pdf->SetFillColor(...self::BRAND_RED);
        $pdf->Rect(0, 0, self::PAGE_WIDTH, 12, 'F');

        // Brand logo (square PNG, centered under the band).
        $logoFile = realpath(self::COVER_LOGO);
        if ($logoFile !== false && is_file($logoFile)) {
            $logoSize = 34.0; // mm square
            try {
                $pdf->Image($logoFile, (self::PAGE_WIDTH - $logoSize) / 2, 24, $logoSize, $logoSize, 'PNG');
            } catch (\Throwable $e) {
                Log::warning('ContractPdfService: could not embed cover logo', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Brand title
        $pdf->SetTextColor(...self::BRAND_RED);
        $pdf->SetFont('Helvetica', 'B', 28);
        $pdf->SetY(66);
        $pdf->Cell(0, 13, 'COIN SECURITY SERVICES', 0, 1, 'C');

        $pdf->SetTextColor(70, 70, 70);
        $pdf->SetFont('Helvetica', '', 13);
        $pdf->SetY(86);
        $pdf->Cell(0, 8, 'Client Service Agreement', 0, 1, 'C');

        // Divider
        $pdf->SetDrawColor(...self::BRAND_RED);
        $pdf->SetLineWidth(0.6);
        $pdf->Line(50, 100, 160, 100);
        $pdf->SetLineWidth(0.2);

        // Client name
        $pdf->SetTextColor(25, 25, 25);
        $pdf->SetFont('Helvetica', 'B', 16);
        $pdf->SetY(112);
        $pdf->Cell(0, 11, $clientName !== '' ? 'CLIENT: ' . $clientName : 'CLIENT:', 0, 1, 'C');

        // Tagline
        if ($tagline !== '') {
            $pdf->SetTextColor(90, 90, 90);
            $pdf->SetFont('Helvetica', '', 11);
            $pdf->SetY(132);
            $pdf->Cell(0, 8, $tagline, 0, 1, 'C');
        }

        // Bottom brand band (the cover carries no footer rule / page number).
        $pdf->SetFillColor(...self::BRAND_RED);
        $pdf->Rect(0, self::PAGE_HEIGHT - 12, self::PAGE_WIDTH, 12, 'F');
    }

    /**
     * Draw one laid-out page: header band, every line at the exact position and
     * style the layout engine measured, then the footer.
     *
     * @param array{items: array<int, array{text: string, style: ContractLineStyle, y: float, advance: float}>, signSlots: array<string, array{y: float, centerX: float}>} $page
     */
    protected function renderLayoutPage(Fpdi $pdf, array $page): void
    {
        $this->newContentPage($pdf);

        foreach ($page['items'] as $item) {
            /** @var ContractLineStyle $style */
            $style = $item['style'];

            $pdf->SetFont($style->fontFamily(), $style->fontStyle(), $style->fontSize());
            $pdf->SetTextColor(...($style->isHeading() ? self::BRAND_RED : self::BODY_TEXT));
            $pdf->SetXY(ContractDocumentLayout::MARGIN_X, $item['y']);
            $pdf->Cell(ContractDocumentLayout::CONTENT_WIDTH, $item['advance'], $item['text'], 0, 0, 'L');
        }
    }

    /**
     * Draw the signatures captured on a page: CoinSec's first, then the
     * client's, each resting on its own sign-space line.
     *
     * @param array<string, array{y: float, centerX: float}> $signSlots
     */
    protected function drawPageSignatures(
        Fpdi $pdf,
        array $signSlots,
        ?string $clientSignaturePath,
        ?string $coinsecSignaturePath
    ): void {
        if ($coinsecSignaturePath && isset($signSlots['coinsec'])) {
            $this->placeSignature($pdf, $coinsecSignaturePath, $signSlots['coinsec']);
        }

        if ($clientSignaturePath && isset($signSlots['client'])) {
            $this->placeSignature($pdf, $clientSignaturePath, $signSlots['client']);
        }
    }

    /**
     * Draw a signature image centred directly on its underscore sign-space
     * line (not the page centre), like ink resting on the line.
     *
     * @param array{y: float, centerX: float} $slot
     */
    protected function placeSignature(Fpdi $pdf, string $signaturePath, array $slot): void
    {
        [$imgWidth, $imgHeight] = $this->getImageSize($signaturePath);

        if ($imgWidth <= 0 || $imgHeight <= 0) {
            return;
        }

        $height = self::SIGNATURE_HEIGHT;
        $width = $imgWidth * ($height / $imgHeight);

        if ($width > self::SIGNATURE_MAX_WIDTH) {
            $width = self::SIGNATURE_MAX_WIDTH;
            $height = $imgHeight * ($width / $imgWidth);
        }

        // Horizontal centre sits on the underscore run's centre; bottom edge
        // rests on the sign line, extending upward like ink on paper.
        $x = $slot['centerX'] - ($width / 2);
        $y = $slot['y'] - $height + self::SIGNATURE_BASELINE_OFFSET;

        try {
            $pdf->Image($signaturePath, $x, $y, $width, $height, 'PNG');
        } catch (\Throwable $e) {
            Log::warning('ContractPdfService: could not embed signature on sign line', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Start a new titled content page (header + footer drawn immediately so
     * every physical page carries the page number even when a clause overflows
     * onto a further page).
     */
    protected function newContentPage(Fpdi $pdf): void
    {
        $pdf->AddPage('P', [self::PAGE_WIDTH, self::PAGE_HEIGHT]);

        // Header band
        $pdf->SetFillColor(...self::BRAND_RED);
        $pdf->Rect(0, 0, self::PAGE_WIDTH, 6, 'F');
        $pdf->SetTextColor(255, 255, 255);
        $pdf->SetFont('Helvetica', 'B', 7);
        $pdf->SetXY(self::MARGIN_X, 1.2);
        $pdf->Cell(120, 3, 'COIN SECURITY SERVICES', 0, 0, 'L');
        $pdf->Cell(54, 3, 'Client Service Agreement', 0, 0, 'R');

        $this->renderFooter($pdf);
    }

    /**
     * Footer rule, tagline and page number, drawn at the bottom of the current
     * page.
     */
    protected function renderFooter(Fpdi $pdf, bool $withPageNumber = true): void
    {
        $pdf->SetDrawColor(...self::BRAND_RED);
        $pdf->SetLineWidth(0.3);
        $pdf->Line(self::MARGIN_X, 280, self::PAGE_WIDTH - self::MARGIN_X, 280);
        $pdf->SetLineWidth(0.2);

        $pdf->SetTextColor(120, 120, 120);
        $pdf->SetFont('Helvetica', '', 8);
        $pdf->SetY(282);
        $pdf->SetX(self::MARGIN_X);
        $pdf->Cell(self::PAGE_WIDTH - (self::MARGIN_X * 2), 4, 'Coin Security Services - Detect, Prevent, Respond, Protect.', 0, 0, 'C');

        if ($withPageNumber) {
            $pdf->SetFont('Helvetica', '', 7.5);
            $pdf->SetY(286.5);
            $pdf->SetX(self::MARGIN_X);
            $pdf->Cell(self::PAGE_WIDTH - (self::MARGIN_X * 2), 4, 'Page ' . $pdf->PageNo() . ' of {total}', 0, 0, 'C');
        }
    }

    /**
     * Write the generated document to storage and return its relative path.
     */
    protected function persistPdf(Fpdi $pdf, string $relativeDir, string $filename): string
    {
        $disk = Storage::disk('local');
        $disk->makeDirectory($relativeDir);
        $relativePath = $relativeDir . '/' . $filename . '.pdf';

        // FPDF->Output('F', $file) writes directly to disk.
        $pdf->Output('F', $disk->path($relativePath));

        return $relativePath;
    }

    // ─────────────────────────────────────────────────────────────────────
    // CoinSec signatory (Business Dev Settings -> contracts.signatory)
    // ─────────────────────────────────────────────────────────────────────

    /**
     * Resolve the configured CoinSec signature image (PNG) or null.
     */
    protected function resolveCoinsecSignatureImage(): ?string
    {
        try {
            $value = Setting::where('key', 'contracts.signatory')->value('value');
            $path = is_array($value) ? trim((string) ($value['signature_path'] ?? '')) : '';

            if ($path === '') {
                return null;
            }

            $disk = Storage::disk('local');
            if (!$disk->exists($path)) {
                return null;
            }

            return $disk->path($path);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Last time the CoinSec signatory setting changed, used to invalidate
     * cached preview PDFs when the signatory is updated.
     */
    protected function coinsecSignatoryTimestamp(): ?int
    {
        try {
            $row = Setting::where('key', 'contracts.signatory')->first();

            return $row?->updated_at?->getTimestamp();
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Generate the signed PDF by importing the original PDF pages and
     * appending a signature page. Used only for custom (non-standard) contract
     * files where the sign-space location is unknown.
     *
     * @throws \RuntimeException
     */
    public function generateSignedPdfFromSource(ClientContract $contract): string
    {
        $sourceDisk = Storage::disk('local');
        $sourcePath = $this->resolveSourcePdf($contract);

        if (!$sourceDisk->exists($sourcePath)) {
            throw new \RuntimeException("Contract source PDF not found: {$sourcePath}");
        }

        $absoluteSource = $sourceDisk->path($sourcePath);
        $signaturePath = $this->resolveSignatureImage($contract);

        $pdf = new Fpdi();
        $pdf->SetAutoPageBreak(false);

        // 1. Import all pages of the original contract.
        $pageCount = $pdf->setSourceFile($absoluteSource);
        for ($pageNo = 1; $pageNo <= $pageCount; $pageNo++) {
            $templateId = $pdf->importPage($pageNo);
            $size = $pdf->getTemplateSize($templateId);

            $orientation = ($size['width'] > $size['height']) ? 'L' : 'P';
            $pdf->AddPage($orientation, [$size['width'], $size['height']]);
            $pdf->useTemplate($templateId, 0, 0, $size['width'], $size['height']);
        }

        // 2. Append the signature page.
        $this->addSignaturePage($pdf, $contract, $signaturePath);

        return $this->persistPdf($pdf, 'contracts/signed/' . $contract->client_id, (string) $contract->id);
    }

    /**
     * Resolve the original contract PDF path on the local disk.
     */
    protected function resolveSourcePdf(ClientContract $contract): string
    {
        if ($contract->contract_file_path) {
            return $contract->contract_file_path;
        }

        return self::DEFAULT_CONTRACT_PATH;
    }

    /**
     * Resolve the stored signature image (PNG data path) or null.
     */
    protected function resolveSignatureImage(ClientContract $contract): ?string
    {
        if (!$contract->signature_path) {
            return null;
        }

        $disk = Storage::disk('local');
        if (!$disk->exists($contract->signature_path)) {
            return null;
        }

        return $disk->path($contract->signature_path);
    }

    /**
     * Draw the A4 signature page onto the PDF (legacy path).
     */
    protected function addSignaturePage(Fpdi $pdf, ClientContract $contract, ?string $signaturePath): void
    {
        $pdf->AddPage('P', [210, 297]); // A4 portrait (mm)

        $marginX = 20;
        $y = 24;

        // Header band
        $pdf->SetFillColor(...self::BRAND_RED);
        $pdf->Rect(0, 0, 210, 14, 'F');
        $pdf->SetY(3.5);
        $pdf->SetX($marginX);
        $pdf->SetFont('Helvetica', 'B', 12);
        $pdf->SetTextColor(255, 255, 255);
        $pdf->Cell(0, 7, 'COIN SECURITY SERVICES', 0, 0, 'L');

        // Title
        $pdf->SetTextColor(20, 20, 20);
        $pdf->SetFont('Helvetica', 'B', 16);
        $pdf->SetY(26);
        $pdf->SetX($marginX);
        $pdf->Cell(0, 10, 'CLIENT SIGNATURE PAGE', 0, 1, 'C');

        $pdf->SetY(38);
        $pdf->SetX($marginX);
        $pdf->SetFont('Helvetica', '', 11);
        $pdf->SetTextColor(60, 60, 60);
        $pdf->Cell(0, 7, $this->prepare($contract->title ?? 'Security Services Agreement'), 0, 1, 'C');

        // Divider
        $pdf->SetDrawColor(200, 200, 200);
        $pdf->Line($marginX, $y = 50, 190, $y);

        // Contract reference details
        $y = 58;
        $rows = [
            'Contract ID' => '#' . $contract->id,
            'Client' => $contract->client?->name ?? '-',
            'Signed by' => $contract->signed_by_name ?? '-',
            'Signed on' => optional($contract->signed_at)->setTimezone('Africa/Blantyre')->format('d F Y, H:i T') ?? '-',
            'IP address' => $contract->signed_by_ip ?? '-',
            'Term' => $contract->getTermYears() . ' year(s) from the date of signing',
            'Expires on' => optional($contract->expires_at)->setTimezone('Africa/Blantyre')->format('d F Y') ?? '-',
        ];

        foreach ($rows as $label => $value) {
            $pdf->SetFont('Helvetica', 'B', 10);
            $pdf->SetTextColor(60, 60, 60);
            $pdf->SetX($marginX + 6);
            $pdf->Cell(40, 8, $label . ':', 0, 0, 'L');
            $pdf->SetFont('Helvetica', '', 10);
            $pdf->SetTextColor(20, 20, 20);
            $pdf->Cell(120, 8, $this->prepare($value), 0, 1, 'L');
            $y += 8;
        }

        // Signature image box
        if ($signaturePath && file_exists($signaturePath)) {
            $boxTop = $y + 12;
            $boxHeight = 60;
            $boxWidth = 150;

            $pdf->SetDrawColor(160, 160, 160);
            $pdf->Rect($marginX, $boxTop, $boxWidth, $boxHeight, 'D');
            $pdf->SetFont('Helvetica', '', 9);
            $pdf->SetTextColor(120, 120, 120);
            $pdf->SetXY($marginX, $boxTop + 2);
            $pdf->Cell($boxWidth, 5, 'Client signature', 0, 1, 'C');

            // Fit the image inside the box, centered.
            [$imgWidth, $imgHeight] = $this->getImageSize($signaturePath);
            $maxW = $boxWidth - 16;
            $maxH = $boxHeight - 16;
            $scale = min($maxW / max($imgWidth, 1), $maxH / max($imgHeight, 1), 1.6);
            $w = $imgWidth * $scale;
            $h = $imgHeight * $scale;
            $x = $marginX + ($boxWidth - $w) / 2;
            $imgy = $boxTop + 9 + max(0, ($boxHeight - 16 - $h) / 2);

            try {
                $pdf->Image($signaturePath, $x, $imgy, $w, $h, 'PNG');
            } catch (\Throwable $e) {
                Log::warning('ContractPdfService: could not embed signature image', [
                    'contract' => $contract->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Legal note
        $y = $signaturePath ? $y + 12 + 70 : $y + 16;
        $pdf->SetDrawColor(200, 200, 200);
        $pdf->Line($marginX, $y, 190, $y);

        $pdf->SetXY($marginX, $y + 10);
        $pdf->SetFont('Helvetica', '', 9);
        $pdf->SetTextColor(80, 80, 80);
        $note = 'This document is a true copy of the agreement between Coin Security Services and '
            . ($contract->client?->name ?? 'the Client')
            . ', digitally signed via the CoinSec client portal. The original contract comprises '
            . 'the preceding pages of this file.';
        $pdf->MultiCell(170, 5, $this->prepare($note), 0, 'L');

        $pdf->SetY($pdf->GetY() + 6);
        $pdf->SetFont('Helvetica', 'B', 9);
        $pdf->SetTextColor(...self::BRAND_RED);
        $pdf->MultiCell(170, 5, $this->prepare('Coin Security Services - Detect, Prevent, Respond, Protect.'), 0, 'C');
    }

    /**
     * Get image dimensions while tolerating unsupported formats.
     *
     * @return array{0: float, 1: float} width and height in mm (96 dpi basis)
     */
    protected function getImageSize(string $path): array
    {
        try {
            [$wPx, $hPx] = getimagesize($path);
            // Convert pixels to mm at 96 dpi: 1 inch = 25.4 mm.
            return [
                ($wPx / 96) * 25.4,
                ($hPx / 96) * 25.4,
            ];
        } catch (\Throwable $e) {
            return [150, 40];
        }
    }

    /**
     * Convert text to the CP1252-safe subset FPDF's core fonts can render.
     */
    protected function prepare(?string $text): string
    {
        return ContractTextEncoding::toPdfText($text);
    }
}
