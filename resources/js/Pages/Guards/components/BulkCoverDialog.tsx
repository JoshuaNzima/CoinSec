import React from 'react';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import { Button } from '@/Components/ui/button';
import Textarea from '@/Components/ui/textarea';
import type { GuardSiteOption } from '@/types/guards';

/** The site whose scheduled shifts are covered. */
export interface BulkCoverSubmission {
  siteId: number | null;
  notes: string;
}

/**
 * Control Room's bulk "mark covered" dialog.
 *
 * The endpoint marks every guard with a scheduled shift at the chosen site as
 * covered for today, regardless of zone or shift time.
 */
export default function BulkCoverDialog({
  open,
  sites,
  busy,
  onSubmit,
  onCancel,
}: {
  open: boolean;
  sites: GuardSiteOption[];
  busy: boolean;
  onSubmit: (submission: BulkCoverSubmission) => void;
  onCancel: () => void;
}) {
  const [siteId, setSiteId] = React.useState('');
  const [notes, setNotes] = React.useState('');

  // Reset each submission when the dialog opens.
  React.useEffect(() => {
    if (open) {
      setSiteId('');
      setNotes('');
    }
  }, [open]);

  const canSubmit = siteId !== '' && !busy;

  return (
    <Modal show={open} onClose={onCancel} maxWidth="md">
      <form
        className="space-y-4 bg-white p-4 text-gray-900 dark:bg-gray-900 dark:text-gray-100 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;
          onSubmit({
            siteId: siteId === '' ? null : Number(siteId),
            notes,
          });
        }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/30">
            <IconMapper name="ShieldCheck" size={20} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <h3 className="text-lg font-semibold">Mark as Covered</h3>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-400">
          Every guard with a scheduled shift at the selected site is marked present and covered for today. A guard who
          has genuinely checked in is left alone.
        </p>

        <div>
          <label htmlFor="cover-site" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Site
          </label>
          <select
            id="cover-site"
            value={siteId}
            onChange={(event) => setSiteId(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            <option value="">Select a site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.full_name}
              </option>
            ))}
          </select>
        </div>

        {siteId === '' ? (
          <p className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
            <IconMapper name="AlertCircle" size={16} />
            Pick a site to cover.
          </p>
        ) : null}

        <div>
          <label htmlFor="cover-notes" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Notes (optional)
          </label>
          <Textarea
            id="cover-notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Why this cover is being applied..."
            className="dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit} className="bg-emerald-600 hover:bg-emerald-700">
            {busy ? (
              <>
                <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                Confirming...
              </>
            ) : (
              'Confirm'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
