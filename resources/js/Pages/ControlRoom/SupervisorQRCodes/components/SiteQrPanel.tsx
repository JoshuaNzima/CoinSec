import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import SiteQrRow from './SiteQrRow';
import type { QrSite } from '../qrCodeTypes';

// ===================================================================
// Site QR panel (master Wave 3.1, Control Room cluster)
// ===================================================================
// One of the two site lists: the ones with a QR and the ones without. The page
// used to write both out in full - two `Card`s of 40-odd lines each, differing
// only in their heading, their empty message and which of the two action pairs
// the row carried. They are one component with a `variant` now, so a change to
// the row lands in both lists at once.
// ===================================================================

export interface SiteQrPanelProps {
  title: string;
  description: string;
  sites: QrSite[];
  variant: 'withQr' | 'withoutQr';
  /** Shown in place of the rows when the list is empty. */
  emptyMessage: string;
  onPrint: (site: QrSite) => void;
  /** Optional footer, used by the "needing QR" panel for its bulk action. */
  footer?: React.ReactNode;
}

export default function SiteQrPanel({
  title,
  description,
  sites,
  variant,
  emptyMessage,
  onPrint,
  footer,
}: SiteQrPanelProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{description}</p>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 space-y-3 overflow-y-auto">
          {sites.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</p>
          ) : (
            sites.map((site) => (
              <SiteQrRow key={site.id} site={site} variant={variant} onPrint={onPrint} />
            ))
          )}
        </div>

        {footer && (
          <div className="mt-4 border-t pt-4 dark:border-gray-700">{footer}</div>
        )}
      </CardContent>
    </Card>
  );
}
