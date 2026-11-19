import type { InvoiceLineItemInput } from './types';

export interface InvoiceTotals {
  subtotal: number;
  tax_amount: number;
  total_amount: number;
}

/**
 * Compute invoice subtotal / tax / total from the line items.
 *
 * Single source of truth for both the create and edit invoice modals so the
 * two forms can never disagree on rounding (Phase 4.3).
 */
export function computeInvoiceTotals(
  items: InvoiceLineItemInput[],
  taxPercentage: number | string,
  discountAmount: number | string,
): InvoiceTotals {
  const subtotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);
  const taxAmount = subtotal * ((Number(taxPercentage) || 0) / 100);
  const total = subtotal + taxAmount - (Number(discountAmount) || 0);

  return {
    subtotal,
    tax_amount: taxAmount,
    total_amount: total,
  };
}

/** Line total for a single row (qty × unit price). */
export function lineTotal(item: InvoiceLineItemInput): number {
  return (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
}

/** Create an empty line item row. */
export function emptyLineItem(): InvoiceLineItemInput {
  return { description: '', quantity: 1, unit_price: 0 };
}
