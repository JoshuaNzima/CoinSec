import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import AnimatedCounter from '@/Components/ui/AnimatedCounter';
import IconMapper from '@/Components/IconMapper';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { AddHolidayModal, EditHolidayModal } from '@/Components/HR/Roster/HolidayModals';
import { AddLeaveModal } from '@/Components/HR/Roster/AddEmployeeLeaveModal';
import { EditOffDayModal } from '@/Components/HR/Roster/EditOffDayModal';
import { EditLeaveModal } from '@/Components/HR/Roster/EditEmployeeLeaveModal';
import type { Employee, EventItem } from '@/Pages/HR/Roster/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface RosterPageProps extends PageProps {
  employees?: Employee[];
  initial_month?: string;
}

type AttendanceWarning = {
  date: string;
  offCount: number;
  totalEmployees: number;
  ratio: number;
  hasHoliday: boolean;
  severity: 'medium' | 'high';
};

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function startOfMonth(d: Date) {
  const nd = new Date(d);
  nd.setDate(1);
  nd.setHours(0, 0, 0, 0);
  return nd;
}
function endOfMonth(d: Date) {
  const nd = new Date(d);
  nd.setMonth(nd.getMonth() + 1);
  nd.setDate(0);
  nd.setHours(23, 59, 59, 999);
  return nd;
}
function getCalendarRange(d: Date) {
  const start = startOfMonth(d);
  const end = endOfMonth(d);
  const startDay = start.getDay(); // 0=Sun..6=Sat
  const gridStart = new Date(start);
  gridStart.setDate(start.getDate() - startDay); // start from Sunday
  const endDay = end.getDay();
  const gridEnd = new Date(end);
  gridEnd.setDate(end.getDate() + (6 - endDay));
  // Ensure 6 weeks (42 days)
  const days = Math.round((gridEnd.getTime() - gridStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  if (days < 42) gridEnd.setDate(gridEnd.getDate() + (42 - days));
  return { gridStart, gridEnd };
}

export default function Roster() {
  const { auth, employees = [], initial_month } = usePage<RosterPageProps>().props;
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    if (initial_month) {
      const d = new Date(initial_month);
      d.setDate(1);
      return d;
    }
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [addHolidayOpen, setAddHolidayOpen] = useState(false);
  const [addLeaveOpen, setAddLeaveOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [editHolidayOpen, setEditHolidayOpen] = useState(false);
  const [editLeaveOpen, setEditLeaveOpen] = useState(false);
  const [editOffDayOpen, setEditOffDayOpen] = useState(false);

  const { gridStart, gridEnd } = useMemo(() => getCalendarRange(currentMonth), [currentMonth]);

  const refreshEvents = useCallback(async () => {
    setLoading(true);
    try {
      // Parallel fetch both endpoints for better performance
      const [holidaysRes, leavesRes] = await Promise.all([
        fetch(safeRoute('hr.leaves.events', { start: formatYmd(gridStart), end: formatYmd(gridEnd) }), {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        }),
        fetch(safeRoute('hr.employee-leaves.events', { start: formatYmd(gridStart), end: formatYmd(gridEnd) }), {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        }),
      ]);

      let allEvents: EventItem[] = [];

      if (holidaysRes.ok) {
        const holidaysJson = await holidaysRes.json();
        // Filter only holidays from legacy endpoint
        const holidays = (holidaysJson.events || []).filter((e: EventItem) => e.entity === 'holiday');
        allEvents = [...allEvents, ...holidays];
      }

      if (leavesRes.ok) {
        const leavesJson = await leavesRes.json();
        const leaves = leavesJson.events || [];
        allEvents = [...allEvents, ...leaves];
      }

      setEvents(allEvents);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  }, [gridStart, gridEnd]);

  useEffect(() => {
    refreshEvents();
  }, [refreshEvents]);

  const days: Date[] = useMemo(() => {
    const arr: Date[] = [];
    const cur = new Date(gridStart);
    while (cur <= gridEnd) {
      arr.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return arr;
  }, [gridStart, gridEnd]);

  const monthLabel = currentMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  // Memoize events by date for O(1) lookup instead of O(n) filter per day
  const eventsByDate = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const e of events) {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    }
    return map;
  }, [events]);

  const getDayEvents = useCallback(
    (date: Date): EventItem[] => {
      const key = formatYmd(date);
      return eventsByDate[key] || [];
    },
    [eventsByDate],
  );

  const warningDays = useMemo<AttendanceWarning[]>(() => {
    if (!Array.isArray(employees) || !employees.length || !events.length) return [];
    const totalEmployees = employees.length;
    const byDate: Record<string, { offCount: number; hasHoliday: boolean }> = {};

    for (const e of events) {
      if (!byDate[e.date]) {
        byDate[e.date] = { offCount: 0, hasHoliday: false };
      }
      if (e.entity === 'off_day' || e.entity === 'employee_leave') {
        byDate[e.date].offCount += 1;
      }
      if (e.entity === 'holiday') {
        byDate[e.date].hasHoliday = true;
      }
    }

    const list: AttendanceWarning[] = [];
    Object.entries(byDate).forEach(([date, info]) => {
      if (!info.offCount) return;
      const ratio = info.offCount / totalEmployees;
      // Only flag days where a significant share of employees are off
      const severity: AttendanceWarning['severity'] | null = ratio >= 0.5 ? 'high' : ratio >= 0.25 ? 'medium' : null;
      if (!severity) return;
      list.push({
        date,
        offCount: info.offCount,
        totalEmployees,
        ratio,
        hasHoliday: info.hasHoliday,
        severity,
      });
    });

    list.sort((a, b) => {
      if (b.ratio !== a.ratio) return b.ratio - a.ratio;
      return a.date.localeCompare(b.date);
    });

    return list.slice(0, 6);
  }, [events, employees]);

  const openEvent = (e: EventItem) => {
    setSelectedEvent(e);
    if (e.entity === 'holiday') {
      setEditHolidayOpen(true);
    } else if (e.entity === 'employee_leave') {
      setEditLeaveOpen(true);
    } else {
      setEditOffDayOpen(true);
    }
  };

  // Stats calculations
  const stats = useMemo(() => {
    const totalEvents = events.length;
    const holidays = events.filter((e) => e.entity === 'holiday').length;
    const leaves = events.filter((e) => e.entity === 'off_day' || e.entity === 'employee_leave').length;
    const totalEmployees = Array.isArray(employees) ? employees.length : 0;

    return { totalEvents, holidays, leaves, totalEmployees };
  }, [events, employees]);

  return (
    <AuthenticatedLayout header="Leave Management" user={auth?.user}>
      <Head title="Leave Management" />
      <PageContainer>
        <PageHeader title={"Leave Management"} />
      <div className="min-h-screen bg-red-50 dark:bg-gray-900">
        {/* Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-700 to-rose-800 text-white">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                  <IconMapper name="Calendar" size={28} />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold">Roster & Calendar</h1>
                  <p className="text-red-100 text-sm mt-1">Manage leave, holidays, and attendance</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <IconMapper name="ChevronLeft" size={20} />
                </Button>
                <span className="text-lg font-semibold min-w-[140px] text-center">{monthLabel}</span>
                <Button
                  variant="outline"
                  onClick={() => setCurrentMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <IconMapper name="ChevronRight" size={20} />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-5 border-l-4 border-l-red-500">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <IconMapper name="Users" size={20} className="text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    <AnimatedCounter value={stats.totalEmployees} />
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Employees</p>
                </div>
              </div>
            </Card>
            <Card className="p-5 border-l-4 border-l-amber-500">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                  <IconMapper name="CalendarX" size={20} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    <AnimatedCounter value={stats.leaves} />
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Leaves</p>
                </div>
              </div>
            </Card>
            <Card className="p-5 border-l-4 border-l-red-600">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <IconMapper name="Flag" size={20} className="text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    <AnimatedCounter value={stats.holidays} />
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Holidays</p>
                </div>
              </div>
            </Card>
            <Card className="p-5 border-l-4 border-l-blue-500">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <IconMapper name="CalendarDays" size={20} className="text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    <AnimatedCounter value={stats.totalEvents} />
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Events</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Action Bar */}
          <Card className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-sm bg-red-600" /> Holiday
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-sm bg-coin-700" /> Off Day
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-sm bg-amber-500" /> Sick Leave
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" /> Annual Leave
                </div>
                {loading && (
                  <div className="text-gray-500 dark:text-gray-400">
                    <IconMapper name="Loader2" size={16} className="animate-spin mr-1" /> Loading...
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setAddLeaveOpen(true)}>
                  <IconMapper name="Plus" size={16} className="mr-1" />
                  Add Leave
                </Button>
                <Button variant="destructive" onClick={() => setAddHolidayOpen(true)}>
                  <IconMapper name="Flag" size={16} className="mr-1" />
                  Add Holiday
                </Button>
              </div>
            </div>
          </Card>

          {/* Attendance Warnings */}
          {warningDays.length > 0 && (
            <Card className="border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-900/20">
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <IconMapper name="AlertTriangle" size={20} className="text-amber-600 dark:text-amber-400" />
                  <h3 className="font-bold text-amber-900 dark:text-amber-100">Attendance Warnings</h3>
                  <Badge variant="outline" className="border-amber-500 text-amber-700 dark:text-amber-300">
                    {warningDays.length} days
                  </Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {warningDays.map((w) => {
                    const d = new Date(w.date);
                    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                    return (
                      <div
                        key={w.date}
                        className="flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-lg"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 dark:text-gray-100">{label}</span>
                            {w.hasHoliday && (
                              <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                                Holiday
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            {w.offCount} off out of {w.totalEmployees} ({Math.round(w.ratio * 100)}%)
                          </div>
                        </div>
                        <Badge
                          className={
                            w.severity === 'high'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                          }
                        >
                          {w.severity === 'high' ? 'High Risk' : 'Medium'}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          {/* Calendar Grid */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 bg-gray-50 dark:bg-gray-900/50 border-b dark:border-gray-800">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div
                  key={d}
                  className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 px-2 py-3 text-center"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((d, idx) => {
                const inMonth = d.getMonth() === currentMonth.getMonth();
                const evs = getDayEvents(d);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                return (
                  <div
                    key={d.toISOString()}
                    className={`min-h-[100px] sm:min-h-[120px] border-b border-r dark:border-gray-800 p-2 ${
                      inMonth
                        ? isWeekend
                          ? 'bg-red-50/50 dark:bg-red-950/10'
                          : 'bg-white dark:bg-gray-900'
                        : 'bg-gray-50/50 text-gray-400 dark:bg-gray-950 dark:text-gray-600'
                    }`}
                  >
                    <div
                      className={`text-sm font-medium mb-1 ${
                        inMonth
                          ? isWeekend
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-gray-900 dark:text-gray-100'
                          : 'text-gray-400 dark:text-gray-600'
                      }`}
                    >
                      {d.getDate()}
                    </div>
                    <div className="space-y-1">
                      {evs.slice(0, 3).map((e) => (
                        <button
                          key={`${e.entity}-${e.entity_id}-${e.date}`}
                          type="button"
                          onClick={() => openEvent(e)}
                          className={`text-left w-full truncate text-[10px] sm:text-xs px-1.5 py-0.5 rounded text-white hover:opacity-90 transition-opacity ${
                            e.color === 'red' ? 'bg-red-600' : 'bg-coin-700'
                          }`}
                        >
                          {e.title}
                        </button>
                      ))}
                      {evs.length > 3 && (
                        <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
                          +{evs.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <AddHolidayModal
          open={addHolidayOpen}
          onClose={() => setAddHolidayOpen(false)}
          onSaved={() => {
            setAddHolidayOpen(false);
            refreshEvents();
          }}
        />

        <EditHolidayModal
          open={editHolidayOpen}
          onClose={() => {
            setEditHolidayOpen(false);
            setSelectedEvent(null);
          }}
          event={selectedEvent}
          onSaved={() => {
            setEditHolidayOpen(false);
            setSelectedEvent(null);
            refreshEvents();
          }}
        />

        <AddLeaveModal
          open={addLeaveOpen}
          onClose={() => setAddLeaveOpen(false)}
          onSaved={() => {
            setAddLeaveOpen(false);
            refreshEvents();
          }}
        />

        <EditLeaveModal
          open={editLeaveOpen}
          onClose={() => {
            setEditLeaveOpen(false);
            setSelectedEvent(null);
          }}
          event={selectedEvent}
          onSaved={() => {
            setEditLeaveOpen(false);
            setSelectedEvent(null);
            refreshEvents();
          }}
        />
        <EditOffDayModal
          open={editOffDayOpen}
          onClose={() => {
            setEditOffDayOpen(false);
            setSelectedEvent(null);
          }}
          onSaved={() => {
            setEditOffDayOpen(false);
            setSelectedEvent(null);
            refreshEvents();
          }}
          event={selectedEvent?.entity === 'off_day' ? selectedEvent : null}
        />
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
