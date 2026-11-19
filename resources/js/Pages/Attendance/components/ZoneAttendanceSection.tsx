import React, { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Card, CardContent } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { safeRoute } from '@/utils/route';
import ZoneAttendanceStats from './ZoneAttendanceStats';
import ZoneAttendanceList from './ZoneAttendanceList';
import ZoneAttendanceActionDialog from './ZoneAttendanceActionDialog';
import type { AttendanceSiteOption, ZoneAttendanceAction, ZoneGuardRow } from '../types';

/** The routes the zone commander's actions post to. */
const ZONE_ACTION_ROUTE: Record<ZoneAttendanceAction, string> = {
  markpresent: 'zone.attendance.mark-present',
  markabsent: 'zone.attendance.mark-absent',
  checkout: 'zone.attendance.check-out',
};

/** What the dialog is acting on, and which action it is. */
interface ActionTarget {
  guard: ZoneGuardRow;
  action: ZoneAttendanceAction;
}

/** Narrow the guard list to the search term. */
function filterGuards(guards: ZoneGuardRow[], search: string): ZoneGuardRow[] {
  const term = search.trim().toLowerCase();
  if (!term) return guards;

  return guards.filter(
    (guard) =>
      guard.name.toLowerCase().includes(term) ||
      guard.employee_id.toLowerCase().includes(term) ||
      guard.phone.toLowerCase().includes(term),
  );
}

/**
 * The zone commander's attendance for today: the counters, a guard search, the
 * guard list, and the mark-present / check-out action behind it.
 *
 * The search is local rather than a server round-trip: the controller already
 * sends every guard in the zone, so filtering here is instant and the list
 * cannot disagree with the counters above it.
 */
export default function ZoneAttendanceSection({
  guards,
  sites,
}: {
  guards: ZoneGuardRow[];
  sites: AttendanceSiteOption[];
}) {
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState<ActionTarget | null>(null);
  const [siteId, setSiteId] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleGuards = useMemo(() => filterGuards(guards, search), [guards, search]);

  const openMarkPresent = (guard: ZoneGuardRow) => {
    setTarget({ guard, action: 'markpresent' });
    setSiteId(guard.default_site_id ?? '');
    setNotes('');
  };

  const openCheckOut = (guard: ZoneGuardRow) => {
    setTarget({ guard, action: 'checkout' });
    setSiteId(guard.attendance?.client_site_id ?? guard.default_site_id ?? '');
    setNotes('');
  };

  const openMarkAbsent = (guard: ZoneGuardRow) => {
    setTarget({ guard, action: 'markabsent' });
    setSiteId('');
    setNotes('');
  };

  const closeDialog = () => {
    setTarget(null);
    setSiteId('');
    setNotes('');
    setSubmitting(false);
  };

  const submitAction = () => {
    if (!target || (target.action !== 'markabsent' && !siteId)) return;

    const form = new FormData();
    form.append('guard_id', String(target.guard.id));
    if (siteId) form.append('client_site_id', String(siteId));
    if (notes) form.append('notes', notes);

    setSubmitting(true);
    router.post(safeRoute(ZONE_ACTION_ROUTE[target.action]), form, {
      forceFormData: true,
      preserveScroll: true,
      onFinish: () => setSubmitting(false),
      onSuccess: () => closeDialog(),
      onError: () => setSubmitting(false),
    });
  };

  return (
    <>
      <ZoneAttendanceStats guards={guards} />

      <Card>
        <CardContent>
          <div className="space-y-1.5 sm:max-w-sm">
            <Label htmlFor="zone-attendance-search">Search Guard</Label>
            <Input
              id="zone-attendance-search"
              type="text"
              value={search}
              placeholder="Search by name, ID or phone"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <ZoneAttendanceList
        guards={visibleGuards}
        isFiltered={search.trim().length > 0}
        onMarkPresent={openMarkPresent}
        onMarkAbsent={openMarkAbsent}
        onCheckOut={openCheckOut}
      />

      <ZoneAttendanceActionDialog
        open={!!target}
        action={target?.action ?? 'markpresent'}
        guard={target?.guard ?? null}
        sites={sites}
        siteId={siteId}
        notes={notes}
        submitting={submitting}
        onSiteIdChange={setSiteId}
        onNotesChange={setNotes}
        onClose={closeDialog}
        onSubmit={submitAction}
      />
    </>
  );
}
