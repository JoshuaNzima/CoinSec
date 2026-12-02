import { useEffect, useState } from 'react';
import { safeRoute } from '@/utils/route';

export type Counters = {
  notifications_unread?: number;
  requisitions_my_open?: number;
  requisitions_needs_revision?: number;
  requisitions_pending_admin?: number;
  requisitions_pending_disbursement?: number;
  requisition_batches_pending_ack?: number;
  finance_approvals_pending?: number;
  finance_expenses_pending_mine?: number;
  budgets_my_open?: number;
  budgets_needs_revision?: number;
  budgets_pending_admin?: number;
  control_tickets_open?: number;
  control_incidents_open?: number;
  control_flags_pending?: number;
  control_downs_active?: number;
  alerts_active?: number;

  downs_open?: number;
  downs_escalated?: number;
  downs_resolved_today?: number;
  attendance_absent_today?: number;
  attendance_covered_today?: number;
  attendance_checked_in_today?: number;
  deployments_today?: number;

  assets_handovers_outstanding?: number;
  tasks_my_open?: number;
  tasks_my_overdue?: number;
  chat_transfers_pending?: number;
  supervisor_open_incidents?: number;
  supervisor_scans_today?: number;
};

/**
 * Backend counter scopes. Mirrors the `$wants(...)` branches in
 * CounterController::index().
 */
export type CounterSection =
  | 'all'
  | 'sidebar'
  | 'requisitions'
  | 'budgets'
  | 'control-room'
  | 'attendance'
  | 'finance'
  | 'assets'
  | 'tasks'
  | 'chat';

/** A single scope or a set of scopes to poll together. */
export type CounterSections = CounterSection | readonly CounterSection[];

const DEFAULT_POLL_MS = 30000;

let sharedCounters: Counters = {};
const listeners = new Set<(counters: Counters) => void>();

/**
 * Ref-count of every scope currently required by a mounted `useCounters`
 * caller.
 *
 * This is what resolves the shared-singleton keying problem: the layout can
 * ask for 'sidebar' while a dashboard asks for 'attendance', and instead of
 * two independent timers clobbering one another the single shared timer
 * fetches the UNION of both scopes in one request (`?section=attendance,sidebar`).
 * A scope is dropped from the union once its last subscriber unmounts.
 */
const sectionRefCounts = new Map<CounterSection, number>();

let sharedTimer: number | null = null;
let sharedPollMs = DEFAULT_POLL_MS;
let inFlight: Promise<void> | null = null;
let pendingTick = false;
let tickScheduled = false;

function toSections(input: CounterSections): CounterSection[] {
  const list = Array.isArray(input) ? (input as readonly CounterSection[]) : ([input] as CounterSection[]);
  const unique = Array.from(new Set(list));
  return unique.length > 0 ? unique : ['all'];
}

/** Stable, order-independent key used as an effect dependency. */
function toSectionKey(input: CounterSections): string {
  return [...toSections(input)].sort().join(',');
}

function requiredSections(): CounterSection[] {
  const sections = Array.from(sectionRefCounts.keys());
  // 'all' already covers every other scope; no point requesting both.
  return sections.includes('all') ? ['all'] : sections;
}

function scopeQuery(sections: CounterSection[]): string {
  return sections.includes('all') ? 'all' : [...sections].sort().join(',');
}

function counterUrl(query: string): string {
  const endpoint = safeRoute('counters.index');
  return query === 'all' ? endpoint : `${endpoint}?section=${encodeURIComponent(query)}`;
}

function applyPayload(payload: unknown, query: string): void {
  if (!payload || typeof payload !== 'object') return;
  // A full payload replaces the cache; a partial one is merged so a page's
  // scope never clobbers the counters another scope already populated.
  sharedCounters = query === 'all' ? (payload as Counters) : { ...sharedCounters, ...(payload as Counters) };
  listeners.forEach((fn) => fn(sharedCounters));
}

/** Fetch a single scope on demand (the `refresh` escape hatch). */
async function refreshSection(section: CounterSection = 'all'): Promise<void> {
  const query = scopeQuery([section]);
  try {
    const res = await fetch(counterUrl(query), { credentials: 'same-origin' });
    if (!res.ok) return;
    applyPayload(await res.json(), query);
  } catch {
    // Network hiccups are non-fatal: the next poll retries.
  }
}

/** Fetch the union of every scope any mounted caller currently needs. */
function tick(): void {
  const sections = requiredSections();
  if (sections.length === 0) return;

  if (inFlight) {
    // A fetch is already running; rerun once it settles so a scope added
    // mid-flight is not missed until the next interval.
    pendingTick = true;
    return;
  }

  const query = scopeQuery(sections);
  inFlight = fetch(counterUrl(query), { credentials: 'same-origin' })
    .then((res) => (res.ok ? (res.json() as Promise<Counters>) : null))
    .then((payload) => applyPayload(payload, query))
    .catch(() => {})
    .finally(() => {
      inFlight = null;
      if (pendingTick) {
        pendingTick = false;
        tick();
      }
    });
}

/**
 * Coalesce the burst of initial fetches that happens when a page mounts
 * several `useCounters` callers (layout, header, page) in one commit.
 */
function scheduleTick(): void {
  if (typeof window === 'undefined' || tickScheduled) return;
  tickScheduled = true;
  window.setTimeout(() => {
    tickScheduled = false;
    tick();
  }, 0);
}

function ensureTimer(pollMs: number): void {
  if (typeof window === 'undefined') return;
  if (sharedTimer && sharedPollMs === pollMs) return;
  if (sharedTimer) window.clearInterval(sharedTimer);
  sharedPollMs = pollMs;
  sharedTimer = window.setInterval(tick, pollMs);
}

function registerSections(sections: CounterSection[]): void {
  sections.forEach((section) => sectionRefCounts.set(section, (sectionRefCounts.get(section) ?? 0) + 1));
}

function unregisterSections(sections: CounterSection[]): void {
  sections.forEach((section) => {
    const remaining = (sectionRefCounts.get(section) ?? 1) - 1;
    if (remaining <= 0) sectionRefCounts.delete(section);
    else sectionRefCounts.set(section, remaining);
  });
}

/**
 * Subscribe to live counters, polling only the requested scope(s).
 *
 * @param pollMs  Poll interval in ms (shared process-wide).
 * @param section A single scope, or a set of scopes to poll together.
 */
export default function useCounters(pollMs: number = DEFAULT_POLL_MS, section: CounterSections = 'all') {
  const [counters, setCounters] = useState<Counters>(sharedCounters);
  const sectionsKey = toSectionKey(section);

  useEffect(() => {
    const sections = sectionsKey.split(',') as CounterSection[];

    registerSections(sections);
    listeners.add(setCounters);
    setCounters(sharedCounters);

    ensureTimer(pollMs);
    scheduleTick();

    return () => {
      listeners.delete(setCounters);
      unregisterSections(sections);
      if (listeners.size === 0 && sharedTimer) {
        window.clearInterval(sharedTimer);
        sharedTimer = null;
      }
    };
  }, [pollMs, sectionsKey]);

  return { counters, refresh: refreshSection };
}
