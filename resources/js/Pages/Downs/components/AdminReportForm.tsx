import React, { useCallback, useState } from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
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
 * The Admin report form, embedded in the left column of the Admin list.
 *
 * It links an optional site and an optional guard through the two Admin search
 * endpoints, then posts to `admin.downs.store`. The form is the same shape as
 * the Control Room dialog's; the difference is that this one is a page region
 * rather than a dialog body, so it renders its own submit button.
 */
export default function AdminReportForm({ routes }: { routes: DownsRoutes }) {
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
    setLoadingSites(true);
    try {
      const params = new URLSearchParams();
      if (siteSearch) params.set('search', siteSearch);
      const query = params.toString();
      const url = safeRoute(routes.sitesJson);
      const response = await fetch(query ? `${url}?${query}` : url, { headers: { Accept: 'application/json' } });
      const list = await response.json();
      setSiteResults(Array.isArray(list) ? list : []);
    } catch {
      setSiteResults([]);
    } finally {
      setLoadingSites(false);
    }
  }, [routes.sitesJson, siteSearch]);

  const loadGuards = useCallback(async () => {
    setLoadingGuards(true);
    try {
      const params = new URLSearchParams();
      if (guardSearch) params.set('q', guardSearch);
      const query = params.toString();
      const url = safeRoute(routes.guardsSearch);
      const response = await fetch(query ? `${url}?${query}` : url, { headers: { Accept: 'application/json' } });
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
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="admin-down-title">Title</Label>
        <Input
          id="admin-down-title"
          type="text"
          value={data.title}
          onChange={(event) => setData('title', event.target.value)}
          required
        />
        {errors.title && <p className="text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
      </div>

      <DownTypeField id="admin-down-type" value={data.type} onChange={(value) => setData('type', value)} />

      <div className="space-y-1.5">
        <Label htmlFor="admin-down-description">Description</Label>
        <Textarea
          id="admin-down-description"
          rows={3}
          value={data.description}
          onChange={(event) => setData('description', event.target.value)}
        />
      </div>

      <DownPicker
        id="admin-down-site"
        label="Link Site"
        placeholder="Search site or client name"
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
        id="admin-down-guard"
        label="Link Guard"
        placeholder="Search guard name or employee ID"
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

      <div className="rounded-md border border-gray-200 p-3 dark:border-gray-700">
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
          <div className="mt-3 space-y-3">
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
        <IconMapper name="Plus" size={16} className="mr-2" />
        {processing ? 'Reporting...' : 'Report Down'}
      </Button>
    </form>
  );
}
