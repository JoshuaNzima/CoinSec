import React, { useMemo } from 'react';
import { Button } from '@/Components/ui/button';
import RosterFieldError from '../RosterFieldError';
import {
  QUICK_ENTRY_DAY_FULL_LABELS,
  QUICK_ENTRY_DAY_LABELS,
  quickEntryWeekDates,
  toggledInList,
} from '../quickEntryForm';
import type { RosterQuickEntryFormBinding } from '../quickEntryTypes';

// ===================================================================
// Quick entry - bulk day picker (master Wave 3.1, Control Room cluster)
// ===================================================================
// Which days of the week the bulk entry writes for. Three defects lived in the
// old inline version and are gone here:
//
//  1. It selected by weekday *index* (`selectedDayIndices`) and mapped those
//     indices back to dates on submit, so the selection was meaningless without
//     the week array beside it - and the array was rebuilt on every render from
//     `toISOString().split('T')[0]`, i.e. in UTC, so a viewer west of Greenwich
//     saw every date one day ahead of the day it wrote.
//  2. Its labels were `['Sun','Mon',...]` while the dates under them started on
//     Monday, so each button sat under the wrong weekday name. Both arrays in
//     `quickEntryForm.ts` are Monday-first now, like `quickEntryWeekDates`.
//  3. Its "Default (Sun)" shortcut read `guard.default_off_day`. The column
//     exists (`guards.default_off_day`, `0` = Sunday) but `RosterController::index`
//     never selected it, so the button could not render; and it mapped the
//     weekday through the *index* array rather than through the weekday itself,
//     which would have ticked Monday for a Sunday. Both are fixed: the
//     controller sends the column (Revision 19), and `defaultOffDate` below
//     resolves the weekday to its date in this Monday-first week.
//
// The selection is held as the dates themselves (`Y-m-d`), which is the key the
// bulk endpoint validates, so a submit sends exactly what is ticked.
// ===================================================================

export interface QuickEntryDayPickerProps {
  form: RosterQuickEntryFormBinding;
  /** The Monday the picker works from - the page's week, if it has one. */
  weekStart?: string;
  /**
   * The selected guard's standing off day, when exactly one guard is selected.
   *
   * `0` = Sunday, as `guards.default_off_day` and `RotaResolver` both read it.
   */
  defaultOffDay?: number | null;
  /** Namespace for the seven control ids. */
  idPrefix: string;
}

export default function QuickEntryDayPicker({ form, weekStart, defaultOffDay, idPrefix }: QuickEntryDayPickerProps) {
  const { data, setData, errors } = form;
  const weekDates = useMemo(() => quickEntryWeekDates(weekStart), [weekStart]);
  const selected = data.dates;
  const allSelected = weekDates.every((date) => selected.includes(date));

  // The dates are Monday-first and `default_off_day` is Sunday-first, so the
  // weekday is rotated into the array's order rather than used as its index.
  const defaultOffIndex = defaultOffDay === null || defaultOffDay === undefined ? null : (defaultOffDay + 6) % 7;
  const defaultOffDate = defaultOffIndex === null ? null : weekDates[defaultOffIndex];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Days ({selected.length} selected)
        </span>
        <div className="flex gap-1">
          {defaultOffDate && defaultOffIndex !== null ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setData('dates', toggledInList(selected, defaultOffDate))}
            >
              {`Default (${QUICK_ENTRY_DAY_LABELS[defaultOffIndex]})`}
            </Button>
          ) : null}
          <Button type="button" variant="secondary" size="sm" onClick={() => setData('dates', weekDates)}>
            {allSelected ? 'All selected' : 'Select all'}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setData('dates', [])}>
            Clear
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDates.map((date, index) => {
          const isSelected = selected.includes(date);
          return (
            <button
              key={date}
              type="button"
              id={`${idPrefix}-day-${date}`}
              aria-pressed={isSelected}
              onClick={() => setData('dates', toggledInList(selected, date))}
              title={`${QUICK_ENTRY_DAY_FULL_LABELS[index]} ${date}`}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-md border p-2 text-xs transition ${
                isSelected
                  ? 'border-coin-700 bg-coin-700 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
              }`}
            >
              <span className="font-semibold">{QUICK_ENTRY_DAY_LABELS[index]}</span>
              <span className="text-[10px] opacity-80">{date.slice(5)}</span>
            </button>
          );
        })}
      </div>
      <RosterFieldError message={errors.dates} />
    </div>
  );
}
