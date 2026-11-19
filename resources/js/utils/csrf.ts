// ===================================================================
// The CSRF token for a plain `fetch` write
// ===================================================================
// Inertia's router attaches the token itself, but a hand-rolled `fetch` does
// not, so every JSON POST from a dialog needs it. Laravel prints the token into
// a `csrf-token` meta tag; this reads it once and returns an empty string when
// the tag is absent, which lets the caller decide what a missing token means
// rather than throwing deep inside a click handler.
// ===================================================================

/** The page's CSRF token, or '' when the meta tag is missing. */
export function csrfToken(): string {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta instanceof HTMLMetaElement ? meta.content : '';
}

/** The headers a JSON write needs, including the CSRF token. */
export function jsonWriteHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-CSRF-TOKEN': csrfToken(),
  };
}
