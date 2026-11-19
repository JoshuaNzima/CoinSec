import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import IconMapper from '@/Components/IconMapper';
import { countLabel } from '../qrCodeDisplay';
import type { QrTab } from '../qrCodeTypes';

// ===================================================================
// QR code tab switch (master Wave 3.1, Control Room cluster)
// ===================================================================
// The two-list switch. The old page hand-rolled two `<button>`s and a
// `border-b-2` active/inactive class pair, each with its own copy of the
// `border-coin-600 text-coin-700 dark:text-coin-400` string - and no keyboard
// semantics at all. These are the shared `Tabs` primitives now, with the counts
// in the labels so the reader can see how much sits behind each tab before
// switching (standard S2).
// ===================================================================

/** Narrows the primitive's string value back to this page's two tabs. */
function isQrTab(value: string): value is QrTab {
  return value === 'sites' || value === 'checkpoints';
}

export interface QrTabNavProps {
  value: QrTab;
  siteCount: number;
  checkpointCount: number;
  onChange: (tab: QrTab) => void;
}

export default function QrTabNav({ value, siteCount, checkpointCount, onChange }: QrTabNavProps) {
  const handleChange = (next: string) => {
    if (isQrTab(next)) onChange(next);
  };

  return (
    <Tabs value={value} onValueChange={handleChange} className="mb-6">
      <TabsList>
        <TabsTrigger value="sites" className="gap-1.5">
          <IconMapper name="MapPin" size={14} />
          Site QR Codes ({countLabel(siteCount, 'site')})
        </TabsTrigger>
        <TabsTrigger value="checkpoints" className="gap-1.5">
          <IconMapper name="QrCode" size={14} />
          Checkpoint QR Codes ({countLabel(checkpointCount, 'checkpoint')})
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
