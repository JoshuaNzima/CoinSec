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
  'w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100';

export default function LineItemDesktopRow({ item, onChange, onRemove }: Props) {
  return (
    <tr>
      <td className="px-3 py-2">
        <input
          value={item.description}
          onChange={(e) => onChange('description', e.target.value)}
          className={inputClass}
          placeholder="Describe the service or product"
          aria-label="Line item description"
        />
      </td>
      <td className="px-3 py-2 text-right">
        <input
          type="number"
          min={1}
          value={item.quantity}
          onChange={(e) => onChange('quantity', e.target.value)}
          className={`${inputClass} text-right`}
          aria-label="Line item quantity"
        />
      </td>
      <td className="px-3 py-2 text-right">
        <input
          type="number"
          min={0}
          step="0.01"
          value={item.unit_price}
          onChange={(e) => onChange('unit_price', e.target.value)}
          className={`${inputClass} text-right`}
          aria-label="Line item unit price"
        />
      </td>
      <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-gray-100">
        {formatCurrencyMWK(lineTotal(item))}
      </td>
      <td className="px-3 py-2 text-center">
        <button type="button" onClick={onRemove} className="text-red-600 hover:text-red-800 text-xs font-medium">
          Remove
        </button>
      </td>
    </tr>
  );
}
