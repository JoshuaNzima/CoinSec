import { Card, CardContent } from '@/Components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { MONTH_OPTIONS, incentiveYearOptions } from '../incentiveDisplay';
import { applySupervisorFilters } from '../incentiveFilters';
import type { SupervisorServerFilters } from '../incentiveTypes';

// ===================================================================
// Supervisor filter card (master Wave 3.1, Control Room)
// ===================================================================
// Year, month and status. The old control kept three `useState` copies of the
// filters, then only sent them when "Apply Filters" was pressed - so the table
// under it could disagree with the selects above it until the button was hit,
// and pressing it navigated with `window.location.href`, reloading the document.
// Each select now sends its change immediately through the Inertia router.
//
// The year list was the literal `[2024, 2025, 2026]`; `incentiveYearOptions`
// builds it from the current year and adds the selected one when a historical
// record sits outside the window.
// ===================================================================

interface Props {
  filters: SupervisorServerFilters;
}

export default function SupervisorFilterCard({ filters }: Props) {
  const selectedYear = Number(filters.year);
  const years = incentiveYearOptions(Number.isFinite(selectedYear) ? selectedYear : undefined);

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <label htmlFor="supervisor-year" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Year
            </label>
            <Select
              value={String(filters.year)}
              onValueChange={(value) => applySupervisorFilters(filters, { year: value })}
            >
              <SelectTrigger id="supervisor-year" className="mt-1">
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
            <label htmlFor="supervisor-month" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Month
            </label>
            <Select
              value={String(filters.month)}
              onValueChange={(value) => applySupervisorFilters(filters, { month: value })}
            >
              <SelectTrigger id="supervisor-month" className="mt-1">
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

          <div className="flex-1">
            <label htmlFor="supervisor-status" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Status
            </label>
            <Select
              value={filters.status || 'all'}
              onValueChange={(value) => applySupervisorFilters(filters, { status: value })}
            >
              <SelectTrigger id="supervisor-status" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
