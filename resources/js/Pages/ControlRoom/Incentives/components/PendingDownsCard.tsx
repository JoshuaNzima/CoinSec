import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { formatDate } from '../incentiveDisplay';
import type { PendingDownRow } from '../incentiveTypes';

// ===================================================================
// Pending downs card (master Wave 3.1, Control Room)
// ===================================================================
// The unresolved issues that become deductions if they are not closed by end of
// day - the whole reason this page exists, since the supervisor is the one who
// can still prevent the deduction.
//
// The old markup only rendered it above zero, which is right, but its rows were
// on `bg-slate-800/50` with `text-white` titles and no `dark:` pair: legible in
// the dark theme and invisible in the light one. The rows now use the token
// layer with both themes.
// ===================================================================

interface Props {
  downs: PendingDownRow[];
  count: number;
  potentialDeduction: number;
}

export default function PendingDownsCard({ downs, count, potentialDeduction }: Props) {
  if (count === 0) return null;

  return (
    <Card className="border-l-4 border-l-amber-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg text-amber-700 dark:text-amber-300">
          <IconMapper name="alert-circle" size={20} />
          Pending issues ({count})
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Resolve these before end of day to avoid deductions. {formatCurrencyMWK(potentialDeduction)} is at stake.
        </p>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {downs.map((down) => (
            <li
              key={down.id}
              className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-gray-900/50"
            >
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">{down.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {[down.guard?.name, down.site?.name, formatDate(down.created_at)].filter(Boolean).join(' - ')}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium text-red-700 dark:text-red-400">
                  -{formatCurrencyMWK(down.potential_deduction)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">if unresolved</p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
