import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

/**
 * The supervisor dashboard's date range and its three export actions.
 *
 * The range is applied through the page (an Inertia `router.get` with
 * `preserveState`), and the exports open a download URL in a new tab. The
 * export URLs are resolved by the page, which reports a missing route rather
 * than opening a blank tab (design contract 5.2.3).
 */
export default function SupervisorRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  onApply,
  onExportPdf,
  onExportCsv,
  onEmail,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onApply: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onEmail: () => void;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reports-from-date">From Date</Label>
              <Input
                id="reports-from-date"
                type="date"
                value={from}
                onChange={(e) => onFromChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reports-to-date">To Date</Label>
              <Input
                id="reports-to-date"
                type="date"
                value={to}
                onChange={(e) => onToChange(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={onApply}>Apply</Button>
            <Button variant="outline" onClick={onExportPdf}>
              <IconMapper name="FileText" size={16} className="mr-1.5" />
              PDF
            </Button>
            <Button variant="outline" onClick={onExportCsv}>
              <IconMapper name="Download" size={16} className="mr-1.5" />
              CSV
            </Button>
            <Button variant="outline" onClick={onEmail}>
              <IconMapper name="Mail" size={16} className="mr-1.5" />
              Email
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
