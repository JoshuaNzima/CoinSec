import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { formatDate, resolutionMeta } from '../incentiveDisplay';
import type { BalanceDeductionRow } from '../incentiveTypes';

// ===================================================================
// Deduction history card (master Wave 3.1, Control Room)
// ===================================================================
// What has already been taken from this supervisor's month, and how each issue
// was closed. The old markup picked the outcome icon with its own switch on
// `resolution_type` and imported five lucide icons to do it; the label was never
// rendered, so an operator saw a colour and nothing else. `resolutionMeta`
// supplies both the icon and the wording.
// ===================================================================

interface Props {
  deductions: BalanceDeductionRow[];
}

export default function DeductionHistoryCard({ deductions }: Props) {
  if (deductions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent deductions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Nothing has been deducted from this month's balance.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent deductions</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {deductions.map((deduction) => {
            const meta = resolutionMeta(deduction.resolution_type);
            return (
              <li
                key={deduction.id}
                className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center dark:bg-gray-900/50"
              >
                <IconMapper name={meta.icon} size={18} className={meta.className} />
                <div className="flex-1">
                  <p className="text-sm text-gray-900 dark:text-gray-100">{deduction.reason}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {meta.label} - {formatDate(deduction.deducted_at)}
                  </p>
                </div>
                <p className="text-sm font-medium text-red-700 dark:text-red-400">
                  -{formatCurrencyMWK(deduction.deduction_amount)}
                </p>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
