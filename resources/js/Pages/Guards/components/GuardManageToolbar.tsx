import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { safeRoute } from '@/utils/route';
import type { GuardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import type { GuardModeFeatures } from '@/Pages/Guards/guardModes';

/**
 * The management mode's page-header actions: register a guard, sweep a client
 * or zone to "covered", export the filtered list, import a spreadsheet.
 *
 * Export is a plain navigation rather than an Inertia visit, because the
 * response is a CSV stream - so it opens the mode's own export route with the
 * filters the operator has applied, and the browser saves the file. Import is
 * a dialog, so the toolbar only raises the intent and the page owns the modal.
 */
export default function GuardManageToolbar({
  features,
  routes,
  exportQuery,
  busy,
  onAdd,
  onBulkCover,
  onImport,
}: {
  features: GuardModeFeatures;
  routes: GuardActionRoutes;
  /** The active filters, carried to the export so it matches the list. */
  exportQuery?: Record<string, string | number> | null;
  busy: boolean;
  onAdd: () => void;
  onBulkCover: () => void;
  onImport: () => void;
}) {
  const exportUrl = (() => {
    if (routes.exportList === null) return null;
    const params = new URLSearchParams(
      Object.entries(exportQuery ?? {})
        .filter(([, value]) => value !== '' && value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)]),
    );
    const query = params.toString();
    return query === '' ? safeRoute(routes.exportList) : `${safeRoute(routes.exportList)}?${query}`;
  })();

  return (
    <>
      {features.bulkCover && routes.bulkCover !== null ? (
        <Button type="button" variant="outline" onClick={onBulkCover} disabled={busy}>
          <IconMapper name="ShieldCheck" size={16} className="mr-2" />
          Mark Covered
        </Button>
      ) : null}

      {features.importExport ? (
        <>
          {exportUrl ? (
            <Button asChild variant="outline">
              <a href={exportUrl} target="_blank" rel="noreferrer">
                <IconMapper name="Download" size={16} className="mr-2" />
                Export
              </a>
            </Button>
          ) : null}

          <Button type="button" variant="outline" onClick={onImport} disabled={busy}>
            <IconMapper name="Upload" size={16} className="mr-2" />
            Import
          </Button>
        </>
      ) : null}

      {features.addGuard ? (
        <Button type="button" onClick={onAdd} disabled={busy}>
          <IconMapper name="Plus" size={16} className="mr-2" />
          Add Guard
        </Button>
      ) : null}
    </>
  );
}
