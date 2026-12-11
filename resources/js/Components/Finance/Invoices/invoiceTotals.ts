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
  standardVatRate: number | string,
  discountAmount: number | string,
): InvoiceTotals {
  const enteredLineTotals = items.map((item) =>
    Math.round((Number(item.quantity) || 0) * (Number(item.unit_price) || 0) * 100) / 100,
  );
  const rate = Number(standardVatRate) || 0;
  const taxableLineTotals = items.map((item, index) => {
    const lineCents = Math.round(enteredLineTotals[index] * 100);
    if ((item.tax_category ?? 'standard') !== 'standard' || !item.price_includes_vat || rate <= 0) {
      return lineCents;
    }

    const includedTaxCents = Math.round((lineCents * rate) / (100 + rate));
    return lineCents - includedTaxCents;
  });
  const subtotalCents = taxableLineTotals.reduce((sum, amount) => sum + amount, 0);
  const subtotal = subtotalCents / 100;
  const discount = Math.round((Number(discountAmount) || 0) * 100) / 100;
  const discountCents = Math.round(discount * 100);
  let cumulativeLineCents = 0;
  let allocatedDiscountCents = 0;
  const taxAmount = items.reduce((sum, item, index) => {
    const lineCents = taxableLineTotals[index];
    cumulativeLineCents += lineCents;
    const discountShareCents =
      index === items.length - 1
        ? discountCents - allocatedDiscountCents
        : subtotalCents > 0
          ? Math.floor((discountCents * cumulativeLineCents) / subtotalCents) - allocatedDiscountCents
          : 0;
    allocatedDiscountCents += discountShareCents;
    const lineRate = (item.tax_category ?? 'standard') === 'standard' ? rate : 0;
    const taxableAmount = Math.max(0, lineCents - discountShareCents) / 100;
    return sum + Math.round(taxableAmount * (lineRate / 100) * 100) / 100;
  }, 0);
  const roundedTaxAmount = Math.round(taxAmount * 100) / 100;
  const total = Math.round((subtotal + roundedTaxAmount - discount) * 100) / 100;

  return {
    subtotal,
    tax_amount: roundedTaxAmount,
    total_amount: total,
  };
}

/** Line total for a single row (qty × unit price). */
export function lineTotal(item: InvoiceLineItemInput): number {
  return (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
}

/** Create an empty line item row. */
export function emptyLineItem(): InvoiceLineItemInput {
  return { description: '', quantity: 1, unit_price: 0, tax_category: 'standard', price_includes_vat: false };
}
