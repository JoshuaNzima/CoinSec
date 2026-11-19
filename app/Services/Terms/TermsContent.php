<?php

namespace App\Services\Terms;

use App\Models\ControlRoomSetting;

/**
 * The Terms of Use content shown on the public /terms page.
 *
 * The body is admin-editable so a policy change never requires a deploy:
 * operations store `terms_body` (a JSON array of `{heading, paragraphs}`
 * sections) and `terms_version` in the control room settings. When either is
 * absent the built-in default below is used, so the page always renders.
 *
 * `terms_version` is also what the first-visit consent record stores, letting
 * us re-prompt a visitor after the terms materially change.
 */
class TermsContent
{
    /** Bump when the built-in default text changes. */
    public const DEFAULT_VERSION = '1.0';

    /**
     * Resolve the terms body, version and last-updated label.
     *
     * @return array{version: string, updated_at: string|null, sections: array<int, array{heading: string, paragraphs: array<int, string>}>}
     */
    public function resolve(): array
    {
        $storedSections = $this->setting('terms_body');
        $version = $this->setting('terms_version');
        $updatedAt = $this->setting('terms_updated_at');

        $sections = is_array($storedSections) && !empty($storedSections)
            ? $this->normaliseSections($storedSections)
            : $this->defaultSections();

        return [
            'version' => is_string($version) && $version !== '' ? $version : self::DEFAULT_VERSION,
            'updated_at' => is_string($updatedAt) && $updatedAt !== '' ? $updatedAt : null,
            'sections' => $sections,
        ];
    }

    /**
     * Read and JSON-decode a control-room setting (the column is already
     * `json`-cast, so the value may be an array, string or null).
     */
    private function setting(string $key): mixed
    {
        $value = ControlRoomSetting::where('key', $key)->value('value');

        if (is_string($value)) {
            $decoded = json_decode($value, true);
            return $decoded ?? $value;
        }

        return $value;
    }

    /**
     * Coerce a stored body into the `{heading, paragraphs[]}` shape the page
     * renders, tolerating a single `body` string in place of the paragraphs
     * array so an admin can enter either.
     *
     * @param  array<int, mixed>  $sections
     * @return array<int, array{heading: string, paragraphs: array<int, string>}>
     */
    private function normaliseSections(array $sections): array
    {
        $normalised = [];

        foreach ($sections as $section) {
            if (!is_array($section)) {
                continue;
            }

            $heading = trim((string) ($section['heading'] ?? ''));
            if ($heading === '') {
                continue;
            }

            $paragraphs = $section['paragraphs'] ?? $section['body'] ?? [];
            if (is_string($paragraphs)) {
                $paragraphs = [$paragraphs];
            }

            $paragraphs = array_values(array_filter(
                array_map(fn ($p) => trim((string) $p), (array) $paragraphs),
                fn (string $p) => $p !== '',
            ));

            $normalised[] = [
                'heading' => $heading,
                'paragraphs' => $paragraphs,
            ];
        }

        return $normalised;
    }

    /**
     * The built-in Terms of Use, used until operations publish their own.
     *
     * @return array<int, array{heading: string, paragraphs: array<int, string>}>
     */
    private function defaultSections(): array
    {
        return [
            [
                'heading' => '1. Acceptance of These Terms',
                'paragraphs' => [
                    'These Terms of Use govern your access to and use of the Coin Security website and client portal (the "Services"). By browsing our website, submitting an enquiry, or signing in to the client portal, you confirm that you have read, understood and agree to be bound by these Terms.',
                    'If you are entering into these Terms on behalf of a company or other legal entity, you confirm that you have authority to bind that entity, and "you" refers to that entity.',
                    'If you do not agree with any part of these Terms, please do not use the Services.',
                ],
            ],
            [
                'heading' => '2. Our Services',
                'paragraphs' => [
                    'Coin Security provides professional security services, including manned guarding, mobile patrols, CCTV monitoring, event security, risk consulting and integrated security systems, across Malawi.',
                    'Individual engagements are governed by a signed Security Services Agreement between Coin Security and the client. Where these Terms conflict with a signed agreement, the signed agreement prevails for that engagement.',
                ],
            ],
            [
                'heading' => '3. Client Responsibilities',
                'paragraphs' => [
                    'You agree to provide accurate, current and complete information when requesting services and to keep that information up to date.',
                    'You are responsible for maintaining the confidentiality of your client portal credentials and for all activity that occurs under your account. Notify us immediately of any unauthorised use.',
                    'You agree to provide safe access to your premises and to disclose known site hazards so our personnel can operate safely and effectively.',
                ],
            ],
            [
                'heading' => '4. Fees, Invoicing and Payment',
                'paragraphs' => [
                    'Fees for services are set out in your signed agreement or quotation. Unless agreed otherwise, invoices are issued monthly and are payable within the period stated on the invoice.',
                    'Late or unpaid amounts may result in suspension of services and may attract interest or recovery costs where permitted by law.',
                    'All amounts are stated in Malawian Kwacha (MWK) unless otherwise agreed in writing.',
                ],
            ],
            [
                'heading' => '5. Contract Term, Renewal and Termination',
                'paragraphs' => [
                    'Unless stated otherwise in your agreement, contracts run for an initial term of one (1) year from the date of signing and renew automatically for successive terms of the same length.',
                    'Either party may terminate a contract by giving at least thirty (30) days\' written notice before the end of the current term. Notice must be given in writing to the other party.',
                    'We may suspend or terminate the Services immediately where there is a serious breach of these Terms, non-payment, or a risk to the safety of our personnel.',
                ],
            ],
            [
                'heading' => '6. Limitation of Liability',
                'paragraphs' => [
                    'Coin Security provides its services with reasonable skill and care. However, no security service can guarantee that a loss, theft, or incident will not occur.',
                    'To the fullest extent permitted by law, Coin Security is not liable for indirect or consequential losses, loss of profit, or loss of business opportunity arising from the Services.',
                    'Nothing in these Terms excludes or limits liability that cannot lawfully be excluded, including liability for fraud or for death or personal injury caused by negligence.',
                ],
            ],
            [
                'heading' => '7. Confidentiality and Data Protection',
                'paragraphs' => [
                    'We treat information you share with us as confidential and use it only to deliver and improve the Services, to meet our legal and regulatory obligations, and to communicate with you.',
                    'We do not sell your personal information. We may share it with our employees, vetted subcontractors and service providers who need it to perform the Services, and with authorities where we are legally required to do so.',
                    'Our handling of personal information is described in more detail in our Privacy Policy, which forms part of these Terms.',
                ],
            ],
            [
                'heading' => '8. Cookies and Similar Technologies',
                'paragraphs' => [
                    'Our website uses cookies and similar technologies. Essential cookies are required for the site to function and for secure sign-in, and cannot be switched off.',
                    'Analytics and marketing cookies are optional. We set these only after you give consent, and you can change or withdraw your choice at any time using the cookie settings link in the site footer.',
                ],
            ],
            [
                'heading' => '9. Intellectual Property',
                'paragraphs' => [
                    'All content on this website, including text, graphics, logos and software, is owned by or licensed to Coin Security and is protected by applicable intellectual property laws.',
                    'You may not copy, reproduce, distribute or create derivative works from our content without our prior written permission, except as necessary to use the Services.',
                ],
            ],
            [
                'heading' => '10. Governing Law',
                'paragraphs' => [
                    'These Terms are governed by the laws of the Republic of Malawi. Any dispute arising from them is subject to the exclusive jurisdiction of the courts of Malawi.',
                ],
            ],
            [
                'heading' => '11. Changes to These Terms',
                'paragraphs' => [
                    'We may update these Terms from time to time to reflect changes in our services, technology, or legal requirements. The current version and its effective date are shown at the top of this page.',
                    'Where a change materially affects your rights, we will ask you to review and accept the updated Terms again.',
                ],
            ],
        ];
    }
}
