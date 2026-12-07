import React from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer } from '@/Components/ui/page-container';
import TrainingPageHeader from '@/Components/Training/TrainingPageHeader';
import { safeRoute } from '@/utils/route';
import type { User } from '@/types';

type Trainee = { id: number; name: string };
type AttendanceRecord = {
  id: number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  trainee: Trainee | null;
  recorder: { id: number; name: string } | null;
};
type PageProps = {
  auth: { user: User };
  records: {
    data: AttendanceRecord[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  summary: Partial<Record<AttendanceRecord['status'], number>>;
  trainees: Trainee[];
  filters: { start_date: string; end_date: string; trainee_id?: string | number | null };
};

const fieldClassName =
  'w-full rounded-lg border-gray-300 bg-white text-gray-900 focus:border-coin-500 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

const statusStyles: Record<AttendanceRecord['status'], string> = {
  present: 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-300',
  absent: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300',
  late: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  excused: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
};

function formatTime(value: string | null) {
  if (!value) return '—';
  return value.includes('T') || value.includes(' ') ? value.slice(11, 16) : value.slice(0, 5);
}

export default function AttendanceReport() {
  const { auth, records, summary, trainees, filters } = usePage<PageProps>().props;
  const [startDate, setStartDate] = React.useState(filters.start_date);
  const [endDate, setEndDate] = React.useState(filters.end_date);
  const [traineeId, setTraineeId] = React.useState(String(filters.trainee_id ?? ''));
  const total = Object.values(summary).reduce((sum, count) => sum + Number(count ?? 0), 0);

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    router.get(
      safeRoute('training.attendance.report'),
      { start_date: startDate, end_date: endDate, trainee_id: traineeId },
      { preserveState: true, preserveScroll: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout header="Attendance Report" user={auth.user}>
      <Head title="Attendance Report" />
      <PageContainer>
        <TrainingPageHeader
          title="Attendance report"
          description="Review attendance records, check-in times, and recording staff."
          actions={
            <a
              href={safeRoute('training.attendance.index')}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <IconMapper name="ArrowLeft" className="h-4 w-4" />
              Record attendance
            </a>
          }
        />
        <main className="space-y-6">

          <form
            onSubmit={applyFilters}
            className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              From
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className={`${fieldClassName} mt-1`}
                required
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              To
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className={`${fieldClassName} mt-1`}
                required
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Trainee
              <select
                value={traineeId}
                onChange={(event) => setTraineeId(event.target.value)}
                className={`${fieldClassName} mt-1`}
              >
                <option value="">All trainees</option>
                {trainees.map((trainee) => (
                  <option key={trainee.id} value={trainee.id}>
                    {trainee.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800"
            >
              <IconMapper name="Filter" className="h-4 w-4" />
              Apply filters
            </button>
          </form>

          <section aria-label="Attendance summary" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {(['present', 'late', 'absent', 'excused'] as const).map((status) => (
              <div
                key={status}
                className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <p className="text-sm capitalize text-gray-500 dark:text-gray-400">{status}</p>
                <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {Number(summary[status] ?? 0)}
                </p>
              </div>
            ))}
            <div className="col-span-2 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/60 lg:col-span-1">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total records</p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{total}</p>
            </div>
          </section>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Records</h2>
              <span className="text-sm text-gray-500 dark:text-gray-400">{records.total} results</span>
            </div>
            {records.data.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-800/70">
                    <tr>
                      {['Date', 'Trainee', 'Status', 'Check in', 'Check out', 'Notes', 'Recorded by'].map((heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {records.data.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                          {record.date}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">
                          {record.trainee?.name ?? 'Trainee unavailable'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[record.status]}`}>
                            {record.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                          {formatTime(record.check_in_time)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                          {formatTime(record.check_out_time)}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {record.notes || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {record.recorder?.name ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-4 py-12 text-center">
                <IconMapper name="CalendarDays" className="mx-auto h-10 w-10 text-gray-400" />
                <p className="mt-3 font-medium text-gray-900 dark:text-gray-100">No attendance records found</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Try a different date range or select all trainees.
                </p>
              </div>
            )}
            <Pagination
              currentPage={records.current_page}
              lastPage={records.last_page}
              total={records.total}
              perPage={records.per_page}
              from={records.from ?? 0}
              to={records.to ?? 0}
              baseUrl={safeRoute('training.attendance.report')}
              filters={{ start_date: startDate, end_date: endDate, trainee_id: traineeId }}
            />
          </div>
        </main>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
