import React from 'react';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import type { EditIncidentFormValues } from '../incidentForm';
import type { IncidentFormBinding } from '../incidentForm';
import type { SiteSearchController } from '../useSiteSearch';
import EntityPicker from './EntityPicker';
import IncidentCoreFields from './IncidentCoreFields';
import IncidentStatusField from './IncidentStatusField';

// ===================================================================
// Incident edit fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The whole edit payload in one component: the core fields, the status select
// and the site picker. The edit dialog on the detail page and the standalone
// edit page carry the same six fields, and used to carry them twice - one set
// with a native `<select>` and no site summary, the other with Radix selects and
// a summary line. Both bind to this now, so an edit made from either screen
// looks and behaves the same.
// ===================================================================

export interface IncidentEditFieldsProps {
  binding: IncidentFormBinding<EditIncidentFormValues>;
  incidentMeta: IncidentTaxonomyMeta;
  /** The site picker, owned by the caller so it can reset it on success. */
  site: SiteSearchController;
}

export default function IncidentEditFields({ binding, incidentMeta, site }: IncidentEditFieldsProps) {
  return (
    <div className="space-y-4">
      <IncidentCoreFields binding={binding} incidentMeta={incidentMeta} />

      <IncidentStatusField binding={binding} incidentMeta={incidentMeta} />

      <EntityPicker
        id="incident-edit-site"
        label="Link Site (optional)"
        placeholder="Search site or client name"
        search={site}
        primary={(option) => option.name}
        secondary={(option) => option.client_name}
      />
    </div>
  );
}
