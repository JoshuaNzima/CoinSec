import { Card, CardContent } from '@/Components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { MONTH_OPTIONS, incentiveYearOptions } from '../incentiveDisplay';
import { applyBalanceFilters } from '../incentiveFilters';
import type { BalancePeriod } from '../incentiveTypes';

// ===================================================================
// Balance period filter card (master Wave 3.1, Control Room)
// ===================================================================
// New with this cluster. `SupervisorIncentiveBalanceController::index` has
// always read `year` and `month` from the request, and the page has always had
// a period it printed in its heading, but nothing in the interface could change
// either: the page held its one button, Export, with no handler, and the
// controller's defaults were the only month an operator could ever see.
//
// Changing either select re-requests the list through the Inertia router.
// ===================================================================

interface Props {
  period: BalancePeriod;
}

export default function BalancePeriodFilterCard({ period }: Props) {
  const years = incentiveYearOptions(period.year);

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <label htmlFor="balance-year" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Year
            </label>
            <Select
              value={String(period.year)}
              onValueChange={(value) => applyBalanceFilters(period, { year: Number(value) })}
            >
              <SelectTrigger id="balance-year" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <label htmlFor="balance-month" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Month
            </label>
            <Select
              value={String(period.month)}
              onValueChange={(value) => applyBalanceFilters(period, { month: Number(value) })}
            >
              <SelectTrigger id="balance-month" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
