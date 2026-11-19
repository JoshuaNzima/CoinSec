import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { siteLabel } from '../cameraDisplay';
import type { CameraSiteOption } from '../../types';

/**
 * The three selects that narrow the NVR/DVR list.
 *
 * The company list is derived from the sites the controller sends - each site
 * carries its client - rather than from a separate client list, because
 * `NvrDeviceController::index` does not send one. The site select keeps its
 * other two roles: it labels a site with its company, and it is scoped
 * server-side to the chosen company.
 *
 * Radix refuses an empty string as a `SelectItem` value, so the "all" option
 * carries `ALL` and is translated back to the empty string the filter state and
 * the query string use.
 */
const ALL = '__all__';

interface NvrDeviceFiltersProps {
  sites: CameraSiteOption[];
  /** The statuses the controller offers, as `filters.statuses`. */
  statuses: string[];
  clientId: string;
  siteId: string;
  status: string;
  onClientChange: (clientId: string) => void;
  onSiteChange: (siteId: string) => void;
  onStatusChange: (status: string) => void;
}

/** The companies the sites belong to, one entry each. */
function companyOptions(sites: CameraSiteOption[]): { id: number | string; name: string }[] {
  const seen = new Map<string, { id: number | string; name: string }>();

  sites.forEach((site) => {
    const client = site.client;
    if (!client) return;
    const key = String(client.id);
    if (seen.has(key)) return;
    seen.set(key, { id: client.id, name: client.name });
  });

  return Array.from(seen.values());
}

export function NvrDeviceFilters({
  sites,
  statuses,
  clientId,
  siteId,
  status,
  onClientChange,
  onSiteChange,
  onStatusChange,
}: NvrDeviceFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
      <Select value={clientId || ALL} onValueChange={(value) => onClientChange(value === ALL ? '' : value)}>
        <SelectTrigger className="w-full sm:w-[220px]">
          <SelectValue placeholder="Filter by company" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All Companies</SelectItem>
          {companyOptions(sites).map((company) => (
            <SelectItem key={company.id} value={String(company.id)}>
              {company.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={siteId || ALL} onValueChange={(value) => onSiteChange(value === ALL ? '' : value)}>
        <SelectTrigger className="w-full sm:w-[200px]">
          <SelectValue placeholder="Filter by site" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All Sites</SelectItem>
          {sites.map((site) => (
            <SelectItem key={site.id} value={String(site.id)}>
              {siteLabel(site)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={status || ALL} onValueChange={(value) => onStatusChange(value === ALL ? '' : value)}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Filter by status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All Statuses</SelectItem>
          {statuses.map((option) => (
            <SelectItem key={option} value={option}>
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default NvrDeviceFilters;
