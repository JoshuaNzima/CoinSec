<?php

namespace App\Services\Contract;

/**
 * Converts UTF-8 contract text into the CP1252-safe subset FPDF's core fonts
 * can render.
 *
 * Every string is funnelled through here before it is measured or drawn, so a
 * line that the layout believes fits always fits when it is rendered: curly
 * quotes and em dashes become shorter equivalents, and stray characters that
 * CP1252 cannot express are transliterated or dropped.
 */
final class ContractTextEncoding
{
    /** @var array<string, string> */
    private const REPLACEMENTS = [
        '—' => '-',
        '–' => '-',
        '’' => "'",
        '‘' => "'",
        '“' => '"',
        '”' => '"',
        '…' => '...',
        '£' => 'GBP ',
        "\u{00A0}" => ' ',
        "\u{2011}" => '-',
    ];

    public static function toPdfText(?string $text): string
    {
        if ($text === null || $text === '') {
            return '';
        }

        $converted = strtr($text, self::REPLACEMENTS);

        if (function_exists('iconv')) {
            $transliterated = @iconv('UTF-8', 'CP1252//TRANSLIT//IGNORE', $converted);

            if ($transliterated !== false) {
                $converted = $transliterated;
            }
        }

        return $converted;
    }
}
