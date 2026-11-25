import React from 'react';

export interface BudgetOption {
  id: number;
  name: string;
  category: string;
  budgeted_amount: number;
  fiscal_year: number;
  fiscal_month: number | null;
}

interface Props {
  budgets: BudgetOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}

export default function BudgetSelect({ budgets, value, onChange, error, required = true }: Props) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Budget{required ? ' *' : ' (optional)'}
      </label>
      <select
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
      >
        <option value="">{required ? 'Select a budget' : 'No budget (unbudgeted requisition)'}</option>
        {budgets.map((budget) => (
          <option key={budget.id} value={budget.id}>
            {budget.name} · {budget.category.replace(/_/g, ' ')} ·{' '}
            {budget.fiscal_month ? `${budget.fiscal_month}/${budget.fiscal_year}` : budget.fiscal_year}
          </option>
        ))}
      </select>
      {budgets.length === 0 && (
        <p className="mt-1 text-sm text-gray-500">
          No active budgets are available. You can still submit this requisition without a budget.
        </p>
      )}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
