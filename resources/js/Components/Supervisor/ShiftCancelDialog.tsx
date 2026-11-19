import React from 'react';
import { useForm, usePage } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import InputError from '@/Components/InputError';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { ShiftRow } from '@/types/supervisor';

interface ShiftCancelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: ShiftRow | null;
}

interface CancelForm {
  reason: string;
}

/**
 * Cancelling a shift requires a reason (Supervisor Improvement Plan, Phase
 * 3.1: `Shift::cancel($reason)`), so this dialog exists to collect one rather
 * than firing the action straight from the card.
 */
export default function ShiftCancelDialog({ open, onOpenChange, shift }: ShiftCancelDialogProps) {
  const { data, setData, post, processing, errors, reset, clearErrors } = useForm<CancelForm>({ reason: '' });

  // A refused cancellation comes back from the controller under the 'shift'
  // key, which is not a form field - it is read from the page props instead of
  // from useForm's per-field errors.
  const pageErrors = usePage<PageProps>().props.errors;

  const close = () => {
    onOpenChange(false);
    reset();
    clearErrors();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!shift) {
      return;
    }

    post(safeRoute('supervisor.shifts.cancel', { shift: shift.id }), {
      preserveScroll: true,
      onSuccess: close,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Cancel this shift</DialogTitle>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {shift?.guard?.name ? `${shift.guard.name} - ` : ''}
            {shift?.date ?? ''} {shift ? `${shift.start_time ?? ''} to ${shift.end_time ?? ''}` : ''}
          </p>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div>
              <Label htmlFor="shift-cancel-reason">
                Reason <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="shift-cancel-reason"
                className="mt-1"
                rows={3}
                value={data.reason}
                onChange={(event) => setData('reason', event.target.value)}
                placeholder="Why is this shift being cancelled?"
                disabled={processing}
              />
              <InputError message={errors.reason} className="mt-1" />
            </div>

            <InputError message={pageErrors?.shift} />
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={processing}>
              Keep shift
            </Button>
            <Button type="submit" variant="destructive" disabled={processing || data.reason.trim().length < 5}>
              <IconMapper name="XCircle" size={16} className="mr-2" />
              {processing ? 'Cancelling...' : 'Cancel shift'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
