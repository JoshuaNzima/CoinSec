import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { contractStatusMeta } from './contractMeta';
import type { ClientOption, ContractRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a business development contract.
 *
 * One component serves both, because the fields and the validation are
 * identical - only the verb and the endpoint differ.
 *
 * Every field is initialised from the contract being edited. This is the bug
 * the plan flagged: the previous dialog hardcoded `contact_person`,
 * `contact_email` and `terms` to empty strings, so opening a saved contract and
 * pressing Save silently wiped them. `client_id` travels with the row for the
 * same reason.
 */

/** Sentinel for the empty client select, because an option cannot be `''`. */
const NONE = '__none__';

interface ContractFormData {
  client_id: string;
  title: string;
  value: string;
  status: string;
  start_date: string;
  end_date: string;
  renewal_date: string;
  contact_person: string;
  contact_email: string;
  terms: string;
}

interface ContractFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: ClientOption[];
  statuses: string[];
  /** Present when editing; absent when creating. */
  contract?: ContractRow;
}

/** `2026-09-29 00:00:00` or `2026-09-29` -> `2026-09-29`. A date input needs both edges exact. */
function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

export function ContractFormDialog({ open, onOpenChange, clients, statuses, contract }: ContractFormDialogProps) {
  const isEdit = Boolean(contract);

  // A contract can be attached to a client that is no longer in the option
  // list, so the current client is merged in rather than dropped.
  const clientOptions = React.useMemo(() => {
    const list = [...clients];
    if (contract?.client_id && contract.client_name && !list.some((c) => c.id === contract.client_id)) {
      list.unshift({ id: contract.client_id, name: contract.client_name });
    }

    return list;
  }, [clients, contract?.client_id, contract?.client_name]);

  const statusOptions = React.useMemo(() => {
    const list = [...statuses];
    if (contract?.status && !list.includes(contract.status)) list.unshift(contract.status);

    return list.length > 0 ? list : ['draft', 'active', 'expired', 'terminated'];
  }, [statuses, contract?.status]);

  const { data, setData, post, put, processing, errors, reset } = useForm<ContractFormData>({
    client_id: contract?.client_id ? String(contract.client_id) : NONE,
    title: contract?.title ?? '',
    value: contract?.value === null || contract?.value === undefined ? '' : String(contract.value),
    status: contract?.status ?? statusOptions[0] ?? 'draft',
    start_date: dateInputValue(contract?.start_date),
    end_date: dateInputValue(contract?.end_date),
    renewal_date: dateInputValue(contract?.renewal_date),
    contact_person: contract?.contact_person ?? '',
    contact_email: contract?.contact_email ?? '',
    terms: contract?.terms ?? '',
  });

  const datesReversed = Boolean(data.start_date && data.end_date && data.end_date < data.start_date);
  const clientMissing = data.client_id === NONE;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (datesReversed || clientMissing) return;

    const payload = {
      client_id: Number(data.client_id),
      title: data.title,
      value: data.value === '' ? null : Number(data.value),
      status: data.status,
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      renewal_date: data.renewal_date || null,
      contact_person: data.contact_person || null,
      contact_email: data.contact_email || null,
      terms: data.terms || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (contract) {
      put(safeRoute('admin.business-dev.contracts.update', contract.id), options);
    } else {
      post(safeRoute('admin.business-dev.contracts.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name={isEdit ? 'Pencil' : 'FileSignature'} size={20} className="text-coin-500" />
            {isEdit ? 'Edit contract' : 'New contract'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="contract-client">
                  Client <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.client_id} onValueChange={(value) => setData('client_id', value)}>
                  <SelectTrigger id="contract-client" />
                  <SelectContent>
                    <SelectItem value={NONE}>Select client</SelectItem>
                    {clientOptions.map((client) => (
                      <SelectItem key={client.id} value={String(client.id)}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.client_id ? <p className="text-sm text-red-600 dark:text-red-400">{errors.client_id}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="contract-title">
                  Title <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="contract-title"
                  value={data.title}
                  onChange={(e) => setData('title', e.target.value)}
                  placeholder="e.g. Annual guarding agreement 2026"
                  autoComplete="off"
                />
                {errors.title ? <p className="text-sm text-red-600 dark:text-red-400">{errors.title}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-value">Value (MWK)</Label>
                <Input
                  id="contract-value"
                  type="number"
                  min={0}
                  step="1"
                  value={data.value}
                  onChange={(e) => setData('value', e.target.value)}
                  placeholder="0"
                />
                {errors.value ? <p className="text-sm text-red-600 dark:text-red-400">{errors.value}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-status">
                  Status <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="contract-status" />
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {contractStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-start">Start date</Label>
                <Input
                  id="contract-start"
                  type="date"
                  value={data.start_date}
                  onChange={(e) => setData('start_date', e.target.value)}
                />
                {errors.start_date ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.start_date}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-end">End date</Label>
                <Input
                  id="contract-end"
                  type="date"
                  value={data.end_date}
                  min={data.start_date || undefined}
                  onChange={(e) => setData('end_date', e.target.value)}
                />
                {datesReversed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">End date cannot be before the start date.</p>
                ) : null}
                {errors.end_date ? <p className="text-sm text-red-600 dark:text-red-400">{errors.end_date}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-renewal">Renewal date</Label>
                <Input
                  id="contract-renewal"
                  type="date"
                  value={data.renewal_date}
                  onChange={(e) => setData('renewal_date', e.target.value)}
                />
                {errors.renewal_date ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.renewal_date}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-contact-person">Contact person</Label>
                <Input
                  id="contract-contact-person"
                  value={data.contact_person}
                  onChange={(e) => setData('contact_person', e.target.value)}
                  placeholder="Who signs for the client"
                />
                {errors.contact_person ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.contact_person}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contract-contact-email">Contact email</Label>
                <Input
                  id="contract-contact-email"
                  type="email"
                  value={data.contact_email}
                  onChange={(e) => setData('contact_email', e.target.value)}
                  placeholder="name@example.com"
                />
                {errors.contact_email ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.contact_email}</p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="contract-terms">Terms</Label>
                <Textarea
                  id="contract-terms"
                  rows={4}
                  value={data.terms}
                  onChange={(e) => setData('terms', e.target.value)}
                  placeholder="Payment terms, notice period, scope of the agreement"
                />
                {errors.terms ? <p className="text-sm text-red-600 dark:text-red-400">{errors.terms}</p> : null}
              </div>
            </div>

            {clientMissing ? (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Choose the client this contract belongs to before saving.
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || datesReversed || clientMissing}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Create contract'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default ContractFormDialog;
