import React from 'react';

// ===================================================================
// Roster field error line (master Wave 3.1, Control Room cluster)
// ===================================================================
// The one-line validation message under a field. It lived in the monthly page's
// off-day fields file, which meant the shared quick-entry dialog would have had
// to import from a page to draw one - a Components -> Pages dependency the
// cluster does not otherwise have.
//
// It is here so both surfaces can render the same line, at the same size and in
// the same red, rather than each declaring its own.
// ===================================================================

export default function RosterFieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-sm text-red-600 dark:text-red-400">{message}</p>;
}
