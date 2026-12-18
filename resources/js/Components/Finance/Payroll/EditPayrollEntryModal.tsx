import React, { useState } from 'react';
import type { ManualLine } from '@/types';

interface Entry {
  id: number;
  payee_type: 'user' | 'guard';
  payee_id: number;
  payee_name?: string | null;
  base_amount: string;
  days_worked?: number;
  holiday_days?: number;
  overtime_days?: number;
  absent_days?: number;
  daily_rate?: number | string;
  allowances?: {
    task_allowances?: unknown;
    overtime?: number;
    manual_additions?: ManualLine[];
  } | null;
  deductions?: {
    advance?: number;
    absence?: number;
    lecture_absence?: number;
    uniform_deposit?: number;
    manual_deductions?: ManualLine[];
  } | null;
  gross: string;
  net: string;
  notes?: string;
}

interface Props {
  entry: Entry;
  workbookFormula?: boolean;
  onClose: () => void;
  error?: string | null;
  isSaving?: boolean;
  onSave: (payload: {
    overtime_amount: number;
    days_worked: number;
    holiday_days: number;
    overtime_days: number;
    absent_days: number;
    advance_amount: number;
    lecture_deduction?: number;
    uniform_deduction?: number;
    manual_additions: ManualLine[];
    manual_deductions: ManualLine[];
    notes: string;
  }) => void;
}

export default function EditPayrollEntryModal({
  entry,
  workbookFormula = false,
  onClose,
  onSave,
  error,
  isSaving = false,
}: Props) {
  const [daysWorked, setDaysWorked] = useState(String(entry.days_worked ?? 0));
  const [holidayDays, setHolidayDays] = useState(String(Math.floor(entry.holiday_days ?? 0)));
  const [overtimeDays, setOvertimeDays] = useState(String(Math.floor(entry.overtime_days ?? 0)));
  const [absentDays, setAbsentDays] = useState(String(Math.floor(entry.absent_days ?? 0)));
  const [advanceAmount, setAdvanceAmount] = useState(String(entry.deductions?.advance ?? 0));
  const [lectureDeduction, setLectureDeduction] = useState(String(entry.deductions?.lecture_absence ?? 0));
  const [uniformDeduction, setUniformDeduction] = useState(String(entry.deductions?.uniform_deposit ?? 0));
  const [overtimeAmount, setOvertimeAmount] = useState(String(entry.allowances?.overtime ?? 0));
  const [manualAdditions, setManualAdditions] = useState<ManualLine[]>(entry.allowances?.manual_additions || []);
  const [manualDeductions, setManualDeductions] = useState<ManualLine[]>(entry.deductions?.manual_deductions || []);
  const [notes, setNotes] = useState<string>(entry.notes || '');

  const updateLine = (
    list: ManualLine[],
    setList: (l: ManualLine[]) => void,
    idx: number,
    field: 'label' | 'amount',
    value: string,
  ) => {
    const next = [...list];
    next[idx] = { ...next[idx], [field]: value };
    setList(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      overtime_amount: Number(overtimeAmount) || 0,
      days_worked: Number(daysWorked) || 0,
      holiday_days: Number(holidayDays) || 0,
      overtime_days: Number(overtimeDays) || 0,
      absent_days: Number(absentDays) || 0,
      advance_amount: Number(advanceAmount) || 0,
      ...(entry.payee_type === 'guard' && {
        lecture_deduction: Number(lectureDeduction) || 0,
        uniform_deduction: Number(uniformDeduction) || 0,
      }),
      manual_additions: manualAdditions,
      manual_deductions: manualDeductions,
      notes,
    });
  };

  const lineInput = (list: ManualLine[], setList: (l: ManualLine[]) => void, prefix: string) => (
    <div className="space-y-2">
      {list.map((line, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="text"
            value={line.label}
            onChange={(e) => updateLine(list, setList, idx, 'label', e.target.value)}
            placeholder="Label"
            className="flex-1 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={line.amount}
            onChange={(e) => updateLine(list, setList, idx, 'amount', e.target.value)}
            placeholder="0.00"
            className="w-28 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
          />
          <button
            type="button"
            onClick={() => setList(list.filter((_, i) => i !== idx))}
            className="text-red-600 hover:text-red-800 dark:text-red-400 text-sm"
            aria-label={`Remove ${prefix} ${idx + 1}`}
          >
            &times;
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setList([...list, { label: '', amount: 0 }])}
        className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-800 dark:text-emerald-400"
      >
        + Add {prefix}
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Payroll Entry</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {entry.payee_name || `${entry.payee_type} #${entry.payee_id}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {workbookFormula ? 'Daily rate' : 'Base pay'}
              </label>
              <input
                type="text"
                value={
                  entry.daily_rate
                    ? `${Number(entry.daily_rate).toLocaleString('en-MW', { maximumFractionDigits: 4 })} MWK per day`
                    : entry.base_amount
                }
                disabled
                className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm opacity-60"
              />
            </div>
            {workbookFormula ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Worked days</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={daysWorked}
                    onChange={(e) => setDaysWorked(e.target.value)}
                    className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Holiday days (HLD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={holidayDays}
                    onChange={(e) => setHolidayDays(e.target.value)}
                    className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Overtime days (OT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={overtimeDays}
                    onChange={(e) => setOvertimeDays(e.target.value)}
                    className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Absent days</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={absentDays}
                    onChange={(e) => setAbsentDays(e.target.value)}
                    className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Overtime amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={overtimeAmount}
                  onChange={(event) => setOvertimeAmount(event.target.value)}
                  className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                />
              </div>
            )}
          </div>

          {workbookFormula && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Worked and absent days are prefilled from attendance for guards. Workbook pay is the daily rate (monthly
              salary ÷ 31) multiplied by whole worked, holiday and overtime days, rounded to the nearest MWK 1,000.
              Half-day attendance is not counted as a worked or absent day. You can correct these counts before
              processing salary.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Manual Additions
              </label>
              {lineInput(manualAdditions, setManualAdditions, 'Addition')}
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Manual additions and profile/task allowances are added after PAYE and do not increase gross pay.
                Overtime remains taxable.
              </p>
              {workbookFormula && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Day shift salary', 'Incentive'].map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setManualAdditions([...manualAdditions, { label, amount: 0 }])}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      Add {label.toLowerCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              {workbookFormula && (
                <>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Advance for this run (MWK)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={advanceAmount}
                    onChange={(event) => setAdvanceAmount(event.target.value)}
                    className="mb-3 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                  />
                </>
              )}
              {entry.payee_type === 'guard' && (
                <div className="mb-3 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Missed training lecture deduction (MWK)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={lectureDeduction}
                      onChange={(event) => setLectureDeduction(event.target.value)}
                      className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Uniform deposit deduction (refundable on return) (MWK)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={uniformDeduction}
                      onChange={(event) => setUniformDeduction(event.target.value)}
                      className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                </div>
              )}
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Manual deductions (including external maize loans)
              </label>
              {lineInput(manualDeductions, setManualDeductions, 'Deduction')}
              <button
                type="button"
                onClick={() =>
                  setManualDeductions([...manualDeductions, { label: 'Maize loan (external)', amount: 0 }])
                }
                className="mt-2 inline-flex items-center rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Add maize loan deduction
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              className="w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
