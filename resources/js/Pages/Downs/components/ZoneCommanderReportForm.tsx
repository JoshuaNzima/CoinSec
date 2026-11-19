import React, { useCallback, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { safeRoute } from '@/utils/route';
import DownPicker, { type PickerOption } from './DownPicker';
import DownTypeField from './DownTypeField';
import type { DownsGuardOption, DownType, SiteResult } from '../types';
import type { DownsRoutes } from '../downsMeta';

/** One guard row's label: name, then the site it covers and its employee id. */
function guardOption(guard: DownsGuardOption): PickerOption {
  return {
    id: guard.id,
    primary: guard.name,
    secondary: `${guard.client_name} - ${guard.site_name}${guard.employee_id ? ` - ${guard.employee_id}` : ''}`,
  };
}

/** Narrow the zone's guard list to the search term. */
function filterGuards(guards: DownsGuardOption[], search: string): DownsGuardOption[] {
  const term = search.trim().toLowerCase();
  if (!term) return guards;

  return guards.filter(
    (guard) =>
      guard.name.toLowerCase().includes(term) ||
      guard.employee_id.toLowerCase().includes(term) ||
      guard.site_name.toLowerCase().includes(term) ||
      guard.client_name.toLowerCase().includes(term),
  );
}

/**
 * The Zone Commander report form, rendered inside the report modal.
 *
 * It differs from the other two forms in one way: the controller already sends
 * every active guard in the zone, so the guard picker filters that list locally
 * rather than round-tripping a search endpoint. The site picker still searches,
 * because the zone holds more sites than it holds guards on duty.
 *
 * The absent guard is only asked for when the type is `guard_absent`, and the
 * selection is cleared when the type moves away from it, so a submitted payload
 * never carries a guard the chosen type does not accept.
 */
export default function ZoneCommanderReportForm({
  routes,
  guards,
  onSuccess,
}: {
  routes: DownsRoutes;
  guards: DownsGuardOption[];
  onSuccess: () => void;
}) {
  const [type, setType] = useState<DownType>('guard_absent');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [siteSearch, setSiteSearch] = useState('');
  const [siteResults, setSiteResults] = useState<SiteResult[]>([]);
  const [loadingSites, setLoadingSites] = useState(false);
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);
  const [selectedSiteLabel, setSelectedSiteLabel] = useState('');
  const [guardSearch, setGuardSearch] = useState('');
  const [selectedGuardId, setSelectedGuardId] = useState<number | null>(null);
  const [selectedGuardLabel, setSelectedGuardLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const siteOptions: PickerOption[] = siteResults.map((site) => ({
    id: site.id,
    primary: site.client_name,
    secondary: site.name,
  }));

  const guardOptions = useMemo(() => filterGuards(guards, guardSearch).map(guardOption), [guards, guardSearch]);

  const loadSites = useCallback(async () => {
    setLoadingSites(true);
    try {
      const params = new URLSearchParams();
      if (siteSearch) params.set('search', siteSearch);
      const query = params.toString();
      const url = safeRoute(routes.sitesJson);
      const response = await fetch(query ? `${url}?${query}` : url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!response.ok) {
        setSiteResults([]);
        return;
      }
      const list = await response.json();
      setSiteResults(Array.isArray(list) ? list : []);
    } catch {
      setSiteResults([]);
    } finally {
      setLoadingSites(false);
    }
  }, [routes.sitesJson, siteSearch]);

  React.useEffect(() => {
    if (type !== 'guard_absent') {
      setSelectedGuardId(null);
      setSelectedGuardLabel('');
    }
  }, [type]);

  const canSubmit = !!selectedSiteId && (type !== 'guard_absent' || !!selectedGuardId);

  const resetForm = () => {
    setType('guard_absent');
    setTitle('');
    setDescription('');
    setSiteSearch('');
    setSiteResults([]);
    setSelectedSiteId(null);
    setSelectedSiteLabel('');
    setGuardSearch('');
    setSelectedGuardId(null);
    setSelectedGuardLabel('');
  };

  const submit = () => {
    if (!canSubmit) return;

    setSubmitting(true);
    router.post(
      safeRoute(routes.store),
      {
        client_site_id: selectedSiteId,
        type,
        guard_id: type === 'guard_absent' ? selectedGuardId : null,
        title: title || undefined,
        description: description || undefined,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSubmitting(false);
          resetForm();
          onSuccess();
        },
        onError: () => setSubmitting(false),
      },
    );
  };

  return (
    <div className="space-y-4">
      <DownTypeField id="zone-down-type" value={type} onChange={setType} />

      <DownPicker
        id="zone-down-site"
        label="Site"
        placeholder="Search site or client name"
        search={siteSearch}
        onSearchChange={setSiteSearch}
        onSearch={loadSites}
        options={siteOptions}
        loading={loadingSites}
        selectedLabel={selectedSiteLabel}
        emptyLabel="No sites found"
        onSelect={(option) => {
          setSelectedSiteId(option.id);
          setSelectedSiteLabel(`${option.primary} - ${option.secondary ?? ''}`.trim());
          setSiteResults([]);
        }}
      />

      {type === 'guard_absent' && (
        <DownPicker
          id="zone-down-guard"
          label="Absent Guard"
          placeholder="Search guard name, employee ID, site"
          search={guardSearch}
          onSearchChange={setGuardSearch}
          options={guardOptions}
          selectedLabel={selectedGuardLabel}
          emptyLabel="No guards found"
          onSelect={(option) => {
            setSelectedGuardId(option.id);
            setSelectedGuardLabel(`${option.primary}${option.secondary ? ` - ${option.secondary}` : ''}`);
          }}
        />
      )}

      <div className="space-y-1.5">
        <Label htmlFor="zone-down-title">Title (optional)</Label>
        <Input
          id="zone-down-title"
          type="text"
          value={title}
          placeholder="Auto-generated if empty"
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="zone-down-description">Description (optional)</Label>
        <Textarea
          id="zone-down-description"
          rows={3}
          value={description}
          placeholder="Add context (e.g. no show, phone unreachable, etc.)"
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          variant="outline"
          onClick={() => {
            resetForm();
            onSuccess();
          }}
        >
          Cancel
        </Button>
        <Button onClick={submit} disabled={!canSubmit || submitting}>
          {submitting ? 'Reporting...' : 'Report Down'}
        </Button>
      </div>
    </div>
  );
}
