import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import PageHeader from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import GuardScheduleDialog from './components/GuardScheduleDialog';
import ReliefGroupDialog from './components/ReliefGroupDialog';
import SiteRequirementsDialog from './components/SiteRequirementsDialog';
import { plannerRoutes } from './plannerRoutes';
import { ISO_WEEKDAYS, templateLabel, weekdayName } from './plannerTypes';
import type { PageProps } from '@/types';
import type {
  PlannerBatch, PlannerBindingIssue, PlannerGap, PlannerGroup, PlannerGuard, PlannerReliefNeed,
  PlannerReliever, PlannerSite, PlannerTemplate,
} from './plannerTypes';

interface PlannerData {
  guards?: PlannerGuard[];
  relievers?: PlannerReliever[];
  groups?: PlannerGroup[];
  shiftTemplates?: PlannerTemplate[];
  sites?: PlannerSite[];
  reliefNeed?: PlannerReliefNeed[];
  gaps?: PlannerGap[];
  binding?: PlannerBindingIssue[];
  /** Which system builds the roster: the old shift patterns, or this planner. */
  engine?: 'legacy' | 'planner';
  maxPerReliever?: number;
  canManage?: boolean;
}

type PlannerPageProps = PageProps & PlannerData;
type Tab = 'guards' | 'relief' | 'sites' | 'supervision';
type GuardFilter = 'all' | 'unscheduled' | 'no_group';

const selectClass =
  'rounded-md border border-gray-200 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';
const cellClass = 'px-3 py-2 text-sm text-gray-900 dark:text-gray-100';
const headClass = 'px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400';

function prettyDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * The Roster Planner: put guards on posts, group them under relievers, and say
 * what each site needs. Saving any of it regenerates the roster, so nobody
 * builds shifts by hand.
 */
export default function Planner() {
  const {
    guards = [], relievers = [], groups = [], shiftTemplates = [], sites = [], reliefNeed = [],
    gaps = [], binding = [], engine = 'legacy', maxPerReliever = 6, canManage = false, flash,
  } = usePage<PlannerPageProps>().props;

  const [tab, setTab] = useState<Tab>('guards');
  const [search, setSearch] = useState('');
  const [guardFilter, setGuardFilter] = useState<GuardFilter>('all');
  const [scheduleGuard, setScheduleGuard] = useState<PlannerGuard | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<PlannerGuard | null>(null);
  const [groupOpen, setGroupOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PlannerGroup | null>(null);
  const [prefill, setPrefill] = useState<{ schedule_shift_id: number; member_ids: number[] } | null>(null);
  const [pendingGroupDelete, setPendingGroupDelete] = useState<PlannerGroup | null>(null);
  const [siteOpen, setSiteOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<PlannerSite | null>(null);
  const [suggestShift, setSuggestShift] = useState<number | ''>('');
  const [batches, setBatches] = useState<PlannerBatch[] | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [busy, setBusy] = useState(false);

  const flashSuccess = flash?.success;
  const flashError = flash?.error;
  const guardById = useMemo(() => new Map(guards.map((g) => [g.id, g])), [guards]);
  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const scheduledCount = guards.filter((g) => g.schedule !== null).length;
  const unconfirmedSites = sites.filter((s) => !s.confirmed).length;
  const bindingWarnings = binding.filter((issue) => issue.severity === 'warning');
  const fixableBinding = binding.filter((issue) => issue.fixable).length;

  const visibleGuards = guards.filter((guard) => {
    if (search.trim() !== '' && !`${guard.name} ${guard.employee_id ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) return false;
    if (guardFilter === 'unscheduled') return guard.schedule === null;
    if (guardFilter === 'no_group') return guard.schedule !== null && guard.relief_group_id === null;
    return true;
  });

  const openSchedule = (guard: PlannerGuard) => { setScheduleGuard(guard); setScheduleOpen(true); };
  const openGroup = (group: PlannerGroup | null, fill: typeof prefill = null) => { setEditingGroup(group); setPrefill(fill); setGroupOpen(true); };

  const repairBinding = () => {
    setBusy(true);
    router.post(plannerRoutes.repairBinding(), {}, { preserveScroll: true, onFinish: () => setBusy(false) });
  };

  const generateNow = () => {
    setBusy(true);
    router.post(plannerRoutes.generate(), {}, { preserveScroll: true, onFinish: () => setBusy(false) });
  };

  const confirmRemove = () => {
    if (!pendingRemove?.schedule) return;
    setBusy(true);
    router.delete(plannerRoutes.destroySchedule(pendingRemove.schedule.id), {
      preserveScroll: true,
      onFinish: () => { setBusy(false); setPendingRemove(null); },
    });
  };

  const confirmGroupDelete = () => {
    if (!pendingGroupDelete) return;
    setBusy(true);
    router.delete(plannerRoutes.destroyGroup(pendingGroupDelete.id), {
      preserveScroll: true,
      onFinish: () => { setBusy(false); setPendingGroupDelete(null); },
    });
  };

  const loadSuggestions = async () => {
    if (suggestShift === '') return;
    setSuggesting(true);
    try {
      const response = await fetch(`${plannerRoutes.suggestions()}?schedule_shift_id=${suggestShift}`, {
        headers: { Accept: 'application/json' }, credentials: 'same-origin',
      });
      const body = (await response.json()) as { batches?: PlannerBatch[] };
      setBatches(body.batches ?? []);
    } catch {
      setBatches([]);
    } finally {
      setSuggesting(false);
    }
  };

  const tabButton = (id: Tab, label: string, badge?: number) => (
    <button type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
      className={`border-b-2 px-4 py-2 text-sm font-medium ${tab === id
        ? 'border-coin-700 text-coin-700 dark:border-coin-400 dark:text-coin-400'
        : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>
      {label}
      {badge ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">{badge}</span> : null}
    </button>
  );

  return (
    <AuthenticatedLayout header="Roster Planner">
      <Head title="Roster Planner" />

      <PageContainer>
        <PageHeader
          title="Roster Planner"
          description="Put each guard on a post (site, shift and weekly off day), group guards under relievers, and set what each site needs. The roster builds itself from this."
          actions={canManage ? (
            <Button type="button" variant="outline" onClick={generateNow} disabled={busy}>
              <IconMapper name="RefreshCw" size={16} className="mr-2" />
              Update roster now
            </Button>
          ) : undefined}
        />

        {engine === 'legacy' && canManage && (
          <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            The planner is not live yet: the old Shift Setup still builds the roster. What you save here is kept, but it will not replace
            the old shifts until a super admin runs <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/40">php artisan roster:cutover</code>.
          </div>
        )}

        {flashError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
            {flashError}
          </div>
        )}

        {flashSuccess && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
            <IconMapper name="CircleCheck" size={16} />
            {flashSuccess}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Guards on a post', value: `${scheduledCount} of ${guards.length}` },
            { label: 'Relief groups', value: String(groups.length) },
            { label: 'Uncovered off days (14 days)', value: String(gaps.length), warn: gaps.length > 0 },
            { label: 'Sites to confirm', value: String(unconfirmedSites), warn: unconfirmedSites > 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
              <div className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</div>
              <div className={`text-xl font-semibold ${stat.warn ? 'text-amber-600' : 'text-gray-900 dark:text-gray-100'}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="flex border-b border-gray-200 dark:border-gray-800">
          {tabButton('guards', 'Guards')}
          {tabButton('relief', 'Relief groups', gaps.length)}
          {tabButton('sites', 'Sites', unconfirmedSites)}
          {tabButton('supervision', 'Supervision', bindingWarnings.length)}
        </div>

        {tab === 'guards' && (
          <section className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <input aria-label="Search guards" placeholder="Search guards" className={`${selectClass} w-64`} value={search} onChange={(e) => setSearch(e.target.value)} />
              <select aria-label="Filter guards" className={selectClass} value={guardFilter} onChange={(e) => setGuardFilter(e.target.value as GuardFilter)}>
                <option value="all">All guards</option>
                <option value="unscheduled">Not on a post</option>
                <option value="no_group">No relief group</option>
              </select>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead><tr>
                  <th className={headClass}>Guard</th><th className={headClass}>Site</th><th className={headClass}>Shift</th>
                  <th className={headClass}>Day off</th><th className={headClass}>Relief group</th><th className={headClass} />
                </tr></thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {visibleGuards.length === 0 && <tr><td className={cellClass} colSpan={6}>No guards match.</td></tr>}
                  {visibleGuards.map((guard) => (
                    <tr key={guard.id}>
                      <td className={cellClass}>{guard.name}</td>
                      <td className={cellClass}>{guard.schedule?.site_name ?? <span className="text-amber-600">Not on a post</span>}</td>
                      <td className={cellClass}>{guard.schedule?.shift_name ?? '-'}</td>
                      <td className={cellClass}>{weekdayName(guard.schedule?.off_weekday) || '-'}</td>
                      <td className={cellClass}>{guard.relief_group_id ? (groupById.get(guard.relief_group_id)?.name ?? '-') : '-'}</td>
                      <td className={`${cellClass} text-right`}>
                        {canManage && (
                          <div className="flex justify-end gap-3">
                            <button type="button" className="text-coin-700 hover:underline dark:text-coin-400" onClick={() => openSchedule(guard)}>
                              {guard.schedule ? 'Change' : 'Put on a post'}
                            </button>
                            {guard.schedule && (
                              <button type="button" className="text-gray-500 hover:text-red-600" onClick={() => setPendingRemove(guard)}>Remove</button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'relief' && (
          <section className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">Relievers needed</h3>
              {reliefNeed.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Set how many guards each site needs in the Sites tab and this will show how many relievers that takes.</p>
              ) : (
                <table className="min-w-full">
                  <thead><tr>
                    <th className={headClass}>Shift</th><th className={headClass}>Guards needed</th>
                    <th className={headClass}>Relievers needed</th><th className={headClass}>Groups set up</th><th className={headClass}>Short by</th>
                  </tr></thead>
                  <tbody>
                    {reliefNeed.map((row) => (
                      <tr key={row.schedule_shift_id}>
                        <td className={cellClass}>{row.shift_name}</td>
                        <td className={cellClass}>{row.guards_required}</td>
                        <td className={cellClass}>{row.relievers_needed}</td>
                        <td className={cellClass}>{row.relievers_assigned}</td>
                        <td className={`${cellClass} ${row.shortfall > 0 ? 'font-semibold text-red-600' : ''}`}>{row.shortfall}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">One reliever covers up to {maxPerReliever} guards, counted per shift across all sites.</p>
            </div>

            {gaps.length > 0 && (
              <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                <h3 className="mb-2 text-sm font-semibold text-amber-900 dark:text-amber-200">Off days nobody is covering (next 14 days)</h3>
                <ul className="space-y-1 text-sm text-amber-900 dark:text-amber-200">
                  {gaps.map((gap, index) => (
                    <li key={`${gap.guard_id}-${gap.date}-${index}`}>
                      {prettyDate(gap.date)}: {gap.guard_name ?? `Guard ${gap.guard_id}`} at {gap.site_name ?? 'their site'}
                      {gap.reason === 'reliever_unavailable'
                        ? ` (${guardById.get(gap.reliever_guard_id)?.name ?? 'the reliever'} is away)`
                        : ' (another guard in the group is off the same day)'}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">Cover these with a standby from the attendance screen.</p>
              </div>
            )}

            {canManage && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <Button type="button" onClick={() => openGroup(null)}>
                  <IconMapper name="Plus" size={16} className="mr-2" />New group
                </Button>
                <span className="mx-2 text-sm text-gray-400">or</span>
                <select aria-label="Shift to suggest groups for" className={selectClass} value={suggestShift}
                  onChange={(e) => { setSuggestShift(e.target.value ? Number(e.target.value) : ''); setBatches(null); }}>
                  <option value="">Suggest groups for...</option>
                  {shiftTemplates.map((t) => <option key={t.id} value={t.id}>{templateLabel(t)}</option>)}
                </select>
                <Button type="button" variant="outline" onClick={loadSuggestions} disabled={suggestShift === '' || suggesting}>
                  <IconMapper name="Sparkles" size={16} className="mr-2" />{suggesting ? 'Working...' : 'Suggest'}
                </Button>
              </div>
            )}

            {batches !== null && (
              <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Suggested groups</h3>
                {batches.length === 0 && <p className="text-sm text-gray-500">Every guard on this shift with an off day is already in a group.</p>}
                {batches.map((batch, index) => (
                  <div key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-100 p-2 dark:border-gray-800">
                    <div className="text-sm text-gray-900 dark:text-gray-100">
                      <span className="font-medium">Group {index + 1}:</span>{' '}
                      {batch.guard_ids.map((id) => guardById.get(id)?.name ?? `#${id}`).join(', ')}
                      <span className="ml-2 text-xs text-gray-500">off {batch.weekdays.map((d) => (ISO_WEEKDAYS[d - 1] ?? '').substring(0, 3)).join(', ')}</span>
                    </div>
                    {canManage && (
                      <Button type="button" variant="outline" onClick={() => openGroup(null, { schedule_shift_id: Number(suggestShift), member_ids: batch.guard_ids })}>
                        Use this group
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {groups.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">No relief groups yet.</p>}
              {groups.map((group) => (
                <div key={group.id} className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">{group.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{group.reliever_name} · {group.shift_name}</div>
                    </div>
                    {canManage && (
                      <div className="flex gap-3 text-sm">
                        <button type="button" className="text-coin-700 hover:underline dark:text-coin-400" onClick={() => openGroup(group)}>Edit</button>
                        <button type="button" className="text-gray-500 hover:text-red-600" onClick={() => setPendingGroupDelete(group)}>Remove</button>
                      </div>
                    )}
                  </div>
                  <ul className="mt-2 space-y-0.5 text-sm text-gray-900 dark:text-gray-100">
                    {group.member_ids.map((id) => {
                      const member = guardById.get(id);
                      return (
                        <li key={id}>{member?.name ?? `Guard ${id}`}
                          <span className="ml-2 text-xs text-gray-500">{member?.schedule?.site_name} · off {weekdayName(member?.schedule?.off_weekday)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'supervision' && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="max-w-2xl text-sm text-gray-600 dark:text-gray-400">
                A supervisor or sergeant is a guard record <em>and</em> a login. A guard's supervisor is stored as the leader they report to and as the
                supervisor account that lets that person see them. These should agree with each other and with the site the guard is posted at.
              </p>
              {canManage && fixableBinding > 0 && (
                <Button type="button" variant="outline" onClick={repairBinding} disabled={busy}>
                  <IconMapper name="Wrench" size={16} className="mr-2" />Fill {fixableBinding} safe gap{fixableBinding === 1 ? '' : 's'}
                </Button>
              )}
            </div>
            {binding.length === 0 ? (
              <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
                Supervision is consistent.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead><tr>
                    <th className={headClass}>Who</th><th className={headClass}>What is wrong</th><th className={headClass}>Fix</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {binding.map((issue, index) => (
                      <tr key={`${issue.type}-${issue.guard_id ?? issue.client_name}-${index}`}>
                        <td className={cellClass}>
                          {issue.guard_name ?? issue.client_name ?? '-'}
                          {issue.guard_name && issue.client_name ? <span className="ml-1 text-xs text-gray-500">at {issue.client_name}</span> : null}
                        </td>
                        <td className={`${cellClass} ${issue.severity === 'info' ? 'text-gray-500 dark:text-gray-400' : ''}`}>{issue.detail}</td>
                        <td className={cellClass}>
                          {issue.fixable
                            ? <span className="text-green-700 dark:text-green-400">Can be filled</span>
                            : <span className="text-amber-600">Needs a decision</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === 'sites' && (
          <section className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
              <thead><tr>
                <th className={headClass}>Site</th><th className={headClass}>Guards needed per shift</th><th className={headClass}>Status</th><th className={headClass} />
              </tr></thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {sites.map((site) => {
                  const standingRows = site.requirements.filter((r) => r.starts_on === null && r.ends_on === null);
                  const specialRows = site.requirements.length - standingRows.length;
                  return (
                    <tr key={site.id}>
                      <td className={cellClass}>{site.name}</td>
                      <td className={cellClass}>
                        {standingRows.length === 0
                          ? <span className="text-gray-500">{site.required_guards > 0 ? `${site.required_guards} (no shift set)` : 'Not set'}</span>
                          : standingRows.map((r) => {
                            const t = shiftTemplates.find((x) => x.id === r.schedule_shift_id);
                            return <span key={r.schedule_shift_id} className="mr-3 whitespace-nowrap">{t?.name ?? 'Shift'}: {r.guards_required} <span className="text-xs text-gray-500">({site.staffed[String(r.schedule_shift_id)] ?? 0} on post)</span></span>;
                          })}
                        {specialRows > 0 && <span className="ml-1 text-xs text-gray-500">+{specialRows} special</span>}
                      </td>
                      <td className={cellClass}>
                        {site.confirmed
                          ? <span className="text-green-700 dark:text-green-400">Confirmed</span>
                          : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Please confirm</span>}
                      </td>
                      <td className={`${cellClass} text-right`}>
                        {canManage && (
                          <button type="button" className="text-coin-700 hover:underline dark:text-coin-400" onClick={() => { setEditingSite(site); setSiteOpen(true); }}>Edit</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      <GuardScheduleDialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} guard={scheduleGuard} sites={sites} templates={shiftTemplates} />
      <ReliefGroupDialog open={groupOpen} onClose={() => setGroupOpen(false)} group={editingGroup} prefill={prefill}
        guards={guards} relievers={relievers} groups={groups} templates={shiftTemplates} maxPerReliever={maxPerReliever} />
      <SiteRequirementsDialog open={siteOpen} onClose={() => setSiteOpen(false)} site={editingSite} templates={shiftTemplates} maxPerReliever={maxPerReliever} />

      <ConfirmDialog
        open={pendingRemove !== null}
        onOpenChange={(open) => { if (!open) setPendingRemove(null); }}
        title={`Take ${pendingRemove?.name ?? 'this guard'} off their post?`}
        description="Their future shifts are removed from today. Past days and shifts already started are kept."
        confirmLabel="Take off post"
        processing={busy}
        onConfirm={confirmRemove}
      />
      <ConfirmDialog
        open={pendingGroupDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingGroupDelete(null); }}
        title={`Remove ${pendingGroupDelete?.name ?? 'this group'}?`}
        description="The reliever stops covering these guards' off days from today. Their future relief shifts are removed."
        confirmLabel="Remove group"
        processing={busy}
        onConfirm={confirmGroupDelete}
      />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
