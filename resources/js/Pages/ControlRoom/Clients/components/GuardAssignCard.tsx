import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { CLIENT_LABEL_CLASS, CLIENT_SELECT_CLASS } from '../clientFormStyles';
import { activeGuards } from '../clientDisplay';
import type { ClientGuardOption, ClientSiteRow } from '../clientTypes';

// ===================================================================
// Assign a guard to a site (master Wave 3.1, Control Room cluster)
// ===================================================================
// The site and guard selects and the submit button, lifted out of the show
// page's body. The form posts `client_site_id` and `guard_id` because those
// are the names `ClientsController::assignGuard` validates - the old card
// posted `site_id` to `clients.assign-guard-site`, a route that does not
// exist, so the button threw on every click.
// ===================================================================

export interface GuardAssignCardProps {
  sites: ClientSiteRow[];
  guards: ClientGuardOption[];
  clientSiteId: string;
  guardId: string;
  processing: boolean;
  /** The first validation message the server returned, or ''. */
  error: string;
  onSiteChange: (value: string) => void;
  onGuardChange: (value: string) => void;
  onSubmit: () => void;
}

export default function GuardAssignCard({
  sites,
  guards,
  clientSiteId,
  guardId,
  processing,
  error,
  onSiteChange,
  onGuardChange,
  onSubmit,
}: GuardAssignCardProps) {
  const selectable = activeGuards(guards);

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Assign Guard to Site</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Only active guards are listed, and only this client's own sites.
        </p>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="assign-site" className={CLIENT_LABEL_CLASS}>
                Select Site
              </label>
              <select
                id="assign-site"
                className={CLIENT_SELECT_CLASS}
                value={clientSiteId}
                onChange={(event) => onSiteChange(event.target.value)}
                required
              >
                <option value="">Choose a site...</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="assign-guard" className={CLIENT_LABEL_CLASS}>
                Select Guard
              </label>
              <select
                id="assign-guard"
                className={CLIENT_SELECT_CLASS}
                value={guardId}
                onChange={(event) => onGuardChange(event.target.value)}
                required
              >
                <option value="">Choose a guard...</option>
                {selectable.map((guard) => (
                  <option key={guard.id} value={guard.id}>
                    {guard.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={processing}>
            {processing ? 'Assigning...' : 'Assign Guard'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
