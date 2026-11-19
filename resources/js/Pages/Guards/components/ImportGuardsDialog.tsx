import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { safeRoute } from '@/utils/route';

/** What the page needs to build the import request body. */
export interface ImportSubmission {
  file: File;
  allowUpdates: boolean;
}

interface ImportGuardsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  processing: boolean;
  /** The mode's own template endpoint, resolved by `guardActionRoutes`. */
  templateRoute: string | null;
  onSubmit: (submission: ImportSubmission) => void;
}

/**
 * Bulk guard import from a spreadsheet.
 *
 * The template download is a plain link rather than an Inertia visit, because
 * the response is a file the browser should save, not a page. Which template a
 * mode downloads is the caller's business: Control Room and Admin each serve
 * their own, so the route arrives as a prop rather than being named here.
 */
export default function ImportGuardsDialog({
  open,
  onOpenChange,
  processing,
  templateRoute,
  onSubmit,
}: ImportGuardsDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [allowUpdates, setAllowUpdates] = useState(false);

  useEffect(() => {
    if (!open) return;

    setFile(null);
    setAllowUpdates(false);
  }, [open]);

  const templateUrl = templateRoute === null ? null : safeRoute(templateRoute);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="Upload" size={20} className="text-coin-500" />
            Import guards
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/60">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Template</h4>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Download the spreadsheet template so the columns match what the importer expects.
            </p>
            {templateUrl ? (
              <Button asChild variant="outline" className="mt-3 w-full">
                <a href={templateUrl} download>
                  <IconMapper name="Download" size={16} className="mr-2" />
                  Download template
                </a>
              </Button>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="guards-import-file">Spreadsheet *</Label>
            <input
              id="guards-import-file"
              type="file"
              accept=".xlsx,.xls"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-coin-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-coin-900 dark:text-gray-300 dark:file:bg-coin-900/30 dark:file:text-coin-200"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/60">
            <input
              type="checkbox"
              checked={allowUpdates}
              onChange={(event) => setAllowUpdates(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-coin-700 focus:ring-coin-500 dark:border-gray-700"
            />
            <span>
              <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">
                Update existing guards when duplicates are found
              </span>
              <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                If unchecked, duplicate rows are skipped.
              </span>
            </span>
          </label>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              if (file) onSubmit({ file, allowUpdates });
            }}
            disabled={!file || processing}
          >
            {processing ? 'Importing...' : 'Import guards'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
