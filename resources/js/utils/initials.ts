/**
 * Derive up-to-two-letter initials from a person's name.
 *
 * Used for the avatar circles across the portals. A missing or blank name
 * falls back to a single dash so the circle never renders empty.
 */
export function getInitials(name?: string | null): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '—';

  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  return trimmed.substring(0, 2).toUpperCase();
}
