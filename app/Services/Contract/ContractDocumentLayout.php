<?php

namespace App\Services\Contract;

use setasign\Fpdi\Fpdi;

/**
 * Flows the typed contract elements onto physical A4 pages.
 *
 * Pages are broken only where the document forces one:
 *
 *  - sections and headings flow with the text they introduce (a heading that
 *    would be left alone at the foot of a page moves to the next one);
 *  - a paragraph is kept whole whenever it fits, and only a clause longer than
 *    a full page is allowed to run across a break;
 *  - the signature block always opens a fresh sheet so both parties sign one
 *    clean page.
 *
 * Text is wrapped with the same FPDF instance that draws it, so a paragraph is
 * never judged to fit in a width or font it is not rendered at.
 */
final class ContractDocumentLayout
{
    /** A4 portrait page (mm). */
    public const PAGE_WIDTH = 210.0;
    public const PAGE_HEIGHT = 297.0;

    /**
     * Content box (mm). The top matches the header band the renderer draws and
     * the bottom stops clear of the footer rule, so the geometry computed here
     * is exactly what lands on the page.
     */
    public const MARGIN_X = 18.0;
    public const CONTENT_TOP = 24.0;
    public const CONTENT_BOTTOM = 20.0;
    public const CONTENT_WIDTH = self::PAGE_WIDTH - (self::MARGIN_X * 2);

    /** Clear space (mm) reserved above a sign-space line for the signature. */
    private const SIGNATURE_CLEARANCE = 9.0;

    /** Text (mm) that must follow a heading on the same page. */
    private const HEADING_COMPANION = 11.0;

    /** Gap (mm) between the two parties' signature blocks. */
    private const SIGNATURE_PARTY_GAP = 5.0;

    private const SIGN_SPACE_MIN_UNDERSCORES = 10;
    private const SIGN_SPACE_RATIO = 0.7;

    /** @var array<int, array{items: array<int, array{text: string, style: ContractLineStyle, y: float, advance: float}>, signSlots: array<string, array{y: float, centerX: float}>}> */
    private array $pages = [];

    private int $currentPage = -1;

    private float $cursorY = self::CONTENT_TOP;

    public function __construct(private readonly Fpdi $pdf)
    {
    }

    /**
     * Lay the elements out into pages.
     *
     * @param array<int, array{kind: string, title?: string, lines: array<int, string>}> $elements
     * @return array<int, array{items: array<int, array{text: string, style: ContractLineStyle, y: float, advance: float}>, signSlots: array<string, array{y: float, centerX: float}>}>
     */
    public function paginate(array $elements): array
    {
        $this->pages = [];
        $this->startPage();

        foreach ($elements as $element) {
            // The signature block carries its own line styling (party lines,
            // sign-space runs, captions) and is placed separately so both
            // parties always sign one clean page.
            if ($element['kind'] === 'signature') {
                $this->placeSignatureBlock($element);
                continue;
            }

            $lines = $this->wrapElement($element);

            if ($lines === []) {
                continue;
            }

            // A clause taller than a whole page is the only text allowed to
            // split between pages; everything else moves as one piece.
            if ($this->elementHeight($lines) > $this->capacity()) {
                $this->flowLines($lines);
                continue;
            }

            $this->placeElement($element, $lines);
        }

        return $this->pages;
    }

    /**
     * @param array{kind: string, title?: string, lines: array<int, string>} $element
     * @param array<int, array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}> $lines
     */
    private function placeElement(array $element, array $lines): void
    {
        $required = $this->elementHeight($lines);

        if ($this->isHeadingElement($element)) {
            $required += self::HEADING_COMPANION;
        }

        if (!$this->pageIsEmpty() && $required > $this->remaining()) {
            $this->breakPage();
        }

        foreach ($lines as $line) {
            if (!$this->hasRoom($line)) {
                $this->breakPage();
            }

            $this->placeLine($line);
        }
    }

    /**
     * @param array<int, array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}> $lines
     */
    private function flowLines(array $lines): void
    {
        foreach ($lines as $line) {
            if (!$this->hasRoom($line)) {
                $this->breakPage();
            }

            $this->placeLine($line);
        }
    }

    /**
     * @param array{kind: string, title?: string, lines: array<int, string>} $element
     */
    private function placeSignatureBlock(array $element): void
    {
        if (!$this->pageIsEmpty()) {
            $this->startPage();
        }

        if (isset($element['title'])) {
            $this->placeLine($this->makeLine($element['title'], ContractLineStyle::SectionMarker));
            $this->cursorY += self::SIGNATURE_PARTY_GAP;
        }

        $previousLine = '';

        foreach ($element['lines'] as $rawLine) {
            $text = trim($rawLine);

            if ($text === '') {
                $this->cursorY += self::SIGNATURE_PARTY_GAP;
                continue;
            }

            $style = $this->signatureStyle($text);
            $opensSignSpace = $this->isSignSpaceLine($text) && str_starts_with($previousLine, 'For,');

            // Leave room above the line so the signature image rests on the
            // underscores without covering the party line above them.
            if ($opensSignSpace) {
                $this->reserveSignatureRoom($style);
            }

            $wrappedLines = $this->wrapText($text, $style);
            $drawnAt = null;

            foreach ($wrappedLines as $wrapped) {
                $line = $this->makeLine($wrapped, $style);

                if (!$this->hasRoom($line)) {
                    $this->breakPage();
                }

                $drawnAt ??= $this->placeLine($line);
            }

            if ($opensSignSpace && $drawnAt !== null) {
                $this->captureSignSlot($previousLine, $wrappedLines[0] ?? $text, $drawnAt);
            }

            $previousLine = $text;
        }
    }

    private function reserveSignatureRoom(ContractLineStyle $style): void
    {
        if (self::SIGNATURE_CLEARANCE + $style->lineAdvance() <= $this->remaining()) {
            $this->cursorY += self::SIGNATURE_CLEARANCE;

            return;
        }

        $this->breakPage();
    }

    private function captureSignSlot(string $partyLine, string $signSpaceText, float $drawnAt): void
    {
        $this->applyFont(ContractLineStyle::SignatureSpace);

        $key = stripos($partyLine, 'Coin Security') !== false ? 'coinsec' : 'client';

        $this->pages[$this->currentPage]['signSlots'][$key] = [
            'y' => $drawnAt,
            'centerX' => self::MARGIN_X + ($this->pdf->GetStringWidth($signSpaceText) / 2),
        ];
    }

    private function signatureStyle(string $text): ContractLineStyle
    {
        if ($this->isSignSpaceLine($text)) {
            return ContractLineStyle::SignatureSpace;
        }

        if (str_starts_with($text, 'For,')) {
            return ContractLineStyle::SignatureParty;
        }

        return ContractLineStyle::SignatureLabel;
    }

    private function isSignSpaceLine(string $text): bool
    {
        $trimmed = trim($text);

        if ($trimmed === '') {
            return false;
        }

        $underscores = substr_count($trimmed, '_');

        return $underscores >= self::SIGN_SPACE_MIN_UNDERSCORES
            && ($underscores / strlen($trimmed)) > self::SIGN_SPACE_RATIO;
    }

    /**
     * @param array{kind: string, title?: string, lines: array<int, string>} $element
     * @return array<int, array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}>
     */
    private function wrapElement(array $element): array
    {
        $lines = [];

        if (isset($element['title'])) {
            $lines[] = $this->makeLine($element['title'], ContractLineStyle::SectionMarker);
        }

        foreach ($element['lines'] as $index => $text) {
            $style = $this->styleFor($element, $index);

            foreach ($this->wrapText($text, $style) as $wrapped) {
                $lines[] = $this->makeLine($wrapped, $style);
            }
        }

        if ($lines !== []) {
            $lines[0]['spaceBefore'] = $lines[0]['style']->spaceBefore();
        }

        return $lines;
    }

    /**
     * @param array{kind: string} $element
     */
    private function styleFor(array $element, int $lineIndex): ContractLineStyle
    {
        return match ($element['kind']) {
            'section' => $lineIndex === 0 ? ContractLineStyle::SectionMarker : ContractLineStyle::SectionTitle,
            'heading' => ContractLineStyle::Heading,
            default => ContractLineStyle::Body,
        };
    }

    /**
     * @return array<int, string>
     */
    private function wrapText(string $text, ContractLineStyle $style): array
    {
        $text = trim($text);

        if ($text === '') {
            return [''];
        }

        $this->applyFont($style);

        $lines = [];
        $current = '';

        foreach (preg_split('/\s+/', $text) ?: [] as $word) {
            $candidate = $current === '' ? $word : $current . ' ' . $word;

            // Break on word boundaries only; an over-long single word is left
            // whole rather than cut in half.
            if ($current === '' || $this->pdf->GetStringWidth($candidate) <= self::CONTENT_WIDTH) {
                $current = $candidate;
                continue;
            }

            $lines[] = $current;
            $current = $word;
        }

        if ($current !== '') {
            $lines[] = $current;
        }

        return $lines;
    }

    /**
     * @return array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}
     */
    private function makeLine(string $text, ContractLineStyle $style): array
    {
        return [
            'text' => $text,
            'style' => $style,
            'advance' => $style->lineAdvance(),
            'spaceBefore' => 0.0,
        ];
    }

    /**
     * @param array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float} $line
     */
    private function placeLine(array $line): float
    {
        if (!$this->pageIsEmpty()) {
            $this->cursorY += $line['spaceBefore'];
        }

        $drawnAt = $this->cursorY;

        $this->pages[$this->currentPage]['items'][] = [
            'text' => $line['text'],
            'style' => $line['style'],
            'y' => $drawnAt,
            'advance' => $line['advance'],
        ];

        $this->cursorY = $drawnAt + $line['advance'];

        return $drawnAt;
    }

    /**
     * @param array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float} $line
     */
    private function hasRoom(array $line): bool
    {
        if ($this->pageIsEmpty()) {
            return true;
        }

        return $line['spaceBefore'] + $line['advance'] <= $this->remaining();
    }

    /**
     * @param array<int, array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}> $lines
     */
    private function elementHeight(array $lines): float
    {
        $height = 0.0;

        foreach ($lines as $line) {
            $height += $line['spaceBefore'] + $line['advance'];
        }

        return $height;
    }

    /**
     * @param array{kind: string} $element
     */
    private function isHeadingElement(array $element): bool
    {
        return $element['kind'] === 'section' || $element['kind'] === 'heading';
    }

    /**
     * Break to a fresh page, carrying with it any heading run stranded at the
     * foot of the current page.
     *
     * A heading that fits is placed even when the clause it introduces is kept
     * whole on the next page, which would leave the heading alone overleaf.
     * Taking the trailing heading run back off the page and re-emitting it at
     * the top of the new one keeps every heading with the text it introduces.
     *
     * A page holding nothing but that heading run is dropped, never left
     * behind: it would print a sheet of header and footer around a lone
     * heading, which is the very thing this pass exists to prevent.
     */
    private function breakPage(): void
    {
        $stranded = $this->takeTrailingHeadings();

        if ($this->pageIsEmpty() && $this->pages[$this->currentPage]['signSlots'] === []) {
            array_pop($this->pages);
            $this->currentPage = count($this->pages) - 1;
        }

        $this->startPage();

        // Emitted flush: the run fitted on a page before it was taken back, so
        // its lines alone always fit a fresh sheet, and the line that forced the
        // break lands directly beneath them.
        foreach ($stranded as $heading) {
            $this->placeLine($heading);
        }
    }

    /**
     * Strip and return the heading lines sitting at the foot of the current
     * page — empty when the page ends with body text. A page holding nothing
     * but headings yields every one of them, leaving it empty for breakPage()
     * to drop.
     *
     * @return array<int, array{text: string, style: ContractLineStyle, advance: float, spaceBefore: float}>
     */
    private function takeTrailingHeadings(): array
    {
        if ($this->pageIsEmpty()) {
            return [];
        }

        $items = $this->pages[$this->currentPage]['items'];
        $firstHeading = count($items);

        while ($firstHeading > 0 && $items[$firstHeading - 1]['style']->isHeading()) {
            $firstHeading--;
        }

        // Page ends with body text — nothing is stranded.
        if ($firstHeading === count($items)) {
            return [];
        }

        $kept = array_slice($items, 0, $firstHeading);
        $this->pages[$this->currentPage]['items'] = $kept;

        $lastKept = $kept === [] ? null : $kept[count($kept) - 1];
        $this->cursorY = $lastKept === null
            ? self::CONTENT_TOP
            : $lastKept['y'] + $lastKept['advance'];

        return array_map(
            static fn (array $item): array => [
                'text' => $item['text'],
                'style' => $item['style'],
                'advance' => $item['advance'],
                'spaceBefore' => 0.0,
            ],
            array_slice($items, $firstHeading)
        );
    }

    private function startPage(): void
    {
        $this->pages[] = ['items' => [], 'signSlots' => []];
        $this->currentPage = count($this->pages) - 1;
        $this->cursorY = self::CONTENT_TOP;
    }

    private function pageIsEmpty(): bool
    {
        return $this->pages[$this->currentPage]['items'] === [];
    }

    private function capacity(): float
    {
        return self::PAGE_HEIGHT - self::CONTENT_BOTTOM - self::CONTENT_TOP;
    }

    private function remaining(): float
    {
        return self::PAGE_HEIGHT - self::CONTENT_BOTTOM - $this->cursorY;
    }

    private function applyFont(ContractLineStyle $style): void
    {
        $this->pdf->SetFont($style->fontFamily(), $style->fontStyle(), $style->fontSize());
    }
}
