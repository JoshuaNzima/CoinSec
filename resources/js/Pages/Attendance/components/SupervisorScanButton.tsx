import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import ScannerModal, { type ActiveScanLock } from '@/Components/Scanner/ScannerModal';

/**
 * The supervisor day's page-level action: open the site scanner.
 *
 * It owns the scanner's open state rather than the page, so the page shell
 * carries no supervisor-only state and the button and its modal stay one
 * concern.
 */
export default function SupervisorScanButton({ activeScan }: { activeScan: ActiveScanLock | null }) {
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setScannerOpen(true)}>
        <IconMapper name="ScanLine" size={16} className="mr-2" />
        Scan Site
      </Button>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} activeScan={activeScan} />
    </>
  );
}
