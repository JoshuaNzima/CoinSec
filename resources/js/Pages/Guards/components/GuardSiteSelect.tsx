import React from 'react';
import Select from '@/Components/Select';
import type { GuardSiteOption } from '@/types/guards';

interface GuardSiteSelectProps {
  sites: GuardSiteOption[];
  value: number | null;
  onChange: (siteId: number | null) => void;
  /**
   * Locked to the active site scan: when a site has been scanned the site is
   * no longer the operator's choice, it is the lock's.
   */
  lockedToScan: boolean;
  label?: string;
}

/** The site picker every check-in dialog shares. */
export default function GuardSiteSelect({
  sites,
  value,
  onChange,
  lockedToScan,
  label = 'Site',
}: GuardSiteSelectProps) {
  return (
    <Select
      label={`${label} *`}
      name="client_site_id"
      value={value === null ? '' : String(value)}
      disabled={lockedToScan}
      onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
    >
      <option value="">Choose a site...</option>
      {sites.map((site) => (
        <option key={site.id} value={site.id}>
          {site.full_name}
        </option>
      ))}
    </Select>
  );
}
