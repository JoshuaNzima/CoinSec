import React from 'react';
import { formatCurrencyMWK } from '@/Components/format';
import type { InvoiceLineItemInput } from './types';
import { lineTotal } from './invoiceTotals';

interface Props {
  item: InvoiceLineItemInput;
  onChange: (field: keyof InvoiceLineItemInput, value: string | boolean) => void;
  onRemove: () => void;
}

const inputClass =
  'mt-2 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-coin-500 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

export default function LineItemMobileCard({ item, onChange, onRemove }: Props) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-4 mb-4">
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <input
            value={item.description}
            onChange={(e) => onChange('description', e.target.value)}
            className={inputClass}
            placeholder="Describe the service or product"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantity</label>
            <input
              type="number"
              min={1}
              value={item.quantity}
              onChange={(e) => onChange('quantity', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Unit price</label>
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

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">VAT treatment</label>
          <select
            value={item.tax_category ?? 'standard'}
            onChange={(e) => onChange('tax_category', e.target.value)}
            className={inputClass}
          >
            <option value="standard">Standard-rated</option>
            <option value="zero_rated">Zero-rated</option>
            <option value="exempt">Exempt</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={Boolean(item.price_includes_vat)}
            disabled={(item.tax_category ?? 'standard') !== 'standard'}
            onChange={(e) => onChange('price_includes_vat', e.target.checked)}
            className="rounded border-gray-300 text-coin-700 focus:ring-coin-600"
          />
          Price includes VAT
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-gray-600 dark:text-gray-300">Line total</span>
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {formatCurrencyMWK(lineTotal(item))}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end">
        <button
          type="button"
          onClick={onRemove}
          className="min-h-10 rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-800 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:text-red-300"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
