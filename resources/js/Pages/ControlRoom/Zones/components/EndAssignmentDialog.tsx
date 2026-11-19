import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { ZoneAssignmentRow } from '../../types';

interface EndAssignmentDialogProps {
  assignment: ZoneAssignmentRow | null;
  endDate: string;
  error?: string;
  processing: boolean;
  onEndDateChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export default function EndAssignmentDialog({
  assignment,
  endDate,
  error,
  processing,
  onEndDateChange,
  onClose,
  onSubmit,
}: EndAssignmentDialogProps) {
  return (
    <Dialog
      open={assignment !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="480px">
        <DialogHeader>
          <DialogTitle>
            End Assignment
            {assignment ? ` • ${assignment.guard?.name} @ ${assignment.site?.name}` : ''}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <DialogBody className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => onEndDateChange(event.target.value)}
                className="w-full border rounded-md p-2 bg-white dark:bg-gray-800 dark:border-gray-600"
              />
              {error && <p className="text-sm text-red-600 mt-1">{error}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                Confirm End
              </Button>
            </div>
          </DialogBody>
        </form>
      </DialogContent>
    </Dialog>
  );
}
