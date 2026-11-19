import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import { incidentSiteLabel } from '../incidentDisplay';
import { incidentToEditForm, type EditIncidentFormValues } from '../incidentForm';
import { incidentRoutes } from '../incidentRoutes';
import { useSiteSearch } from '../useSiteSearch';
import type { IncidentRow } from '../incidentTypes';
import IncidentEditFields from './IncidentEditFields';

// ===================================================================
// Edit incident dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// The edit form the detail page opens. It was an inline `Modal` block in the
// page body on the legacy shell rather than the shared `Dialog` (contract
// 7.2.1, banned 8.14), and it carried its own copy of the site search - the
// third of five.
//
// The form re-syncs whenever the dialog opens, because the record it edits is
// the page's own prop: an edit saved through this dialog updates that prop, and
// without the re-sync a second open would show the values from the first.
// ===================================================================

export interface EditIncidentDialogProps {
  open: boolean;
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
  onClose: () => void;
}

export default function EditIncidentDialog({ open, incident, incidentMeta, onClose }: EditIncidentDialogProps) {
  const { data, setData, put, processing, errors } = useForm<EditIncidentFormValues>(incidentToEditForm(incident));

  const site = useSiteSearch({
    onSelect: (option) => setData('client_site_id', String(option.id)),
  });

  useEffect(() => {
    if (!open) return;
    setData(incidentToEditForm(incident));
    site.resetTo(incidentSiteLabel(incident));
    // Intentionally keyed on the record and the open flag: `setData` and the
    // picker are re-created each render and would re-run this forever.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, incident.id]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    put(incidentRoutes.update(incident.id), {
      onSuccess: () => onClose(),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Incident</DialogTitle>
          </DialogHeader>

          <DialogBody>
            <IncidentEditFields
              binding={{ data, setData, errors }}
              incidentMeta={incidentMeta}
              site={site}
            />
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing} className="gap-1">
              {processing ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
