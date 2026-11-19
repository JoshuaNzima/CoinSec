import React from 'react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

/**
 * The statuses the supervisor controller filters on. These are the values the
 * `attendance` table stores, so the option list is the report's own vocabulary
 * rather than a display preference.
 */
const SUPERVISOR_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'absent', label: 'Absent' },
] as const;

const selectClass =
  'w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg ' +
  'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ' +
  'focus:ring-2 focus:ring-coin-500 text-sm';

/** The supervisor day's filter row: a date, a status and a guard search. */
export default function SupervisorAttendanceFilter({
  date,
  status,
  search,
  maxDate,
  onDateChange,
  onStatusChange,
  onSearchChange,
  onApply,
}: {
  date: string;
  status: string;
  search: string;
  maxDate: string;
  onDateChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onApply: () => void;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="space-y-1.5 sm:w-48">
            <Label htmlFor="supervisor-attendance-date">Date</Label>
            <Input
              id="supervisor-attendance-date"
              type="date"
              value={date}
              max={maxDate}
              onChange={(event) => onDateChange(event.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:w-44">
            <Label htmlFor="supervisor-attendance-status">Status</Label>
            <select
              id="supervisor-attendance-status"
              value={status}
              onChange={(event) => onStatusChange(event.target.value)}
              className={selectClass}
            >
              {SUPERVISOR_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:w-56">
            <Label htmlFor="supervisor-attendance-search">Search</Label>
            <Input
              id="supervisor-attendance-search"
              type="text"
              value={search}
              placeholder="Guard name"
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && onApply()}
            />
          </div>

          <Button onClick={onApply}>Apply</Button>
        </div>
      </CardContent>
    </Card>
  );
}
