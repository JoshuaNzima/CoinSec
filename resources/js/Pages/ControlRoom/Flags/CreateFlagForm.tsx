import React from 'react';
import { useForm } from '@inertiajs/react';
import { DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Label } from '@/Components/ui/label';
import { flagRoutes } from './flagRoutes';
import { EMPTY_FLAG_FORM, FLAG_TARGET_TYPES, type FlagFormValues } from './flagTypes';

// ===================================================================
// Create flag dialog content (master Wave 3.1, Control Room cluster)
// ===================================================================
// Kept at this path because two hosts mount it directly - the Control Room
// flags list and `Admin/ControlRoom.tsx`'s "Report an issue" dialog - so moving
// it would be a cross-module change for no gain. Its one raw `route` call now
// resolves through `flagRoutes.store()`, and its payload is the shared
// `FlagFormValues` rather than four anonymous strings (core 5.1, core 1.1).
//
// A stray `// @ts-ignore` above the id input is gone with the rewrite: the
// input was never receiving an `error` prop, so the suppression hid nothing.
// The validation message is rendered under the field like every other one.
// ===================================================================

export interface CreateFlagFormProps {
  guards: Array<{ id: number; name: string }>;
  onClose: () => void;
}

export default function CreateFlagForm({ guards, onClose }: CreateFlagFormProps) {
  const { data, setData, post, processing, errors } = useForm<FlagFormValues>({ ...EMPTY_FLAG_FORM });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    post(flagRoutes.store(), {
      onSuccess: () => {
        onClose();
      },
    });
  };

  return (
    <DialogContent size="525px">
      <DialogHeader>
        <DialogTitle>Create New Flag</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit}>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="flaggable_type">Type</Label>
              <Select
                value={data.flaggable_type}
                onValueChange={(value) => {
                  setData('flaggable_type', value);
                  setData('flaggable_id', '');
                  setData('flaggable_ids', []);
                }}
              >
                <SelectTrigger id="flaggable_type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {FLAG_TARGET_TYPES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.flaggable_type && <p className="text-sm text-red-500">{errors.flaggable_type}</p>}
            </div>

            {data.flaggable_type === 'guard' ? (
              <div className="space-y-2">
                <Label htmlFor="flaggable_ids">Guards</Label>
                <select
                  id="flaggable_ids"
                  multiple
                  value={data.flaggable_ids}
                  onChange={(event) =>
                    setData(
                      'flaggable_ids',
                      Array.from(event.currentTarget.selectedOptions, (option) => option.value),
                    )
                  }
                  className="min-h-32 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                >
                  {guards.map((guard) => (
                    <option key={guard.id} value={String(guard.id)}>
                      {guard.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Select one or more guards. Use Ctrl or Command to select multiple.
                </p>
                {errors.flaggable_ids && <p className="text-sm text-red-500">{errors.flaggable_ids}</p>}
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="flaggable_id">User ID</Label>
                <Input
                  id="flaggable_id"
                  type="number"
                  value={data.flaggable_id}
                  onChange={(event) => setData('flaggable_id', event.target.value)}
                  placeholder="Enter ID"
                />
                {errors.flaggable_id && <p className="text-sm text-red-500">{errors.flaggable_id}</p>}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Input
              id="reason"
              value={data.reason}
              onChange={(event) => setData('reason', event.target.value)}
              placeholder="Brief reason for flagging"
            />
            {errors.reason && <p className="text-sm text-red-500">{errors.reason}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="details">Details</Label>
            <Textarea
              id="details"
              value={data.details}
              onChange={(event) => setData('details', event.target.value)}
              placeholder="Provide detailed explanation"
              rows={4}
            />
            {errors.details && <p className="text-sm text-red-500">{errors.details}</p>}
          </div>

          <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <Button variant="outline" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              Create Flag
            </Button>
          </div>
        </DialogBody>
      </form>
    </DialogContent>
  );
}
