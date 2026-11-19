import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { deploymentStatusMeta } from './k9Meta';
import type { DeploymentRow, NamedOption } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a K9 deployment.
 *
 * The dog and the handler are both optional, but not both at once: a
 * deployment with neither is a calendar note. That rule is enforced on the
 * client as well as the server so the user is told before the round trip.
 *
 * A deployment targets a client site or a client event, never both, so the two
 * are one combined picker rather than two selects a user could fill in twice.
 */

/** Sentinel for "no target", because an option cannot be `''`. */
const NO_TARGET = '__none__';

interface DeploymentFormData {
  k9_dog_id: string;
  k9_handler_id: string;
  /** `site:3`, `event:7` or `__none__`. */
  target: string;
  location: string;
  starts_at: string;
  ends_at: string;
  status: string;
  notes: string;
}

interface DeploymentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dogs: NamedOption[];
  handlers: NamedOption[];
  sites: NamedOption[];
  events: NamedOption[];
  statuses: string[];
  /** Present when editing; absent when creating. */
  deployment?: DeploymentRow;
}

/** `2026-09-29 08:30:00` -> `2026-09-29T08:30` for a `datetime-local` input. */
function dateTimeInputValue(value: string | null | undefined): string {
  if (!value) return '';

  const parsed = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return '';

  const pad = (part: number) => String(part).padStart(2, '0');

  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(
    parsed.getMinutes(),
  )}`;
}

export function DeploymentFormDialog({
  open,
  onOpenChange,
  dogs,
  handlers,
  sites,
  events,
  statuses,
  deployment,
}: DeploymentFormDialogProps) {
  const isEdit = Boolean(deployment);

  const dogOptions = React.useMemo(() => {
    const list = [...dogs];
    if (deployment?.dog_id && deployment.dog && !list.some((d) => d.id === deployment.dog_id)) {
      list.unshift({ id: deployment.dog_id, name: deployment.dog });
    }

    return list;
  }, [dogs, deployment?.dog_id, deployment?.dog]);

  const handlerOptions = React.useMemo(() => {
    const list = [...handlers];
    if (deployment?.handler_id && deployment.handler && !list.some((h) => h.id === deployment.handler_id)) {
      list.unshift({ id: deployment.handler_id, name: deployment.handler });
    }

    return list;
  }, [handlers, deployment?.handler_id, deployment?.handler]);

  const statusOptions = React.useMemo(() => {
    const list = [...statuses];
    if (deployment?.status && !list.includes(deployment.status)) list.unshift(deployment.status);

    return list.length > 0 ? list : ['planned', 'active', 'completed', 'cancelled'];
  }, [statuses, deployment?.status]);

  const initialTarget = deployment?.client_site_id
    ? `site:${deployment.client_site_id}`
    : deployment?.client_event_id
      ? `event:${deployment.client_event_id}`
      : NO_TARGET;

  const { data, setData, post, put, processing, errors, reset } = useForm<DeploymentFormData>({
    k9_dog_id: deployment?.dog_id ? String(deployment.dog_id) : NO_TARGET,
    k9_handler_id: deployment?.handler_id ? String(deployment.handler_id) : NO_TARGET,
    target: initialTarget,
    location: deployment?.location ?? '',
    starts_at: dateTimeInputValue(deployment?.starts_at),
    ends_at: dateTimeInputValue(deployment?.ends_at),
    status: deployment?.status ?? statusOptions[0] ?? 'planned',
    notes: deployment?.notes ?? '',
  });

  const uncoversNothing = data.k9_dog_id === NO_TARGET && data.k9_handler_id === NO_TARGET;
  const datesReversed = Boolean(data.starts_at && data.ends_at && data.ends_at < data.starts_at);

  const submits = data.starts_at.length > 0;

  // The picker posts one `target`, which the server splits across two columns,
  // so its validation errors arrive under keys the form object does not carry.
  const targetErrors = errors as Partial<Record<string, string>>;
  const targetError = targetErrors.client_site_id ?? targetErrors.client_event_id;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (uncoversNothing || datesReversed || !submits) return;

    const [targetKind, targetId] = data.target === NO_TARGET ? ['', ''] : data.target.split(':');

    const payload = {
      k9_dog_id: data.k9_dog_id === NO_TARGET ? null : Number(data.k9_dog_id),
      k9_handler_id: data.k9_handler_id === NO_TARGET ? null : Number(data.k9_handler_id),
      client_site_id: targetKind === 'site' ? Number(targetId) : null,
      client_event_id: targetKind === 'event' ? Number(targetId) : null,
      location: data.location || null,
      starts_at: data.starts_at,
      ends_at: data.ends_at || null,
      status: data.status,
      notes: data.notes || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (deployment) {
      put(safeRoute('admin.business-dev.k9.deployments.update', deployment.id), options);
    } else {
      post(safeRoute('admin.business-dev.k9.deployments.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="MapPin" size={20} className="text-coin-500" />
            {isEdit ? 'Edit deployment' : 'Schedule deployment'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="deploy-dog">Dog</Label>
                <Select value={data.k9_dog_id} onValueChange={(value) => setData('k9_dog_id', value)}>
                  <SelectTrigger id="deploy-dog" />
                  <SelectContent>
                    <SelectItem value={NO_TARGET}>No dog</SelectItem>
                    {dogOptions.map((dog) => (
                      <SelectItem key={dog.id} value={String(dog.id)}>
                        {dog.name ?? `Dog #${dog.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.k9_dog_id ? <p className="text-sm text-red-600 dark:text-red-400">{errors.k9_dog_id}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deploy-handler">Handler</Label>
                <Select value={data.k9_handler_id} onValueChange={(value) => setData('k9_handler_id', value)}>
                  <SelectTrigger id="deploy-handler" />
                  <SelectContent>
                    <SelectItem value={NO_TARGET}>No handler</SelectItem>
                    {handlerOptions.map((handler) => (
                      <SelectItem key={handler.id} value={String(handler.id)}>
                        {handler.name ?? `Handler #${handler.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.k9_handler_id ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.k9_handler_id}</p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deploy-target">Deployed to</Label>
                <Select value={data.target} onValueChange={(value) => setData('target', value)}>
                  <SelectTrigger id="deploy-target" />
                  <SelectContent>
                    <SelectItem value={NO_TARGET}>Internal - no site or event</SelectItem>
                    {sites.map((site) => (
                      <SelectItem key={`site-${site.id}`} value={`site:${site.id}`}>
                        {`Site: ${site.name ?? `#${site.id}`}`}
                      </SelectItem>
                    ))}
                    {events.map((clientEvent) => (
                      <SelectItem key={`event-${clientEvent.id}`} value={`event:${clientEvent.id}`}>
                        {`Event: ${clientEvent.title ?? `#${clientEvent.id}`}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {targetError ? <p className="text-sm text-red-600 dark:text-red-400">{targetError}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deploy-location">Location note</Label>
                <Input
                  id="deploy-location"
                  value={data.location}
                  onChange={(e) => setData('location', e.target.value)}
                  placeholder="Optional - the specific gate, hall or post"
                />
                {errors.location ? <p className="text-sm text-red-600 dark:text-red-400">{errors.location}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deploy-starts">
                  Starts <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="deploy-starts"
                  type="datetime-local"
                  value={data.starts_at}
                  onChange={(e) => setData('starts_at', e.target.value)}
                />
                {errors.starts_at ? <p className="text-sm text-red-600 dark:text-red-400">{errors.starts_at}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deploy-ends">Ends</Label>
                <Input
                  id="deploy-ends"
                  type="datetime-local"
                  min={data.starts_at || undefined}
                  value={data.ends_at}
                  onChange={(e) => setData('ends_at', e.target.value)}
                />
                {datesReversed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">The end cannot be before the start.</p>
                ) : null}
                {errors.ends_at ? <p className="text-sm text-red-600 dark:text-red-400">{errors.ends_at}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deploy-status">
                  Status <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="deploy-status" />
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {deploymentStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deploy-notes">Notes</Label>
                <Textarea
                  id="deploy-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Tasking, search area, contact on site"
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>

            {uncoversNothing ? (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Choose a dog, a handler, or both - a deployment needs at least one.
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || uncoversNothing || datesReversed || !submits}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Schedule deployment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default DeploymentFormDialog;
