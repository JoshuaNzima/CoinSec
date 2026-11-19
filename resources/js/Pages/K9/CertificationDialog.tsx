import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { certificationExpiry, certificationLabel, expiryVariant, formatK9Date } from './k9Meta';
import type { DogCertification, DogRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * A dog's certifications, with their expiry dates.
 *
 * This is the tracking the plan called for: each certification is a row with an
 * issue and expiry date, so a lapsed detection certification is visible as a
 * red badge rather than buried in free text. Adding and removing is inline
 * because the dialog is already the dog's own screen.
 */

/**
 * Sentinel for the "type a name" choice. The select has no empty option by
 * design - `SelectTrigger` reserves `value=""` for its own hidden placeholder,
 * so a second option carrying `''` would collide with it.
 */
const OTHER = '__other__';

interface CertificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dog: DogRow;
  /** The certification names the unit offers, mapped to friendly labels. */
  types: string[];
}

interface DraftCertification {
  issued_at: string;
  expires_at: string;
  notes: string;
}

export function CertificationDialog({ open, onOpenChange, dog, types }: CertificationDialogProps) {
  // The chosen discipline is kept apart from the custom name so switching to
  // "Other" and typing does not immediately collapse back to a preset.
  const [typeChoice, setTypeChoice] = useState<string>(types[0] ?? OTHER);
  const [customName, setCustomName] = useState('');
  const [draft, setDraft] = useState<DraftCertification>({ issued_at: '', expires_at: '', notes: '' });
  const [adding, setAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<DogCertification | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOther = typeChoice === OTHER;

  const resetDraft = () => {
    setCustomName('');
    setDraft({ issued_at: '', expires_at: '', notes: '' });
    setError(null);
  };

  const addCertification = () => {
    const name = isOther ? customName.trim() : typeChoice;

    if (!name) {
      setError('Name the certification before adding it.');
      return;
    }
    if (draft.issued_at && draft.expires_at && draft.expires_at < draft.issued_at) {
      setError('Expiry cannot be earlier than the issue date.');
      return;
    }

    setError(null);
    setAdding(true);
    router.post(
      safeRoute('admin.business-dev.k9.certifications.store', dog.id),
      {
        name,
        issued_at: draft.issued_at || null,
        expires_at: draft.expires_at || null,
        notes: draft.notes || null,
      },
      {
        preserveScroll: true,
        onSuccess: () => resetDraft(),
        onFinish: () => setAdding(false),
      },
    );
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.k9.certifications.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent size="2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconMapper name="BadgeCheck" size={20} className="text-coin-500" />
              {dog.name} - certifications
            </DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {dog.certifications.length === 0 ? (
              <EmptyState
                title="No certifications recorded"
                description="Add the disciplines this dog is certified for, with their expiry dates."
                icon={<IconMapper name="BadgeCheck" size={28} />}
              />
            ) : (
              <ul className="space-y-2">
                {dog.certifications.map((certification) => {
                  const expiry = certificationExpiry(certification.expires_at);

                  return (
                    <li
                      key={certification.id}
                      className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {certificationLabel(certification.name)}
                            </span>
                            {expiry ? (
                              <Badge variant={expiryVariant(expiry.tone)}>{expiry.label}</Badge>
                            ) : (
                              <Badge variant="outline">No expiry</Badge>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Issued {formatK9Date(certification.issued_at)} - expires{' '}
                            {formatK9Date(certification.expires_at)}
                          </p>
                          {certification.notes ? (
                            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{certification.notes}</p>
                          ) : null}
                        </div>
                        <div className="shrink-0 sm:ml-4">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPendingDelete(certification)}
                          >
                            <IconMapper name="Trash2" size={14} className="mr-1.5" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
              <p className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">Add a certification</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cert-name">Certification</Label>
                  <Select value={typeChoice} onValueChange={setTypeChoice}>
                    <SelectTrigger id="cert-name" />
                    <SelectContent>
                      {types.map((type) => (
                        <SelectItem key={type} value={type}>
                          {certificationLabel(type)}
                        </SelectItem>
                      ))}
                      <SelectItem value={OTHER}>Other (type a name)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {isOther ? (
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="cert-custom">Custom name</Label>
                    <Input
                      id="cert-custom"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Crowd control"
                    />
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="cert-issued">Issued</Label>
                  <Input
                    id="cert-issued"
                    type="date"
                    value={draft.issued_at}
                    onChange={(e) => setDraft({ ...draft, issued_at: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cert-expires">Expires</Label>
                  <Input
                    id="cert-expires"
                    type="date"
                    min={draft.issued_at || undefined}
                    value={draft.expires_at}
                    onChange={(e) => setDraft({ ...draft, expires_at: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cert-notes">Notes</Label>
                  <Textarea
                    id="cert-notes"
                    rows={2}
                    value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                    placeholder="Certifying body, reference number"
                  />
                </div>
              </div>

              {error ? <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p> : null}

              <div className="mt-3 flex justify-end">
                <Button type="button" size="sm" onClick={addCertification} disabled={adding}>
                  <IconMapper name="Plus" size={14} className="mr-1.5" />
                  {adding ? 'Adding...' : 'Add certification'}
                </Button>
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Remove ${certificationLabel(pendingDelete?.name)} from ${dog.name}?`}
        description="The certification record is deleted. The expiry alert for this dog stops."
        confirmLabel="Remove certification"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </>
  );
}

export default CertificationDialog;
