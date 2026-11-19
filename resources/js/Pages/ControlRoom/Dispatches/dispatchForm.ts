// ===================================================================
// Dispatches form helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The two things every control in this surface's forms agrees on: the class it
// wears, and how a numeric box is read. Both were declared separately in each
// dialog before the split, which is how two forms drift into two styles.
// ===================================================================

/** The control style every input and select in the cluster's forms wears. */
export const DISPATCH_FIELD_CLASS =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/**
 * Read a numeric field.
 *
 * An empty box is `''` - the value the controller's `nullable` rules expect -
 * and a filled one is a number. `'0'` is real input, so the test is on the
 * string, not on the parsed number.
 */
export function toNumericField(value: string): number | '' {
  return value ? Number(value) : '';
}
