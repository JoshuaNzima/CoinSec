import { useCallback, useRef, useState } from 'react';

// ===================================================================
// Sequenced JSON search (master Wave 3.1, Control Room cluster)
// ===================================================================
// The one place the incident cluster searches a JSON endpoint from. The old
// bodies carried five copies of this machinery between them - three site
// searchers and two guard searchers - each with its own term, results, loading
// flag and label state, so a fix to one left the rest behind.
//
// The request is sequenced. Every old copy set state from whatever response
// landed last, so typing quickly could leave the list showing a shorter query's
// answer than the one in the box; a stale response is dropped here rather than
// rendered.
// ===================================================================

export interface JsonSearchController<T> {
  /** What is typed in the search box. */
  term: string;
  /** The items the last completed request returned. */
  results: T[];
  /** True while a request is in flight. */
  loading: boolean;
  /** True once a request has completed, so the empty copy is honest. */
  hasSearched: boolean;
  /** The label of the item currently chosen, or `''`. */
  selectedName: string;
  setTerm: (value: string) => void;
  /** Fetch items for the current term. */
  search: () => Promise<void>;
  /** Choose an item, recording its label for the form's summary line. */
  select: (item: T) => void;
  /** Clear the term, the results and the chosen label. */
  reset: () => void;
  /**
   * Re-point the chosen label at a record that already has one - an edit form
   * opening on an incident that is linked to a site. The label is all the hook
   * holds; the caller owns the id.
   */
  resetTo: (selectedLabel: string) => void;
}

export interface JsonSearchOptions<T> {
  /** The endpoint to read, resolved per call so a missing route stays '#'-safe. */
  url: () => string;
  /** The query-string key the endpoint filters on. */
  param: string;
  /** How an item is labelled once chosen. */
  label: (item: T) => string;
  /** The label of an item already chosen when the form opened, if any. */
  initialName?: string;
  /** Called when an item is chosen, so the caller can record its id. */
  onSelect?: (item: T) => void;
}

export function useJsonSearch<T>({
  url,
  param,
  label,
  initialName = '',
  onSelect,
}: JsonSearchOptions<T>): JsonSearchController<T> {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedName, setSelectedName] = useState(initialName);

  /** The most recent request's ticket; an older response is discarded. */
  const requestId = useRef(0);

  const search = useCallback(async () => {
    const ticket = ++requestId.current;
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (term) params.set(param, term);
      const response = await fetch(`${url()}?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      const payload: unknown = await response.json();
      if (ticket !== requestId.current) return;
      setResults(Array.isArray(payload) ? (payload as T[]) : []);
    } catch {
      if (ticket !== requestId.current) return;
      setResults([]);
    } finally {
      if (ticket === requestId.current) {
        setLoading(false);
        setHasSearched(true);
      }
    }
  }, [param, term, url]);

  const select = useCallback(
    (item: T) => {
      setSelectedName(label(item));
      onSelect?.(item);
    },
    [label, onSelect],
  );

  const resetTo = useCallback((selectedLabel: string) => {
    setTerm('');
    setResults([]);
    setHasSearched(false);
    setSelectedName(selectedLabel);
  }, []);

  const reset = useCallback(() => {
    resetTo('');
  }, [resetTo]);

  return { term, results, loading, hasSearched, selectedName, setTerm, search, select, reset, resetTo };
}

export default useJsonSearch;
