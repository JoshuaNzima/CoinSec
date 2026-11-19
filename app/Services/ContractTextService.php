<?php

namespace App\Services;

use App\Models\ClientContract;
use Illuminate\Support\Facades\Storage;
use Smalot\PdfParser\Parser as PdfParser;

/**
 * Extracts the readable text content of a contract PDF so the client portal
 * can render it inline (no browser PDF plugin / forced download needed).
 */
class ContractTextService
{
    private const CACHE_PREFIX = 'contract_text_v1_';

    /**
     * Get the contract text as an array of pages.
     *
     * For the standard agreement the curated copy is personalised with the
     * actual client data (client name, premises, guards, rate, dates and the
     * signatory name from the signature board). This branch is used for both
     * the pending review and the signed download so the client always sees the
     * same personalised copy they reviewed and signed.
     *
     * @return array<int, string>
     */
    public function pages(ClientContract $contract): array
    {
        // The standard agreement has a curated, human-readable copy — the
        // automatic extractor drops inter-word spaces which is painful to read.
        // It is detected from the contract's source file (not the generated
        // signed/preview PDF) so both pending and signed states render it.
        if ($this->isDefaultContract($contract)) {
            return ContractDefaultText::fill($contract, ContractDefaultText::pages());
        }

        $path = $this->resolveSourcePath($contract);
        if ($path === null) {
            return [];
        }

        $disk = Storage::disk('local');
        $cacheKey = self::CACHE_PREFIX . sha1($path . '|' . ($disk->lastModified($path) ?? 0));

        $cached = cache()->get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $pages = $this->extractPages($disk->path($path));
        if ($pages !== []) {
            // Only cache successful extractions so a transient failure never
            // poisons the cache with an empty result for the whole TTL.
            cache()->put($cacheKey, $pages, now()->addDays(7));
        }

        return $pages;
    }

    /**
     * Extract text from the PDF file at the given absolute path.
     *
     * @return array<int, string>
     */
    protected function extractPages(string $absolutePath): array
    {
        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            return [];
        }

        try {
            $parser = new PdfParser();
            $pdf = $parser->parseFile($absolutePath);

            $pages = [];
            foreach ($pdf->getPages() as $page) {
                $text = $this->normalize($page->getText() ?? '');
                if ($text !== '') {
                    $pages[] = $text;
                }
            }

            return $pages;
        } catch (\Throwable $e) {
            report($e);

            return [];
        }
    }

    /**
     * Light normalisation: smalot often drops inter-word spaces (e.g.
     * "ContractforSecurityServiceArrangement"). Re-insert a space at
     * lower→upper word boundaries to keep the inline view readable, without
     * touching actual line content.
     */
    protected function normalize(string $text): string
    {
        $text = trim($text);
        if ($text === '') {
            return '';
        }

        // "wordWord" → "word Word", but preserve acronyms like "CoinSec" or "CCTV".
        $text = preg_replace('/([a-z0-9])([A-Z])/', '$1 $2', $text);
        $text = preg_replace('/([A-Z]{2,})([A-Z][a-z])/', '$1 $2', $text);

        return $text;
    }

    /**
     * Get the full contract text as a single flattened string.
     */
    public function fullText(ClientContract $contract): string
    {
        return implode("\n\n", $this->pages($contract));
    }

    /**
     * Whether the contract uses the standard CoinSec agreement (no custom
     * uploaded PDF), for which the curated personalised copy is rendered.
     */
    protected function isDefaultContract(ClientContract $contract): bool
    {
        $path = trim((string) $contract->contract_file_path);

        return $path === ''
            || $path === ContractPdfService::DEFAULT_CONTRACT_PATH
            || basename($path) === 'coin-contract.pdf';
    }

    /**
     * Resolve the PDF path on the local disk.
     */
    protected function resolveSourcePath(ClientContract $contract): ?string
    {
        $disk = Storage::disk('local');

        foreach ([
            $contract->signed_pdf_path,
            $contract->contract_file_path,
            ContractPdfService::DEFAULT_CONTRACT_PATH,
        ] as $candidate) {
            if ($candidate && $disk->exists($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
