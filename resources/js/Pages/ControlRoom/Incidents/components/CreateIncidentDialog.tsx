import React from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import { EMPTY_CREATE_INCIDENT, type CreateIncidentFormValues } from '../incidentForm';
import { incidentRoutes } from '../incidentRoutes';
import { useGuardSearch } from '../useGuardSearch';
import { useSiteSearch } from '../useSiteSearch';
import EntityPicker from './EntityPicker';
import IncidentCoreFields from './IncidentCoreFields';
import IncidentFlagFields from './IncidentFlagFields';

// ===================================================================
// Create incident dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// The create form the list page opens. It was an inline `Modal` block in the
// page body - 300 lines of markup on the legacy `@/Components/Modal` shell
// rather than the shared `Dialog` (design contract 7.2.1, banned 8.14), with a
// native `<select>` for the taxonomy and a hand-rolled site search that never
// distinguished "no results" from "not searched yet".
//
// It is the shared `Dialog` now, the taxonomy renders through the same Radix
// `Select` the edit screens use, and both pickers are the shared `EntityPicker`.
// ===================================================================

export interface CreateIncidentDialogProps {
  open: boolean;
  incidentMeta: IncidentTaxonomyMeta;
  onClose: () => void;
}

export default function CreateIncidentDialog({ open, incidentMeta, onClose }: CreateIncidentDialogProps) {
  const { data, setData, post, processing, errors, reset } = useForm<CreateIncidentFormValues>(
    EMPTY_CREATE_INCIDENT,
  );

  const site = useSiteSearch({
    onSelect: (option) => setData('client_site_id', String(option.id)),
  });

  const guard = useGuardSearch({
    onSelect: (option) => setData('guard_id', String(option.id)),
  });

  const handleClose = () => {
    reset();
    site.reset();
    guard.reset();
    onClose();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    post(incidentRoutes.store(), {
      onSuccess: () => handleClose(),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
    >
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create New Incident</DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <IncidentCoreFields binding={{ data, setData, errors }} incidentMeta={incidentMeta} />

            <EntityPicker
              id="incident-create-site"
              label="Link Site"
              placeholder="Search site or client name"
              search={site}
              primary={(option) => option.name}
              secondary={(option) => option.client_name}
            />

            <EntityPicker
              id="incident-create-guard"
              label="Link Guard"
              placeholder="Search guard name or employee ID"
              search={guard}
              primary={(option) => option.name}
              secondary={(option) => option.employee_id ?? ''}
            />

            <IncidentFlagFields data={data} setData={setData} errors={errors} />
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing} className="gap-1">
              {processing ? 'Creating...' : 'Create Incident'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
