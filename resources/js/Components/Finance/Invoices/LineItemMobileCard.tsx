import React from 'react';
import { formatCurrencyMWK } from '@/Components/format';
import type { InvoiceLineItemInput } from './types';
import { lineTotal } from './invoiceTotals';

interface Props {
  item: InvoiceLineItemInput;
  onChange: (field: keyof InvoiceLineItemInput, value: string) => void;
  onRemove: () => void;
}

const inputClass =
  'mt-1 w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100';

export default function LineItemMobileCard({ item, onChange, onRemove }: Props) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-4 mb-4">
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">Description</label>
          <input
            value={item.description}
            onChange={(e) => onChange('description', e.target.value)}
            className={inputClass}
            placeholder="Describe the service or product"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">Quantity</label>
            <input
              type="number"
              min={1}
              value={item.quantity}
              onChange={(e) => onChange('quantity', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">Unit Price</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={item.unit_price}
              onChange={(e) => onChange('unit_price', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-gray-600 dark:text-gray-300">Line total</span>
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {formatCurrencyMWK(lineTotal(item))}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end">
        <button type="button" onClick={onRemove} className="text-red-600 hover:text-red-800 text-xs font-medium">
          Remove
        </button>
      </div>
    </div>
  );
}
