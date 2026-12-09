export type Employee = {
  id: number;
  name: string;
  employee_id?: string;
  type: string;
  type_label: string;
  model: string;
};

export type LeaveType =
  | 'off_day'
  | 'sick_leave'
  | 'annual_leave'
  | 'unpaid_leave'
  | 'maternity_leave'
  | 'paternity_leave'
  | 'bereavement_leave';

export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export type EmployeeLeave = {
  id?: number;
  employee_type: string;
  employee_id: number;
  start_date: string;
  end_date?: string | null;
  type: LeaveType;
  reason?: string | null;
  status: LeaveStatus;
  notes?: string | null;
};

export function countCalendarLeaveDays(start: string, end?: string | null): number {
  if (!start) return 0;

  const first = Date.parse(`${start}T00:00:00Z`);
  const last = Date.parse(`${end || start}T00:00:00Z`);

  if (Number.isNaN(first) || Number.isNaN(last) || last < first) return 0;

  return Math.floor((last - first) / 86_400_000) + 1;
}

export type Holiday = { id?: number; name: string; date: string; is_recurring?: boolean; type?: 'company' | 'public' };

export type EventBase = {
  entity_id: number;
  date: string; // YYYY-MM-DD
  title: string;
  color: string;
};

export type HolidayEvent = EventBase & {
  entity: 'holiday';
  type: 'holiday';
  meta: { is_recurring: boolean; holiday_type: 'company' | 'public' | null };
};

export type EmployeeLeaveEvent = EventBase & {
  entity: 'employee_leave';
  type: LeaveType;
  meta: {
    leave_id: number;
    employee_type: string;
    employee_id: number;
    employee_name: string;
    reason: string | null;
    leave_type: LeaveType;
    start_date: string | null;
    end_date: string | null;
    leave_days: number;
    status: LeaveStatus;
  };
};

export type OffDayEvent = EventBase & {
  entity: 'off_day';
  type: 'off_day';
  meta: {
    guard_id: number;
    guard: { id: number; name: string; employee_id: string | null } | null;
    reason: string | null;
    start_date: string | null;
    end_date: string | null;
  };
};

export type EventItem = HolidayEvent | EmployeeLeaveEvent | OffDayEvent;

export interface OffDayFormData {
  guard_id: number;
  start_date: string;
  end_date: string;
  reason: string;
}
