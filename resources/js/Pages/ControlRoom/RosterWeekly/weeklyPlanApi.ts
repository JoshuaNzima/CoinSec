import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import { jsonWriteHeaders } from '@/utils/csrf';
import type {
  WeeklyGridData,
  WeeklyPlanCell,
  WeeklyPlanStatus,
  WeeklyShiftType,
} from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Weekly planner endpoints (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four requests the planner makes. The page built all four inline, with the
// URL spelled out as a raw route-helper call in each one (core 5.1, contract 8.11),
// the token read from a fifth local copy of the csrf-tag lookup, and the
// response handled differently every time - one checked `res.ok` and toasted,
// one swallowed every failure in a bare `catch`, one assumed success.
//
// Each call answers the same shape here: whether it worked, the status, and the
// body when there is one. Deciding what to say to the operator is the hook's
// job, not the request's.
// ===================================================================

/** The parameters the grid and the saved plan are both read with. */
export interface WeeklyReadParams {
  /** The Monday of the week, as `Y-m-d`. */
  start: string;
  shiftType: WeeklyShiftType;
  zoneId?: number | '';
  supervisorId?: number | '';
}

/** The saved plan someone is editing, with its entries keyed guard then day. */
export interface WeeklyPlanPayload {
  plan: WeeklyPlanStatus | null;
  entries: Record<number, Record<string, WeeklyPlanCell>> | null;
}

/** The outcome of a read or a write: whether it landed, and the status it had. */
export interface WeeklyRequestResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

/** Append the set parameters to a resolved route as a query string. */
export function withQuery(url: string, params: Record<string, string | number | undefined | null | ''>): string {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    query.set(key, String(value));
  });

  const encoded = query.toString();
  return encoded === '' ? url : `${url}?${encoded}`;
}

/** The query the grid read sends, minus the week and shift type. */
function readParams(params: WeeklyReadParams): Record<string, string | number> {
  return {
    start: params.start,
    shift_type: params.shiftType,
    ...(params.zoneId ? { zone_id: Number(params.zoneId) } : {}),
    ...(params.supervisorId ? { supervisor_id: Number(params.supervisorId) } : {}),
  };
}

/** One JSON read, with every failure turned into `ok: false`. */
async function readJson<T>(url: string): Promise<WeeklyRequestResult<T>> {
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });

    if (!response.ok) {
      return { ok: false, status: response.status, data: null };
    }

    return { ok: true, status: response.status, data: (await response.json()) as T };
  } catch {
    // A dropped connection is a failed read, not an exception the click handler
    // should have to catch.
    return { ok: false, status: 0, data: null };
  }
}

/** The guard grid for a week. */
export function fetchWeeklyGrid(params: WeeklyReadParams): Promise<WeeklyRequestResult<WeeklyGridData>> {
  return readJson<WeeklyGridData>(withQuery(rosterRoutes.weeklyData(), readParams(params)));
}

/**
 * The saved plan for a week and supervisor.
 *
 * A week nobody has planned yet answers 404 with no body, which is a normal
 * empty plan rather than a failure - so this reports `ok` with nothing in it and
 * lets the caller treat "no plan" and "draft plan" the same way.
 */
export async function fetchWeeklyPlan(
  params: WeeklyReadParams & { supervisorId: number },
): Promise<WeeklyRequestResult<WeeklyPlanPayload>> {
  const result = await readJson<{ plan?: WeeklyPlanStatus | null; entries?: Record<number, Record<string, WeeklyPlanCell>> | null }>(
    withQuery(rosterRoutes.weeklyPlan(), {
      start: params.start,
      supervisor_id: params.supervisorId,
      shift_type: params.shiftType,
    }),
  );

  if (!result.data) {
    return { ok: result.ok, status: result.status, data: { plan: null, entries: null } };
  }

  return {
    ok: result.ok,
    status: result.status,
    data: { plan: result.data.plan ?? null, entries: result.data.entries ?? null },
  };
}

/** One JSON write, whose body the caller has already built. */
async function writeJson(url: string, body: unknown): Promise<WeeklyRequestResult<null>> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: jsonWriteHeaders(),
      body: JSON.stringify(body),
    });

    return { ok: response.ok, status: response.status, data: null };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

/** Save the staged draft. */
export function saveWeeklyDraft(body: {
  start: string;
  supervisorId: number;
  shiftType: WeeklyShiftType;
  entries: unknown[];
}): Promise<WeeklyRequestResult<null>> {
  return writeJson(rosterRoutes.weeklyPlanSave(), {
    start: body.start,
    supervisor_id: body.supervisorId,
    shift_type: body.shiftType,
    entries: body.entries,
  });
}

/** Publish (and lock) the week. */
export function publishWeeklyPlan(body: {
  start: string;
  supervisorId: number;
  shiftType: WeeklyShiftType;
  startTime: string;
  endTime: string;
}): Promise<WeeklyRequestResult<null>> {
  return writeJson(rosterRoutes.weeklyPlanPublish(), {
    start: body.start,
    supervisor_id: body.supervisorId,
    shift_type: body.shiftType,
    start_time: body.startTime,
    end_time: body.endTime,
  });
}
