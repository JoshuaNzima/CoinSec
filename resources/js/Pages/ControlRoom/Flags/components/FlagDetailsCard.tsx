import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { flagStatusClasses, flagStatusLabel, flagTargetName, flagTypeLabel, formatFlagDate } from '../flagDisplay';
import type { FlagRow } from '../flagTypes';

// ===================================================================
// Flag details card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The read-only half of the detail view. The same eight fields were spelled out
// twice - once in `Show.tsx` and once in the unreferenced `ReviewFlagModal.tsx`
// - and had already drifted (one guarded the review date, the other did not).
// One definition now; both surfaces read it.
// ===================================================================

/** One labelled field in the details grid. */
function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-1 break-words text-gray-900 dark:text-gray-100">{children}</div>
    </div>
  );
}

export interface FlagDetailsCardProps {
  flag: FlagRow;
}

export default function FlagDetailsCard({ flag }: FlagDetailsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Flag" size={20} className="text-coin-500" />
          Flag Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <DetailField label="Status">
          <Badge className={flagStatusClasses(flag.status)}>{flagStatusLabel(flag.status)}</Badge>
        </DetailField>

        <DetailField label="Flagged Item">{flagTargetName(flag)}</DetailField>

        <DetailField label="Type">{flagTypeLabel(flag.flaggable_type)}</DetailField>

        <DetailField label="Reason">{flag.reason || '—'}</DetailField>

        <DetailField label="Details">
          <span className="whitespace-pre-wrap">{flag.details || '—'}</span>
        </DetailField>

        <DetailField label="Reported By">
          {flag.reporter?.name || '—'} on {formatFlagDate(flag.created_at)}
        </DetailField>

        {flag.reviewer && (
          <DetailField label="Reviewed By">
            {flag.reviewer.name} on {formatFlagDate(flag.review_date)}
          </DetailField>
        )}

        {flag.review_notes && <DetailField label="Review Notes">{flag.review_notes}</DetailField>}
      </CardContent>
    </Card>
  );
}
