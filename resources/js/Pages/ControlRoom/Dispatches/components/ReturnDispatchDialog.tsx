import React from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { toNumericField } from '../dispatchForm';
import { dispatchRoutes } from '../dispatchRoutes';
import { EMPTY_RETURN_DISPATCH, type ReturnDispatchFormValues } from '../dispatchTypes';

// ===================================================================
// Record return dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Closing a dispatch out with its return readings. Like the create form it used
// to live below the page default export on the legacy `Modal` shell; it now runs
// on the shared `Dialog` (design contract 7.2.1, banned 8.14) and posts through
// `dispatchRoutes.returnVehicle()` rather than a raw `route` (core 5.1).
//
// The dialog is mounted even when no dispatch is selected - it renders closed -
// so the page does not branch its JSX on the open state. A submit with no id
// simply closes, which is the guard the old body carried too.
// ===================================================================

export interface ReturnDispatchDialogProps {
  open: boolean;
  dispatchId: number | null;
  onClose: () => void;
}

export default function ReturnDispatchDialog({ open, dispatchId, onClose }: ReturnDispatchDialogProps) {
  const { data, setData, post, processing, errors, reset } = useForm<ReturnDispatchFormValues>({
    ...EMPTY_RETURN_DISPATCH,
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!dispatchId) {
      onClose();
      return;
    }
    post(dispatchRoutes.returnVehicle(dispatchId), {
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
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Record Return</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="odometer_in">Odometer In</Label>
                <Input
                  id="odometer_in"
                  type="number"
                  min={0}
                  value={data.odometer_in}
                  onChange={(event) => setData('odometer_in', toNumericField(event.target.value))}
                />
                {errors.odometer_in ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.odometer_in}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="fuel_level_in">Fuel Level In (%)</Label>
                <Input
                  id="fuel_level_in"
                  type="number"
                  min={0}
                  max={100}
                  value={data.fuel_level_in}
                  onChange={(event) => setData('fuel_level_in', toNumericField(event.target.value))}
                />
                {errors.fuel_level_in ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.fuel_level_in}</p>
                ) : null}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="notes_in">Notes</Label>
                <Textarea
                  id="notes_in"
                  rows={3}
                  value={data.notes_in}
                  onChange={(event) => setData('notes_in', event.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                Save
              </Button>
            </div>
          </DialogBody>
        </form>
      </DialogContent>
    </Dialog>
  );
}
