<?php

namespace App\Services\Contract;

/**
 * Turns the curated agreement template into a flat list of typed elements —
 * sections, headings, paragraphs and the signature block — ready for layout.
 *
 * Classification runs on the template text *before* token substitution, so a
 * client name (or any other filled value) can never be mistaken for a section
 * heading. Substitution and CP1252 encoding happen afterwards, which means the
 * layout measures exactly the characters the PDF will carry.
 */
final class ContractDocumentParser
{
    /** "SECTION A" … "SECTION J" marker line. */
    private const SECTION_PATTERN = '/^SECTION\s+[A-Z]\b/i';

    /** A "For, …" party line opening a signature block. */
    private const SIGNATURE_PREFIX = 'For,';

    /** Removes {{tokens}} and every non-letter so only letters are case-tested. */
    private const LETTERS_ONLY_PATTERN = '/\{\{[a-z_]+\}\}|[^A-Za-z]/';

    /**
     * @param array<int, string> $templatePages curated template pages (content only)
     * @param array<string, string> $values token → value substitutions
     * @return array<int, array{kind: string, title?: string, lines: array<int, string>}>
     */
    public function parse(array $templatePages, array $values): array
    {
        $blocks = $this->blocks($templatePages);

        $elements = [];

        for ($index = 0, $count = count($blocks); $index < $count; $index++) {
            $block = $blocks[$index];
            $firstLine = trim($block[0]);

            if (preg_match(self::SECTION_PATTERN, $firstLine) === 1) {
                // A section written as the bare marker absorbs the title lines
                // that follow it as their own blocks.
                while (count($block) === 1 && isset($blocks[$index + 1]) && $this->isTitleBlock($blocks[$index + 1])) {
                    $block = array_merge($block, $blocks[++$index]);
                }

                $elements[] = ['kind' => 'section', 'lines' => $block];
                continue;
            }

            if (str_starts_with($firstLine, self::SIGNATURE_PREFIX)) {
                // CoinSec's and the client's blocks are contiguous: merge them
                // into one element so both parties sign the same sheet.
                while (isset($blocks[$index + 1]) && str_starts_with(trim($blocks[$index + 1][0]), self::SIGNATURE_PREFIX)) {
                    $block = array_merge($block, [''], $blocks[++$index]);
                }

                $elements[] = [
                    'kind' => 'signature',
                    'title' => 'SIGNATURES',
                    'lines' => $block,
                ];
                continue;
            }

            $elements[] = [
                'kind' => $this->isTitleBlock($block) ? 'heading' : 'paragraph',
                'lines' => $block,
            ];
        }

        return $this->fill($elements, $values);
    }

    /**
     * Split the pages into blocks (blank-line separated) while keeping the
     * hard line breaks inside a block, and treating a page edge as a break.
     *
     * @param array<int, string> $pages
     * @return array<int, array<int, string>>
     */
    private function blocks(array $pages): array
    {
        $blocks = [];
        $current = [];

        foreach ($pages as $page) {
            foreach (preg_split('/\r\n|\r|\n/', $page) ?: [] as $rawLine) {
                $line = rtrim($rawLine);

                if (trim($line) === '') {
                    if ($current !== []) {
                        $blocks[] = $current;
                        $current = [];
                    }
                    continue;
                }

                $current[] = $line;
            }

            if ($current !== []) {
                $blocks[] = $current;
                $current = [];
            }
        }

        return $blocks;
    }

    /**
     * @param array<int, string> $block
     */
    private function isTitleBlock(array $block): bool
    {
        foreach ($block as $line) {
            if (!$this->isTitleLine($line)) {
                return false;
            }
        }

        return true;
    }

    /**
     * A title line is all upper-case once template tokens are set aside, e.g.
     * "COIN SECURITY SERVICES AND {{client_name}} AGREE …" or "SCOPE AND
     * PERFORMANCE OF SERVICES:".
     */
    private function isTitleLine(string $line): bool
    {
        $letters = preg_replace(self::LETTERS_ONLY_PATTERN, '', trim($line)) ?? '';

        if (mb_strlen($letters) < 4) {
            return false;
        }

        return $letters === mb_strtoupper($letters);
    }

    /**
     * Substitute tokens and encode every line for FPDF.
     *
     * @param array<int, array{kind: string, title?: string, lines: array<int, string>}> $elements
     * @param array<string, string> $values
     * @return array<int, array{kind: string, title?: string, lines: array<int, string>}>
     */
    private function fill(array $elements, array $values): array
    {
        return array_map(function (array $element) use ($values): array {
            $element['lines'] = array_map(
                static fn (string $line): string => trim(ContractTextEncoding::toPdfText(strtr($line, $values))),
                $element['lines']
            );

            if (isset($element['title'])) {
                $element['title'] = ContractTextEncoding::toPdfText($element['title']);
            }

            return $element;
        }, $elements);
    }
}
