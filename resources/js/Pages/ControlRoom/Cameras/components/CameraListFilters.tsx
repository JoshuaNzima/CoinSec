import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { siteLabel } from '../cameraDisplay';
import type { CameraClientOption, CameraSiteOption } from '../../types';

/**
 * The three selects that narrow the camera list.
 *
 * The camera list has what the NVR list does not: a separate client list from
 * the controller, so the company select reads it directly rather than deriving
 * the companies from the sites.
 *
 * Radix refuses an empty string as a `SelectItem` value, so the "all" option
 * carries `ALL` and is translated back to the empty string the filter state and
 * the query string use.
 */
const ALL = '__all__';

interface CameraListFiltersProps {
  clients: CameraClientOption[];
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

export function CameraListFilters({
  clients,
  sites,
  statuses,
  clientId,
  siteId,
  status,
  onClientChange,
  onSiteChange,
  onStatusChange,
}: CameraListFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
      <Select value={clientId || ALL} onValueChange={(value) => onClientChange(value === ALL ? '' : value)}>
        <SelectTrigger className="w-full sm:w-[220px]">
          <SelectValue placeholder="Filter by company" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All Companies</SelectItem>
          {clients.map((client) => (
            <SelectItem key={client.id} value={String(client.id)}>
              {client.name}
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

export default CameraListFilters;
