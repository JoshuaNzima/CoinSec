<?php

namespace App\Services\Contract;

/**
 * Typographic role of a single laid-out contract line.
 *
 * Owns the geometry (line advance, gap above the line) and the FPDF font
 * metrics for the role, so the layout engine measures text with exactly the
 * font the renderer draws it in — a paragraph can never be judged to fit in a
 * size it is not rendered at.
 */
enum ContractLineStyle: string
{
    /** "SECTION A" marker line. */
    case SectionMarker = 'section_marker';

    /** Title line belonging to a section ("DEFINITIONS:", "PAYMENT:"). */
    case SectionTitle = 'section_title';

    /** Mid-document heading ("SCOPE AND PERFORMANCE OF SERVICES:"). */
    case Heading = 'heading';

    /** Ordinary agreement clause text. */
    case Body = 'body';

    /** "For, Coin Security Services." party line above a sign-space. */
    case SignatureParty = 'signature_party';

    /** The underscore run a signature is drawn onto. */
    case SignatureSpace = 'signature_space';

    /** Small caption under a sign-space (name, designation, date). */
    case SignatureLabel = 'signature_label';

    /** Vertical advance (mm) consumed by one line of this style. */
    public function lineAdvance(): float
    {
        return match ($this) {
            self::SectionMarker => 6.2,
            self::SectionTitle => 5.4,
            self::Heading => 5.6,
            self::SignatureParty => 5.2,
            self::SignatureLabel => 4.7,
            default => 5.0,
        };
    }

    /**
     * Gap (mm) inserted above the first line of an element of this style.
     * Collapsed when the line lands at the top of a page.
     */
    public function spaceBefore(): float
    {
        return match ($this) {
            self::SectionMarker, self::Heading => 7.0,
            self::Body => 3.0,
            self::SignatureParty => 2.0,
            default => 0.0,
        };
    }

    public function fontFamily(): string
    {
        return 'Helvetica';
    }

    /**
     * Only the heading roles are bold; clauses and every line inside the
     * signature block stay in the regular weight they carried before.
     */
    public function fontStyle(): string
    {
        return match ($this) {
            self::SectionMarker, self::SectionTitle, self::Heading => 'B',
            default => '',
        };
    }

    public function fontSize(): float
    {
        return match ($this) {
            self::SectionMarker => 12.0,
            self::SectionTitle, self::Heading => 11.0,
            self::SignatureLabel => 9.5,
            default => 10.0,
        };
    }

    /** Headings must never be left dangling at the foot of a page. */
    public function isHeading(): bool
    {
        return match ($this) {
            self::SectionMarker, self::SectionTitle, self::Heading => true,
            default => false,
        };
    }
}
