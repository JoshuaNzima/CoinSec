import React, { useCallback, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { safeRoute } from '@/utils/route';
import DownPicker, { type PickerOption } from './DownPicker';
import DownTypeField from './DownTypeField';
import type { DownType, GuardResult, SiteResult } from '../types';
import type { DownsRoutes } from '../downsMeta';

/**
 * The Control Room report form, rendered inside the report dialog.
 *
 * It posts to `control-room.downs.store`, which requires a title and can flag
 * the involved guard in the same submit. The dialog owns closing, so the form
 * takes `onSuccess` rather than reaching for the dialog's state.
 */
export default function ControlRoomReportForm({ routes, onSuccess }: { routes: DownsRoutes; onSuccess: () => void }) {
  const { data, setData, post, processing, reset, errors } = useForm({
    title: '',
    type: 'site_unmanned' as DownType,
    description: '',
    client_id: '',
    client_site_id: '',
    guard_id: '',
    flag_guard: false,
    flag_reason: '',
    flag_details: '',
  });

  const [siteSearch, setSiteSearch] = useState('');
  const [siteResults, setSiteResults] = useState<SiteResult[]>([]);
  const [loadingSites, setLoadingSites] = useState(false);
  const [selectedSiteName, setSelectedSiteName] = useState('');
  const [guardSearch, setGuardSearch] = useState('');
  const [guardResults, setGuardResults] = useState<GuardResult[]>([]);
  const [loadingGuards, setLoadingGuards] = useState(false);
  const [selectedGuardName, setSelectedGuardName] = useState('');

  const loadSites = useCallback(async () => {
    if (!siteSearch.trim()) return;
    setLoadingSites(true);
    try {
      const response = await fetch(`${safeRoute(routes.sitesJson)}?${new URLSearchParams({ search: siteSearch })}`, {
        headers: { Accept: 'application/json' },
      });
      const list = await response.json();
      setSiteResults(Array.isArray(list) ? list : []);
    } catch {
      setSiteResults([]);
    } finally {
      setLoadingSites(false);
    }
  }, [routes.sitesJson, siteSearch]);

  const loadGuards = useCallback(async () => {
    if (!guardSearch.trim()) return;
    setLoadingGuards(true);
    try {
      const response = await fetch(`${safeRoute(routes.guardsSearch)}?${new URLSearchParams({ q: guardSearch })}`, {
        headers: { Accept: 'application/json' },
      });
      const list = await response.json();
      setGuardResults(Array.isArray(list) ? list : []);
    } catch {
      setGuardResults([]);
    } finally {
      setLoadingGuards(false);
    }
  }, [routes.guardsSearch, guardSearch]);

  const siteOptions: PickerOption[] = siteResults.map((site) => ({
    id: site.id,
    primary: site.client_name,
    secondary: site.name,
  }));

  const guardOptions: PickerOption[] = guardResults.map((guard) => ({
    id: guard.id,
    primary: guard.name,
    secondary: guard.employee_id,
  }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    post(safeRoute(routes.store), {
      onSuccess: () => {
        reset();
        setSelectedSiteName('');
        setSelectedGuardName('');
        setSiteResults([]);
        setGuardResults([]);
        onSuccess();
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cr-down-title">Title</Label>
        <Input
          id="cr-down-title"
          type="text"
          value={data.title}
          onChange={(event) => setData('title', event.target.value)}
          required
        />
        {errors.title && <p className="text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
      </div>

      <DownTypeField id="cr-down-type" value={data.type} onChange={(value) => setData('type', value)} />

      <div className="space-y-1.5">
        <Label htmlFor="cr-down-description">Description</Label>
        <Textarea
          id="cr-down-description"
          rows={3}
          value={data.description}
          onChange={(event) => setData('description', event.target.value)}
        />
      </div>

      <DownPicker
        id="cr-down-site"
        label="Link Site"
        placeholder="Search site or client..."
        search={siteSearch}
        onSearchChange={setSiteSearch}
        onSearch={loadSites}
        options={siteOptions}
        loading={loadingSites}
        selectedLabel={selectedSiteName}
        emptyLabel="No sites found"
        onSelect={(option) => {
          setData('client_site_id', String(option.id));
          setSelectedSiteName(`${option.primary} - ${option.secondary ?? ''}`.trim());
          setSiteResults([]);
        }}
      />

      <DownPicker
        id="cr-down-guard"
        label="Link Guard"
        placeholder="Search guard name or ID..."
        search={guardSearch}
        onSearchChange={setGuardSearch}
        onSearch={loadGuards}
        options={guardOptions}
        loading={loadingGuards}
        selectedLabel={selectedGuardName}
        emptyLabel="No guards found"
        onSelect={(option) => {
          setData('guard_id', String(option.id));
          setSelectedGuardName(`${option.primary}${option.secondary ? ` - ${option.secondary}` : ''}`);
          setGuardResults([]);
        }}
      />

      <div className="space-y-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={data.flag_guard}
            onChange={(event) => setData('flag_guard', event.target.checked)}
            className="rounded border-gray-300 dark:border-gray-600"
          />
          Flag involved guard
        </label>

        {data.flag_guard && (
          <div className="space-y-3">
            <Input
              type="text"
              value={data.flag_reason}
              placeholder="Flag reason"
              onChange={(event) => setData('flag_reason', event.target.value)}
            />
            {errors.flag_reason && <p className="text-xs text-red-600 dark:text-red-400">{errors.flag_reason}</p>}
            <Textarea
              rows={2}
              value={data.flag_details}
              placeholder="Additional details"
              onChange={(event) => setData('flag_details', event.target.value)}
            />
          </div>
        )}
      </div>

      <Button type="submit" disabled={processing} className="w-full">
        {processing ? 'Reporting...' : 'Report Down'}
      </Button>
    </form>
  );
}
