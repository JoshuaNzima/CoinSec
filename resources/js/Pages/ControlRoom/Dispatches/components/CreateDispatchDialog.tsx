import React from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import DispatchCreateFields from './DispatchCreateFields';
import { dispatchRoutes } from '../dispatchRoutes';
import {
  EMPTY_CREATE_DISPATCH,
  type CreateDispatchFormValues,
  type DispatchDriverOption,
  type DispatchSiteOption,
  type DispatchVehicleOption,
} from '../dispatchTypes';

// ===================================================================
// New dispatch dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// The create form's shell: it owns the Inertia form and the submit, and hands
// the eight fields to `DispatchCreateFields`. The old body declared the whole
// form below the page default export, in the page's own file, mounted on the
// legacy `@/Components/Modal` shell rather than the shared `Dialog` - both a
// design-contract 8.14 violation (the shell owns width, surface and the 90vh
// scroll ceiling) and the reason the page could not be read as a shell.
//
// The old form's empty-string casts are gone: the select fields are typed
// `number | ''`, which is what a native select actually holds, so no cast was
// ever needed - only a type that told the truth.
// ===================================================================

export interface CreateDispatchDialogProps {
  open: boolean;
  vehicles: DispatchVehicleOption[];
  drivers: DispatchDriverOption[];
  sites: DispatchSiteOption[];
  onClose: () => void;
}

export default function CreateDispatchDialog({
  open,
  vehicles,
  drivers,
  sites,
  onClose,
}: CreateDispatchDialogProps) {
  const { data, setData, post, processing, errors, reset } = useForm<CreateDispatchFormValues>({
    ...EMPTY_CREATE_DISPATCH,
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    post(dispatchRoutes.store(), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="700px">
        <DialogHeader>
          <DialogTitle>New Dispatch</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <DispatchCreateFields
              form={{ data, setData, errors }}
              vehicles={vehicles}
              drivers={drivers}
              sites={sites}
            />

            <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                Create Dispatch
              </Button>
            </div>
          </DialogBody>
        </form>
      </DialogContent>
    </Dialog>
  );
}
