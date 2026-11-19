import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { handlerRankLabel, handlerStatusMeta } from './k9Meta';
import type { HandlerRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a K9 handler.
 *
 * Rank and availability are selects rather than free text so every handler is
 * grouped the same way on the roster - a hand-typed "Snr Handler" would sit
 * outside the filter that counts senior handlers.
 */

/** Sentinel for the empty rank select, because an option cannot be `''`. */
const NONE = '__none__';

interface HandlerFormData {
  name: string;
  phone: string;
  email: string;
  rank: string;
  status: string;
  joined_at: string;
  notes: string;
}

interface HandlerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  statuses: string[];
  ranks: string[];
  /** Present when editing; absent when creating. */
  handler?: HandlerRow;
}

/** `2026-09-29 00:00:00` or `2026-09-29` -> `2026-09-29`. */
function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

export function HandlerFormDialog({ open, onOpenChange, statuses, ranks, handler }: HandlerFormDialogProps) {
  const isEdit = Boolean(handler);

  const rankOptions = React.useMemo(() => {
    const list = [...ranks];
    if (handler?.rank && !list.includes(handler.rank)) list.unshift(handler.rank);

    return list;
  }, [ranks, handler?.rank]);

  const statusOptions = React.useMemo(() => {
    const list = [...statuses];
    if (handler?.status && !list.includes(handler.status)) list.unshift(handler.status);

    return list.length > 0 ? list : ['active', 'on_leave', 'inactive'];
  }, [statuses, handler?.status]);

  const { data, setData, post, put, processing, errors, reset } = useForm<HandlerFormData>({
    name: handler?.name ?? '',
    phone: handler?.phone ?? '',
    email: handler?.email ?? '',
    rank: handler?.rank ?? NONE,
    status: handler?.status ?? statusOptions[0] ?? 'active',
    joined_at: dateInputValue(handler?.joined_at),
    notes: handler?.notes ?? '',
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    const payload = {
      name: data.name,
      phone: data.phone || null,
      email: data.email || null,
      rank: data.rank === NONE ? null : data.rank,
      status: data.status,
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

    if (handler) {
      put(safeRoute('admin.business-dev.k9.handlers.update', handler.id), options);
    } else {
      post(safeRoute('admin.business-dev.k9.handlers.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="User" size={20} className="text-coin-500" />
            {isEdit ? 'Edit handler' : 'Add handler'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="handler-name">
                  Name <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="handler-name"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  placeholder="e.g. Grace Banda"
                  autoComplete="off"
                />
                {errors.name ? <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="handler-phone">Phone</Label>
                <Input
                  id="handler-phone"
                  value={data.phone}
                  onChange={(e) => setData('phone', e.target.value)}
                  placeholder="0991 234 567"
                />
                {errors.phone ? <p className="text-sm text-red-600 dark:text-red-400">{errors.phone}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="handler-email">Email</Label>
                <Input
                  id="handler-email"
                  type="email"
                  value={data.email}
                  onChange={(e) => setData('email', e.target.value)}
                  placeholder="name@example.com"
                />
                {errors.email ? <p className="text-sm text-red-600 dark:text-red-400">{errors.email}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="handler-rank">Rank</Label>
                <Select value={data.rank} onValueChange={(value) => setData('rank', value)}>
                  <SelectTrigger id="handler-rank" />
                  <SelectContent>
                    <SelectItem value={NONE}>Not specified</SelectItem>
                    {rankOptions.map((rank) => (
                      <SelectItem key={rank} value={rank}>
                        {handlerRankLabel(rank)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.rank ? <p className="text-sm text-red-600 dark:text-red-400">{errors.rank}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="handler-status">
                  Availability <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="handler-status" />
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {handlerStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="handler-joined">Joined the unit</Label>
                <Input
                  id="handler-joined"
                  type="date"
                  value={data.joined_at}
                  onChange={(e) => setData('joined_at', e.target.value)}
                />
                {errors.joined_at ? <p className="text-sm text-red-600 dark:text-red-400">{errors.joined_at}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="handler-notes">Notes</Label>
                <Textarea
                  id="handler-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Experience, specialisms, deployment restrictions"
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>

            {isEdit && handler ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {handler.dogs_count === 0
                  ? 'This handler has no dogs assigned yet. Assign one from the dog roster.'
                  : `This handler is working ${handler.dogs_count} dog${handler.dogs_count === 1 ? '' : 's'}.`}
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Add handler'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default HandlerFormDialog;
