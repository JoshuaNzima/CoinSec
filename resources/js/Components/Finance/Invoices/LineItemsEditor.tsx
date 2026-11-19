import React from 'react';
import type { InvoiceLineItemInput } from './types';
import { emptyLineItem } from './invoiceTotals';
import LineItemDesktopRow from './LineItemDesktopRow';
import LineItemMobileCard from './LineItemMobileCard';

interface Props {
  items: InvoiceLineItemInput[];
  onChange: (items: InvoiceLineItemInput[]) => void;
  onLoadClientServices?: () => void;
  canLoadClientServices?: boolean;
  loadingServices?: boolean;
}

/**
 * Shared line-item editor used by both the create and edit invoice modals
 * (Phase 4.3). Fully controlled: every mutation emits the next array through
 * `onChange` so the parent owns form state and totals.
 */
export default function LineItemsEditor({
  items,
  onChange,
  onLoadClientServices,
  canLoadClientServices = false,
  loadingServices = false,
}: Props) {
  const addItem = () => onChange([...items, emptyLineItem()]);

  const removeItem = (index: number) => onChange(items.filter((_, i) => i !== index));

  const updateItem = (index: number, field: keyof InvoiceLineItemInput, value: string) => {
    const next = [...items];
    next[index] = {
      ...next[index],
      [field]: field === 'description' ? value : Number(value) || 0,
    };
    onChange(next);
  };

  const servicesDisabled = !canLoadClientServices || loadingServices;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 space-y-3 bg-white dark:bg-gray-900">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Line Items</h3>
        <div className="flex items-center gap-2">
          {onLoadClientServices && (
            <button
              type="button"
              onClick={onLoadClientServices}
              disabled={servicesDisabled}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                servicesDisabled
                  ? 'bg-gray-200 text-gray-500 border-gray-300 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'
                  : 'bg-coin-700 text-white border-coin-700 hover:bg-coin-600'
              }`}
            >
              {loadingServices ? 'Loading…' : 'Load Client Services'}
            </button>
          )}
          <button
            type="button"
            onClick={addItem}
            className="px-3 py-1.5 bg-emerald-600 text-white rounded-full text-sm hover:bg-emerald-700"
          >
            + Add Item
          </button>
        </div>
      </div>

      <div className="overflow-x-auto md:overflow-x-hidden">
        <div className="md:hidden">
          {items.map((item, i) => (
            <LineItemMobileCard
              key={i}
              item={item}
              onChange={(field, value) => updateItem(i, field, value)}
              onRemove={() => removeItem(i)}
            />
          ))}
        </div>

        <div className="hidden md:block">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-3 py-2 text-left text-gray-700 dark:text-gray-300">Description</th>
                <th className="px-3 py-2 text-right text-gray-700 dark:text-gray-300 w-24">Qty</th>
                <th className="px-3 py-2 text-right text-gray-700 dark:text-gray-300 w-32">Unit Price</th>
                <th className="px-3 py-2 text-right text-gray-700 dark:text-gray-300 w-32">Total</th>
                <th className="px-3 py-2 text-center text-gray-700 dark:text-gray-300 w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {items.map((item, i) => (
                <LineItemDesktopRow
                  key={i}
                  item={item}
                  onChange={(field, value) => updateItem(i, field, value)}
                  onRemove={() => removeItem(i)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
