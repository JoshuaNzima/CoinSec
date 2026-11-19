import { useEffect, useState } from 'react';
import { safeRoute } from '@/utils/route';
import type { SiteLookupResult } from './types';

/**
 * The Ops page's live site lookup.
 *
 * The page used to run this inline: a `useEffect` with a bare `fetch`, an
 * empty `catch` block, and no way for the operator to tell "still loading"
 * from "no matches" from "the request failed" - all three rendered the same
 * blank panel. The three states are now distinct and the failure is surfaced.
 *
 * Two guards matter:
 *
 * - A single character matches most of the site book, so the query is sent
 *   only from `MIN_QUERY_LENGTH` and the request is debounced - otherwise
 *   every keystroke is a round trip.
 * - Each request carries an `AbortController`, so a slow response for "ka"
 *   cannot land after a fast one for "kang'ombe" and repaint stale rows.
 */

/** Below this the query matches nearly every site, so nothing is sent. */
export const MIN_QUERY_LENGTH = 2;

/** Quiet milliseconds before a keystroke becomes a request. */
const DEBOUNCE_MS = 300;

/** The JSON endpoint, mounted in `routes/modules/admin.php` for this module. */
const SITES_ROUTE = 'admin.business-dev.sites.json';

/** `safeRoute` degrades a missing route to this sentinel; see rule 5.2.1. */
const UNRESOLVED_ROUTE = '#';

export interface SiteLookupState {
  /** The raw input value, so the field stays controlled. */
  query: string;
  setQuery: (value: string) => void;
  /** The matching sites, newest request wins. Empty until a search lands. */
  results: SiteLookupResult[];
  isLoading: boolean;
  /** A message to show the operator, or null. Never an empty catch. */
  error: string | null;
  /** True once the query is long enough that a request has been issued. */
  hasSearched: boolean;
}

export function useSiteLookup(): SiteLookupState {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SiteLookupResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const hasSearched = trimmedQuery.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!hasSearched) {
      setResults([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const endpoint = safeRoute(SITES_ROUTE);

    if (endpoint === UNRESOLVED_ROUTE) {
      setResults([]);
      setIsLoading(false);
      setError('The site lookup endpoint is unavailable. Reload the page and try again.');
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      const url = new URL(endpoint, window.location.origin);
      url.searchParams.set('search', trimmedQuery);

      fetch(url.toString(), { headers: { Accept: 'application/json' }, signal: controller.signal })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`The site lookup failed (status ${response.status}).`);
          }

          return response.json() as Promise<SiteLookupResult[]>;
        })
        .then((payload) => {
          setResults(payload);
          setIsLoading(false);
        })
        .catch((cause: unknown) => {
          // An abort is the cleanup of a superseded keystroke, not a failure.
          if (controller.signal.aborted) return;

          setResults([]);
          setIsLoading(false);
          setError(cause instanceof Error ? cause.message : 'The site lookup failed.');
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setIsLoading(false);
    };
  }, [trimmedQuery, hasSearched]);

  return { query, setQuery, results, isLoading, error, hasSearched };
}

export default useSiteLookup;
