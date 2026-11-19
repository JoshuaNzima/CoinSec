<?php

namespace App\Services;

use App\Models\Setting;

/**
 * The single source of truth for the `marketing.settings` row.
 *
 * The defaults used to live inline in `MarketingSettingController`, which meant
 * anything else that needed a marketing setting - the lead form, whose source
 * dropdown must offer the sources the user configured - had to either duplicate
 * them or guess. Both callers now read from here.
 */
class MarketingSettingService
{
    /** The `settings` key the module's payload is stored under. */
    public const KEY = 'marketing.settings';

    /** The module name recorded alongside the payload. */
    public const MODULE = 'marketing';

    /**
     * Every setting the module understands, with its default.
     *
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            'campaign_default_status' => 'planned',
            'notify_on_new_lead' => false,
            'auto_assign_user_id' => null,
            'lead_sources' => ['referral', 'website', 'email', 'call', 'event', 'other'],
            'social_links' => [
                'facebook' => null,
                'instagram' => null,
                'linkedin' => null,
                'x' => null,
                'youtube' => null,
            ],
            'show_social_on_public' => false,
            'show_social_in_email_footer' => false,
        ];
    }

    /**
     * The stored settings merged over the defaults, so a key added after a row
     * was written still resolves.
     *
     * @return array<string, mixed>
     */
    public static function all(): array
    {
        $row = Setting::where('key', self::KEY)->first();

        return $row && is_array($row->value)
            ? array_merge(self::defaults(), $row->value)
            : self::defaults();
    }

    /**
     * The configured lead sources, trimmed and de-duplicated, never empty.
     *
     * A saved payload with an empty list would leave the lead form with no
     * source to pick, so an empty list falls back to the defaults rather than
     * rendering a dead dropdown.
     *
     * @return string[]
     */
    public static function leadSources(): array
    {
        $configured = self::all()['lead_sources'] ?? [];

        if (!is_array($configured)) {
            return self::defaults()['lead_sources'];
        }

        $cleaned = [];
        foreach ($configured as $source) {
            $value = is_string($source) ? trim($source) : '';
            if ($value !== '' && !in_array($value, $cleaned, true)) {
                $cleaned[] = $value;
            }
        }

        return $cleaned !== [] ? $cleaned : self::defaults()['lead_sources'];
    }
}
