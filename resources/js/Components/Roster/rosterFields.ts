// ===================================================================
// Shared roster field primitives (master Wave 3.1, Control Room cluster)
// ===================================================================
// The two things every control in this cluster's forms agrees on: the class it
// wears, and how a numeric box is read. Before the split each surface declared
// its own - `ROSTER_FIELD_CLASS` in the monthly page's form module and
// `QUICK_ENTRY_FIELD_CLASS` in the quick-entry one, with two identical readers
// beside them - which is how two forms in one cluster drift into two styles.
//
// One definition each, in the folder both surfaces already share.
// ===================================================================

/** The control style every input and select in this cluster's forms wears. */
export const ROSTER_FIELD_CLASS =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/**
 * Read a numeric field.
 *
 * An unmade choice is `''` and a made one is a number, which is what an HTML
 * select and a number box actually hold - so no call site needs a cast (core
 * 1.1). `'0'` is real input, so the test is on the string, not the parsed
 * number.
 */
export function toNumericField(value: string): number | '' {
  return value ? Number(value) : '';
}
