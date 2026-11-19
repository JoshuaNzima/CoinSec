import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { dogStatusMeta } from './k9Meta';
import type { DogRow, NamedOption } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a K9 dog.
 *
 * One component serves both, because the fields and the validation are
 * identical - only the verb and the endpoint differ. The handler field is a
 * select rather than a free-text name, so `handler_id` is always a real
 * relationship and the roster can link a dog to its handler.
 */

/** Sentinel for "no handler", because a native option cannot be `''`. */
const NONE = '__none__';

interface DogFormData {
  name: string;
  breed: string;
  registration_number: string;
  sex: string;
  status: string;
  handler_id: string;
  dob: string;
  joined_at: string;
  notes: string;
}

interface DogFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handlers: NamedOption[];
  statuses: string[];
  sexes: string[];
  /** Present when editing; absent when creating. */
  dog?: DogRow;
}

/** `2026-09-29 00:00:00` or `2026-09-29` -> `2026-09-29`. */
function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

export function DogFormDialog({ open, onOpenChange, handlers, statuses, sexes, dog }: DogFormDialogProps) {
  const isEdit = Boolean(dog);

  // A dog can be assigned to a handler who is no longer selectable (on leave,
  // or removed), so the current handler is merged into the options.
  const handlerOptions = React.useMemo(() => {
    const list = [...handlers];
    if (dog?.handler_id && dog.handler && !list.some((h) => h.id === dog.handler_id)) {
      list.unshift({ id: dog.handler_id, name: dog.handler });
    }

    return list;
  }, [handlers, dog?.handler_id, dog?.handler]);

  const statusOptions = React.useMemo(() => {
    const list = [...statuses];
    if (dog?.status && !list.includes(dog.status)) list.unshift(dog.status);

    return list.length > 0 ? list : ['active', 'on_patrol', 'rest', 'off_duty', 'retired'];
  }, [statuses, dog?.status]);

  const { data, setData, post, put, processing, errors, reset } = useForm<DogFormData>({
    name: dog?.name ?? '',
    breed: dog?.breed ?? '',
    registration_number: dog?.registration_number ?? '',
    sex: dog?.sex ?? NONE,
    status: dog?.status ?? statusOptions[0] ?? 'active',
    handler_id: dog?.handler_id ? String(dog.handler_id) : NONE,
    dob: dateInputValue(dog?.dob),
    joined_at: dateInputValue(dog?.joined_at),
    notes: dog?.notes ?? '',
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    const payload = {
      name: data.name,
      breed: data.breed || null,
      registration_number: data.registration_number || null,
      sex: data.sex === NONE ? null : data.sex,
      status: data.status,
      handler_id: data.handler_id === NONE ? null : Number(data.handler_id),
      dob: data.dob || null,
      joined_at: data.joined_at || null,
      notes: data.notes || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (dog) {
      put(safeRoute('admin.business-dev.k9.dogs.update', dog.id), options);
    } else {
      post(safeRoute('admin.business-dev.k9.dogs.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="Dog" size={20} className="text-coin-500" />
            {isEdit ? 'Edit dog' : 'Add dog'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dog-name">
                  Name <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="dog-name"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  placeholder="e.g. Rex"
                  autoComplete="off"
                />
                {errors.name ? <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-breed">Breed</Label>
                <Input
                  id="dog-breed"
                  value={data.breed}
                  onChange={(e) => setData('breed', e.target.value)}
                  placeholder="e.g. German Shepherd"
                />
                {errors.breed ? <p className="text-sm text-red-600 dark:text-red-400">{errors.breed}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-registration">Registration number</Label>
                <Input
                  id="dog-registration"
                  value={data.registration_number}
                  onChange={(e) => setData('registration_number', e.target.value)}
                  placeholder="e.g. K9-2026-014"
                />
                {errors.registration_number ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.registration_number}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-sex">Sex</Label>
                <Select value={data.sex} onValueChange={(value) => setData('sex', value)}>
                  <SelectTrigger id="dog-sex" />
                  <SelectContent>
                    <SelectItem value={NONE}>Not specified</SelectItem>
                    {sexes.map((sex) => (
                      <SelectItem key={sex} value={sex}>
                        {sex.charAt(0).toUpperCase() + sex.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-status">
                  Status <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="dog-status" />
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {dogStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dog-handler">Handler</Label>
                <Select value={data.handler_id} onValueChange={(value) => setData('handler_id', value)}>
                  <SelectTrigger id="dog-handler" />
                  <SelectContent>
                    <SelectItem value={NONE}>Unassigned</SelectItem>
                    {handlerOptions.map((handler) => (
                      <SelectItem key={handler.id} value={String(handler.id)}>
                        {handler.name ?? `Handler #${handler.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Leave unassigned for a dog in training or between handlers.
                </p>
                {errors.handler_id ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.handler_id}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-dob">Date of birth</Label>
                <Input id="dog-dob" type="date" value={data.dob} onChange={(e) => setData('dob', e.target.value)} />
                {errors.dob ? <p className="text-sm text-red-600 dark:text-red-400">{errors.dob}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dog-joined">Joined the unit</Label>
                <Input
                  id="dog-joined"
                  type="date"
                  value={data.joined_at}
                  onChange={(e) => setData('joined_at', e.target.value)}
                />
                {errors.joined_at ? <p className="text-sm text-red-600 dark:text-red-400">{errors.joined_at}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="dog-notes">Notes</Label>
                <Textarea
                  id="dog-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Temperament, strengths, medical notes"
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>

            {isEdit && dog ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Certifications are managed from the dog's row on the roster.
                {dog.handler ? ` Working with ${dog.handler}.` : ' Currently unassigned.'}
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Add dog'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default DogFormDialog;
