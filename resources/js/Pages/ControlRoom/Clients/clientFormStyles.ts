// ===================================================================
// Clients cluster form styles (master Wave 3.1, Control Room)
// ===================================================================
// The one select and field-label style the assignment cards wear. Declared
// once so three cards cannot drift apart on a border or a dark twin (contract
// 1.4.3) - the old page repeated the whole class four times inline.
// ===================================================================

/** The shared `<select>` style, dark twin included. */
export const CLIENT_SELECT_CLASS =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/** The shared field label style. */
export const CLIENT_LABEL_CLASS = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300';
