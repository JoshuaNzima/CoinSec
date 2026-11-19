import React, { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { safeRoute } from '@/utils/route';
import type { Down, DownsGuardOption } from '../types';

/** The most cover candidates the list renders before the search narrows it. */
const MAX_COVER_OPTIONS = 200;

/** Narrow the guard list to the search term. */
function filterGuards(guards: DownsGuardOption[], search: string): DownsGuardOption[] {
  const term = search.trim().toLowerCase();
  if (!term) return guards;

  return guards.filter(
    (guard) =>
      guard.name.toLowerCase().includes(term) ||
      guard.employee_id.toLowerCase().includes(term) ||
      guard.site_name.toLowerCase().includes(term) ||
      guard.client_name.toLowerCase().includes(term),
  );
}

/**
 * The deploy-coverage dialog: assign a guard to the site a down left unmanned.
 *
 * It posts to the mode's `guards.assign-site`, which is why the route name is a
 * prop - Control Room and Zone Commander each own their own variant. The absent
 * guard is filtered out of the candidate list: reassigning them to the site
 * they failed to cover is not a fix, and the server would accept it.
 */
export default function DeployCoverModal({
  down,
  guards,
  assignSiteRoute,
  onClose,
}: {
  /** The down being covered, or null when the dialog is closed. */
  down: Down | null;
  guards: DownsGuardOption[];
  /** The resolved `guards.assign-site` route name for the current mode. */
  assignSiteRoute: string;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [coverGuardId, setCoverGuardId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const absentGuardId = down?.guard_relation?.id ?? down?.guard?.id ?? null;
  const targetSiteId = down?.client_site?.id ?? null;

  const visibleGuards = useMemo(
    () =>
      filterGuards(guards, search)
        .filter((guard) => guard.id !== absentGuardId)
        .slice(0, MAX_COVER_OPTIONS),
    [guards, search, absentGuardId],
  );

  useEffect(() => {
    setSearch('');
    setCoverGuardId(null);
    setSubmitting(false);
  }, [down]);

  const deployCover = () => {
    if (!targetSiteId || !coverGuardId) return;

    setSubmitting(true);
    router.post(
      safeRoute(assignSiteRoute),
      { guard_id: coverGuardId, client_site_id: targetSiteId },
      {
        preserveScroll: true,
        onSuccess: () => onClose(),
        onError: () => setSubmitting(false),
      },
    );
  };

  return (
    <Dialog open={!!down} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>Deploy Coverage</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">Deploy a guard to cover the downed site.</p>

          {down?.client_site && (
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Target Site</div>
              <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {down.client_site.client_name ? `${down.client_site.client_name} - ` : ''}
                {down.client_site.name}
              </div>
              {down.guard_relation && (
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Absent: {down.guard_relation.name}
                  {down.guard_relation.employee_id ? ` - ${down.guard_relation.employee_id}` : ''}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="down-cover-guard">Cover Guard</Label>
            <Input
              id="down-cover-guard"
              type="text"
              value={search}
              placeholder="Search guard"
              onChange={(event) => setSearch(event.target.value)}
            />

            <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
              {visibleGuards.length === 0 ? (
                <div className="p-3 text-sm text-gray-500 dark:text-gray-400">No guards found</div>
              ) : (
                visibleGuards.map((guard) => (
                  <button
                    key={guard.id}
                    type="button"
                    onClick={() => setCoverGuardId(guard.id)}
                    className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
                      coverGuardId === guard.id ? 'bg-coin-50 dark:bg-gray-800' : ''
                    }`}
                  >
                    <div className="font-medium text-gray-900 dark:text-gray-100">{guard.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {guard.client_name} - {guard.site_name}
                      {guard.employee_id ? ` - ${guard.employee_id}` : ''}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={deployCover} disabled={!targetSiteId || !coverGuardId || submitting}>
            {submitting ? 'Deploying...' : 'Deploy'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
