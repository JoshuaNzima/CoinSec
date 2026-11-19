import React, { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Checkbox } from '@/Components/ui/checkbox';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import type { PageProps, User } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Module settings for Marketing.
 *
 * The lead sources saved here are the sources the lead form offers, so this
 * page and the pipeline read one list rather than two that drift. The form data
 * mirrors the request payload exactly - conversions between a control's string
 * and the stored value happen at the control, not in a transform.
 */

/** A social link as the form holds it: `null` means "not set". */
interface SocialLinks {
  facebook: string | null;
  instagram: string | null;
  linkedin: string | null;
  x: string | null;
  youtube: string | null;
}

interface StoredSettings {
  campaign_default_status: string;
  notify_on_new_lead: boolean;
  auto_assign_user_id: number | null;
  lead_sources: string[];
  social_links?: Partial<SocialLinks>;
  show_social_on_public: boolean;
  show_social_in_email_footer: boolean;
}

interface MarketingSettingsProps {
  settings: StoredSettings;
  options: { channels: string[]; statuses: string[]; lead_sources: string[] };
  users: Pick<User, 'id' | 'name'>[];
}

type Props = PageProps & MarketingSettingsProps;

/** Sentinel for "no one", because the native select cannot carry `''`. */
const NO_USER = '__none__';

const SOCIAL_FIELDS: Array<{ key: keyof SocialLinks; label: string; placeholder: string }> = [
  { key: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/your-page' },
  { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/your-handle' },
  { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/company/your-company' },
  { key: 'x', label: 'X (Twitter) URL', placeholder: 'https://x.com/your-handle' },
  { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@your-channel' },
];

/** `a, b , ,c` -> `['a','b','c']`. */
function parseSources(value: string): string[] {
  return value
    .split(',')
    .map((source) => source.trim())
    .filter(Boolean);
}

export default function MarketingSettings() {
  const { auth, settings, options, users } = usePage<Props>().props;

  const { data, setData, post, processing, errors, recentlySuccessful } = useForm({
    campaign_default_status: settings.campaign_default_status || options.statuses[0] || 'planned',
    notify_on_new_lead: Boolean(settings.notify_on_new_lead),
    auto_assign_user_id: settings.auto_assign_user_id,
    lead_sources: settings.lead_sources || [],
    social_links: {
      facebook: settings.social_links?.facebook ?? null,
      instagram: settings.social_links?.instagram ?? null,
      linkedin: settings.social_links?.linkedin ?? null,
      x: settings.social_links?.x ?? null,
      youtube: settings.social_links?.youtube ?? null,
    },
    show_social_on_public: Boolean(settings.show_social_on_public),
    show_social_in_email_footer: Boolean(settings.show_social_in_email_footer),
  });

  // The comma-separated box needs its own buffer: deriving it from the parsed
  // array would delete the trailing comma the moment it is typed.
  const [sourcesText, setSourcesText] = useState((settings.lead_sources || []).join(', '));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    post(safeRoute('admin.marketing.settings.update'), { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Marketing Settings" user={auth.user}>
      <Head title="Marketing Settings" />

      {/* Narrow measure: this page is one form column (design contract 2.1.1a). */}
      <PageContainer className="mx-auto max-w-4xl">
        <PageHeader
          title="Marketing settings"
          description="Defaults, lead sources and the social channels shown publicly."
        />

        <PushNotificationSettings />

        <form onSubmit={submit} className="space-y-4 sm:space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="SlidersHorizontal" size={20} className="text-coin-500" />
                Defaults
              </CardTitle>
              <CardDescription>Applied to new campaigns and incoming leads.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-campaign-status">Campaign default status</Label>
                <Select
                  value={data.campaign_default_status}
                  onValueChange={(value) => setData('campaign_default_status', value)}
                >
                  <SelectTrigger id="settings-campaign-status" />
                  <SelectContent>
                    {options.statuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.campaign_default_status ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.campaign_default_status}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-auto-assign">Auto-assign new leads to</Label>
                <Select
                  value={data.auto_assign_user_id === null ? NO_USER : String(data.auto_assign_user_id)}
                  onValueChange={(value) => setData('auto_assign_user_id', value === NO_USER ? null : Number(value))}
                >
                  <SelectTrigger id="settings-auto-assign" />
                  <SelectContent>
                    <SelectItem value={NO_USER}>No one</SelectItem>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={String(user.id)}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.auto_assign_user_id ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.auto_assign_user_id}</p>
                ) : null}
              </div>

              <div className="flex items-center gap-2 sm:col-span-2">
                <Checkbox
                  id="settings-notify"
                  checked={data.notify_on_new_lead}
                  onCheckedChange={(checked) => setData('notify_on_new_lead', checked)}
                />
                <Label htmlFor="settings-notify" className="font-normal">
                  Notify me when a new lead is captured
                </Label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Radio" size={20} className="text-coin-500" />
                Lead sources
              </CardTitle>
              <CardDescription>
                These are the sources the lead form offers. Keep them to the ones the team actually uses, because the
                automatic lead score weights each source.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                <Label htmlFor="settings-lead-sources">Sources, comma separated</Label>
                <Input
                  id="settings-lead-sources"
                  value={sourcesText}
                  onChange={(event) => {
                    setSourcesText(event.target.value);
                    setData('lead_sources', parseSources(event.target.value));
                  }}
                  placeholder="referral, website, email, call, event, other"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Leaving this empty falls back to the standard list rather than hiding the field on the lead form.
                </p>
                {errors.lead_sources ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.lead_sources}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Share2" size={20} className="text-coin-500" />
                Social media
              </CardTitle>
              <CardDescription>Where the business can be found, and whether to show it.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {SOCIAL_FIELDS.map((field) => (
                  <div key={field.key} className={`space-y-1.5 ${field.key === 'youtube' ? 'sm:col-span-2' : ''}`}>
                    <Label htmlFor={`settings-social-${field.key}`}>{field.label}</Label>
                    <Input
                      id={`settings-social-${field.key}`}
                      value={data.social_links[field.key] ?? ''}
                      onChange={(event) =>
                        setData('social_links', { ...data.social_links, [field.key]: event.target.value || null })
                      }
                      placeholder={field.placeholder}
                    />
                    {errors[`social_links.${field.key}`] ? (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors[`social_links.${field.key}`]}</p>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="settings-show-public"
                    checked={data.show_social_on_public}
                    onCheckedChange={(checked) => setData('show_social_on_public', checked)}
                  />
                  <Label htmlFor="settings-show-public" className="font-normal">
                    Show on the public site footer
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="settings-show-email"
                    checked={data.show_social_in_email_footer}
                    onCheckedChange={(checked) => setData('show_social_in_email_footer', checked)}
                  />
                  <Label htmlFor="settings-show-email" className="font-normal">
                    Show in email footers
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3">
            {recentlySuccessful ? (
              <span className="text-sm text-emerald-700 dark:text-emerald-300">Settings saved.</span>
            ) : null}
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : 'Save settings'}
            </Button>
          </div>
        </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
