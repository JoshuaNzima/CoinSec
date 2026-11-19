import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Skeleton } from '@/Components/ui/skeleton';
import { MIN_QUERY_LENGTH, useSiteLookup } from './useSiteLookup';
import type { SiteLookupResult } from './types';

/**
 * The Ops page's site lookup.
 *
 * Written to the design contract: a `Card` section (2.4.1), a card-title icon
 * at `size={20}` in `text-coin-500` (2.4.2), the `Input` and `Label` field
 * primitives (7.1.1), `Skeleton` rather than a `Loading...` string (6.5.3 /
 * 8.16), and an `EmptyState` that distinguishes "nothing searched yet" from
 * "nothing matched" (6.3.4 / 6.5.2).
 *
 * The previous version was a raw `<input>` inside a hand-built heading row,
 * with "Searching..." and "No results." as plain text - three states that all
 * looked like an empty panel.
 */

/** Rows the controller returns at most (`ClientController@sitesJson`). */
const RESULT_LIMIT = 50;

/** Placeholder rows held while a search is in flight. */
const SKELETON_ROWS = 3;

function SiteResultRow({ site }: { site: SiteLookupResult }) {
  return (
    <li className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-coin-300 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-coin-700">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-gray-900 dark:text-gray-100">{site.name}</p>
          <p className="truncate text-sm text-gray-600 dark:text-gray-300">
            {site.client_name ?? 'Client not recorded'}
          </p>
        </div>
        <div className="shrink-0 text-xs text-gray-500 dark:text-gray-400">Site #{site.id}</div>
      </div>
    </li>
  );
}

export function SiteLookup() {
  const { query, setQuery, results, isLoading, error, hasSearched } = useSiteLookup();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Search" size={20} className="text-coin-500" />
          Site lookup
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="site-lookup">Site or client name</Label>
          <Input
            id="site-lookup"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search active sites by name or client"
            autoComplete="off"
            aria-describedby="site-lookup-help"
          />
          <p id="site-lookup-help" className="text-xs text-gray-500 dark:text-gray-400">
            Active sites only. Enter at least {MIN_QUERY_LENGTH} characters; the first {RESULT_LIMIT} matches are shown.
          </p>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}

        {isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-live="polite">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : null}

        {!isLoading && !error && !hasSearched ? (
          <EmptyState
            title="Nothing searched yet"
            description="Enter a site or client name above to see the sites that match."
            icon={<IconMapper name="MapPin" size={28} />}
          />
        ) : null}

        {!isLoading && !error && hasSearched && results.length === 0 ? (
          <EmptyState
            title={`No sites match "${query.trim()}"`}
            description="Check the spelling, or try the client's name instead of the site's."
            icon={<IconMapper name="SearchX" size={28} />}
          />
        ) : null}

        {!isLoading && !error && results.length > 0 ? (
          <ul className="space-y-2">
            {results.map((site) => (
              <SiteResultRow key={site.id} site={site} />
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default SiteLookup;
