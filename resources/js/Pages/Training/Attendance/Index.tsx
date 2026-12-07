import React, { useState } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { format } from 'date-fns';
import { PageContainer } from '@/Components/ui/page-container';
import TrainingPageHeader from '@/Components/Training/TrainingPageHeader';
import { safeRoute } from '@/utils/route';
import type { User } from '@/types';
import { showAlert } from '@/Components/ui/dialog-service';



interface Trainee {
  id: number;
  name: string;
  status: string;
  attendance?: AttendanceRecord[];
}

interface AttendanceRecord {
  id: number;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes: string | null;
  recorder?: { id: number; name: string };
}

interface SummaryItem {
  trainee_id: number;
  status: string;
  count: number;
}

interface PageProps {
  [key: string]: unknown;
  auth: { user: User };
  trainees: Trainee[];
  summary: SummaryItem[];
  filters: { date: string; trainee_id?: number };
}

const fieldClassName =
  'w-full rounded-lg border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-coin-500 focus:border-coin-500';

function formatInputTime(value: string | null | undefined) {
  if (!value) return '';
  return value.includes('T') || value.includes(' ') ? value.slice(11, 16) : value.slice(0, 5);
}

export default function AttendanceIndex() {
  const props = usePage<PageProps>().props;
  const auth = props.auth || {};
  const trainees = props.trainees || [];
  const summary = props.summary || [];
  const filters = props.filters || { date: format(new Date(), 'yyyy-MM-dd') };

  const [selectedDate, setSelectedDate] = useState(filters.date || format(new Date(), 'yyyy-MM-dd'));
  const [attendanceData, setAttendanceData] = useState<
    Record<number, { status: string; check_in: string; check_out: string; notes: string }>
  >({});
  const [loading, setLoading] = useState(false);
  const monthlyTotals = summary.reduce<Record<string, number>>((totals, item) => {
    totals[item.status] = (totals[item.status] || 0) + Number(item.count || 0);
    return totals;
  }, {});
  const selectedCount = Object.values(attendanceData).filter((item) => item.status).length;

  const statusColors: Record<string, string> = {
    present: 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-400',
    absent: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400',
    late: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    excused: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  };

  const handleStatusChange = (traineeId: number, status: string) => {
    setAttendanceData((prev) => ({
      ...prev,
      [traineeId]: { ...(prev[traineeId] || {}), status },
    }));
  };

  const handleTimeChange = (traineeId: number, field: 'check_in' | 'check_out', value: string) => {
    setAttendanceData((prev) => ({
      ...prev,
      [traineeId]: { ...(prev[traineeId] || {}), [field]: value },
    }));
  };

  const handleNotesChange = (traineeId: number, value: string) => {
    setAttendanceData((prev) => ({
      ...prev,
      [traineeId]: { ...(prev[traineeId] || {}), notes: value },
    }));
  };

  const submitAttendance = async () => {
    const attendances = Object.entries(attendanceData)
      .filter(([_, data]) => data.status)
      .map(([traineeId, data]) => ({
        trainee_id: parseInt(traineeId),
        status: data.status,
        check_in_time: data.check_in || null,
        check_out_time: data.check_out || null,
        notes: data.notes || null,
      }));

    if (attendances.length === 0) {
      await showAlert('Please select at least one attendance status');
      return;
    }

    setLoading(true);
    router.post(
      safeRoute('training.attendance.store.bulk'),
      {
        date: selectedDate,
        attendances,
      },
      {
        onSuccess: () => {
          setAttendanceData({});
          setLoading(false);
        },
        onError: () => setLoading(false),
      },
    );
  };

  const getAttendanceForTrainee = (trainee: Trainee) => {
    return trainee.attendance?.[0];
  };

  return (
    <AuthenticatedLayout header="Trainee Attendance" user={auth.user}>
      <Head title="Attendance" />
      <PageContainer>
        <TrainingPageHeader
          title="Daily attendance"
          description="Record attendance for active trainees and review monthly totals."
          actions={
            <a
              href={safeRoute('training.attendance.report')}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <IconMapper name="FileText" className="h-4 w-4" />
              View report
            </a>
          }
        />
        <div className="space-y-6">

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Monthly attendance totals">
          {(['present', 'late', 'absent', 'excused'] as const).map((status) => (
            <div
              key={status}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            >
              <p className="text-sm capitalize text-gray-500 dark:text-gray-400">This month · {status}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
                {monthlyTotals[status] || 0}
              </p>
            </div>
          ))}
        </section>

        {/* Date Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setAttendanceData({});
                  router.get(safeRoute('training.attendance.index'), { date: e.target.value }, { preserveState: true });
                }}
                className={fieldClassName}
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={submitAttendance}
                disabled={loading || selectedCount === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:opacity-50"
              >
                <IconMapper name="Save" className="h-4 w-4" />
                {loading ? 'Saving...' : `Save attendance${selectedCount ? ` (${selectedCount})` : ''}`}
              </button>
            </div>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Trainee
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Check In
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Check Out
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Notes
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Current Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {trainees.map((trainee) => {
                  const currentAttendance = getAttendanceForTrainee(trainee);
                  const currentData = attendanceData[trainee.id];
                  return (
                    <tr key={trainee.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{trainee.name}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          value={currentData?.status ?? currentAttendance?.status ?? ''}
                          onChange={(e) => handleStatusChange(trainee.id, e.target.value)}
                          className={fieldClassName}
                        >
                          <option value="">Select...</option>
                          <option value="present">Present</option>
                          <option value="absent">Absent</option>
                          <option value="late">Late</option>
                          <option value="excused">Excused</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="time"
                          value={currentData?.check_in ?? formatInputTime(currentAttendance?.check_in_time)}
                          onChange={(e) => handleTimeChange(trainee.id, 'check_in', e.target.value)}
                          className={fieldClassName}
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="time"
                          value={currentData?.check_out ?? formatInputTime(currentAttendance?.check_out_time)}
                          onChange={(e) => handleTimeChange(trainee.id, 'check_out', e.target.value)}
                          className={fieldClassName}
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={currentData?.notes ?? currentAttendance?.notes ?? ''}
                          onChange={(e) => handleNotesChange(trainee.id, e.target.value)}
                          placeholder="Notes..."
                          className={fieldClassName}
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {currentAttendance && (
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[currentAttendance.status]}`}
                          >
                            {currentAttendance.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {trainees.length === 0 && (
            <div className="px-4 py-12 text-center">
              <IconMapper name="Users" className="mx-auto h-10 w-10 text-gray-400" />
              <p className="mt-3 font-medium text-gray-900 dark:text-gray-100">No active trainees to mark</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Trainees appear here once their training has started.
              </p>
            </div>
          )}
        </div>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
