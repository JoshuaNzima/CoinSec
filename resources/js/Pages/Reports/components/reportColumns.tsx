import React from 'react';
import type { GeneratedReportRow } from '@/types/reports';
import StatusBadge from './StatusBadge';

// ===================================================================
// Custom report generator - column specs
// ===================================================================
// The generator's four report types have four different column sets. Before
// this the page carried four near-identical 40-line `<table>` blocks and a
// `switch` to pick between them; the columns are data now, and one table
// renders whichever spec the selected type resolves to.
//
// `render` is optional: a column with no `render` prints `generatedText`.
// ===================================================================

/** One column of a generated report. */
export interface GeneratedColumn {
  /** The row key the cell reads (or, with `render`, the column's identity). */
  key: string;
  /** The table header label. */
  label: string;
  /** Right-align a numeric column (design contract 6.2.2). */
  align?: 'left' | 'right';
  /** A custom cell. Falls back to `generatedText` when omitted. */
  render?: (row: GeneratedReportRow) => React.ReactNode;
}

/**
 * A cell's text. The generator's payload is deliberately open
 * (`GeneratedReportRow`), so a key the server did not send, or sent as null,
 * prints an em dash rather than the string "undefined".
 */
export function generatedText(row: GeneratedReportRow, key: string): string {
  const value = row[key];
  if (value === null || value === undefined || value === '') {
    return '\u2014';
  }
  return String(value);
}

/** `23.5` -> `23.5h`. Blank stays an em dash. */
function withUnit(row: GeneratedReportRow, key: string, unit: string): string {
  const text = generatedText(row, key);
  return text === '\u2014' ? text : `${text}${unit}`;
}

const generatedStatusCell = (row: GeneratedReportRow): React.ReactNode => (
  <StatusBadge value={String(row.status ?? '')} />
);

/** The column set per report type, keyed by the `reportTypes` option id. */
export const GENERATOR_COLUMNS: Record<string, GeneratedColumn[]> = {
  attendance: [
    { key: 'date', label: 'Date' },
    { key: 'guard_name', label: 'Guard' },
    { key: 'site_name', label: 'Site' },
    { key: 'check_in', label: 'Check In' },
    { key: 'check_out', label: 'Check Out' },
    { key: 'hours_worked', label: 'Hours', align: 'right' },
    { key: 'status', label: 'Status', render: generatedStatusCell },
  ],
  shifts: [
    { key: 'date', label: 'Date' },
    { key: 'guard_name', label: 'Guard' },
    { key: 'site_name', label: 'Site' },
    { key: 'shift_type', label: 'Type' },
    {
      key: 'time',
      label: 'Time',
      render: (row) => `${generatedText(row, 'start_time')} - ${generatedText(row, 'end_time')}`,
    },
    { key: 'duration', label: 'Duration', align: 'right', render: (row) => withUnit(row, 'duration', 'h') },
    { key: 'status', label: 'Status', render: generatedStatusCell },
  ],
  guard_performance: [
    { key: 'guard_name', label: 'Guard' },
    { key: 'total_shifts', label: 'Total Shifts', align: 'right' },
    { key: 'on_time_shifts', label: 'On Time', align: 'right' },
    { key: 'late_shifts', label: 'Late', align: 'right' },
    { key: 'absent_shifts', label: 'Absent', align: 'right' },
    {
      key: 'attendance_rate',
      label: 'Attendance Rate',
      align: 'right',
      render: (row) => withUnit(row, 'attendance_rate', '%'),
    },
    { key: 'average_hours', label: 'Avg Hours', align: 'right' },
  ],
  site_coverage: [
    { key: 'site_name', label: 'Site' },
    { key: 'total_shifts', label: 'Total Shifts', align: 'right' },
    { key: 'completed_shifts', label: 'Completed', align: 'right' },
    { key: 'cancelled_shifts', label: 'Cancelled', align: 'right' },
    {
      key: 'coverage_rate',
      label: 'Coverage Rate',
      align: 'right',
      render: (row) => withUnit(row, 'coverage_rate', '%'),
    },
    { key: 'average_shifts_per_day', label: 'Avg Shifts/Day', align: 'right' },
  ],
};

/** The columns for a report type. An unknown type yields no columns. */
export function generatorColumns(reportType: string): GeneratedColumn[] {
  return GENERATOR_COLUMNS[reportType] ?? [];
}

/** One cell: the column's own `render`, or its plain text value. */
export function renderGeneratedCell(column: GeneratedColumn, row: GeneratedReportRow): React.ReactNode {
  if (column.render) {
    return column.render(row);
  }
  return generatedText(row, column.key);
}

/**
 * Which optional filter the generator offers for a report type.
 *
 * A report type is only offered the filters its query actually reads
 * (`ReportsController::generate*Report`): guard performance groups by guard,
 * site coverage groups by site, and the attendance and shift queries read
 * both. Showing a filter the query ignores would silently change nothing.
 */
export interface GeneratorFilterVisibility {
  guard: boolean;
  site: boolean;
}

const GENERATOR_FILTERS: Record<string, GeneratorFilterVisibility> = {
  attendance: { guard: true, site: true },
  shifts: { guard: true, site: true },
  guard_performance: { guard: true, site: false },
  site_coverage: { guard: false, site: true },
};

/** The filters to show for a report type. An unknown type offers none. */
export function generatorFilterVisibility(reportType: string): GeneratorFilterVisibility {
  return GENERATOR_FILTERS[reportType] ?? { guard: false, site: false };
}
