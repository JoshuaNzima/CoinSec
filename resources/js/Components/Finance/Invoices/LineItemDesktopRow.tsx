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
  'min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-coin-500 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

export default function LineItemDesktopRow({ item, onChange, onRemove }: Props) {
  return (
    <tr>
      <td className="px-3 py-3">
        <input
          value={item.description}
          onChange={(e) => onChange('description', e.target.value)}
          className={inputClass}
          placeholder="Describe the service or product"
          aria-label="Line item description"
        />
      </td>
      <td className="px-3 py-3 text-right">
        <input
          type="number"
          min={1}
          value={item.quantity}
          onChange={(e) => onChange('quantity', e.target.value)}
          className={`${inputClass} text-right`}
          aria-label="Line item quantity"
        />
      </td>
      <td className="px-3 py-3 text-right">
        <input
          type="number"
          min={0}
          step="0.01"
          value={item.unit_price}
          onChange={(e) => onChange('unit_price', e.target.value)}
          className={`${inputClass} text-right`}
          aria-label="Line item unit price"
        />
        <label className="mt-2 flex items-center justify-end gap-2 text-xs text-gray-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={Boolean(item.price_includes_vat)}
            disabled={(item.tax_category ?? 'standard') !== 'standard'}
            onChange={(e) => onChange('price_includes_vat', e.target.checked)}
            className="rounded border-gray-300 text-coin-700 focus:ring-coin-600"
          />
          Price includes VAT
        </label>
      </td>
      <td className="px-3 py-3">
        <select
          value={item.tax_category ?? 'standard'}
          onChange={(e) => onChange('tax_category', e.target.value)}
          className={inputClass}
          aria-label="VAT treatment"
        >
          <option value="standard">Standard-rated</option>
          <option value="zero_rated">Zero-rated</option>
          <option value="exempt">Exempt</option>
        </select>
      </td>
      <td className="px-3 py-3 text-right font-semibold text-gray-900 dark:text-gray-100">
        {formatCurrencyMWK(lineTotal(item))}
      </td>
      <td className="px-3 py-3 text-center">
        <button
          type="button"
          onClick={onRemove}
          className="min-h-10 rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-800 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:text-red-300"
        >
          Remove
        </button>
      </td>
    </tr>
  );
}
