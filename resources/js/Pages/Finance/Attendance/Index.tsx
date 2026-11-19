import React, { type FormEvent, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import { Badge } from '@/Components/ui/badge';
import { safeRoute } from '@/utils/route';

interface AttendanceRow {
  id: number;
  date: string;
  guard: { name: string; employee_id: string } | null;
  supervisor: string | null;
  site: string | null;
  check_in: string | null;
  check_out: string | null;
  hours_worked: number;
  status: string;
}

interface Paginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from: number | null;
  to: number | null;
}

interface Props {
  attendance: Paginator<AttendanceRow>;
  filters: { date: string; status: string; search: string };
}

const statuses = ['present', 'late', 'absent', 'half_day', 'leave'];
const humanize = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function FinanceAttendanceIndex({ attendance, filters }: Props) {
  const [date, setDate] = useState(filters.date);
  const [status, setStatus] = useState(filters.status);
  const [search, setSearch] = useState(filters.search);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = Object.fromEntries(
      Object.entries({ date, status, search }).filter(([, value]) => value.trim() !== ''),
    );
    router.get(safeRoute('finance.attendance.index'), query, {
      preserveState: true,
      preserveScroll: true,
      replace: true,
    });
  };

  return (
    <AuthenticatedLayout header="Attendance">
      <Head title="Attendance" />
      <PageContainer>
        <PageHeader
          title="Attendance"
          description="Read-only daily attendance records for guards. Finance users cannot edit or record attendance."
        />

        <Card>
          <CardContent className="p-4">
            <form onSubmit={applyFilters} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Attendance date
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                />
              </label>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Status
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="">All statuses</option>
                  {statuses.map((value) => (
                    <option key={value} value={value}>
                      {humanize(value)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 sm:col-span-2">
                Search guard
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  maxLength={100}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                />
              </label>
              <div className="sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-offset-gray-950"
                >
                  Apply filters
                </button>
              </div>
            </form>
          </CardContent>
        </Card>

        {attendance.data.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="Try another date or adjust the search filters."
            variant="card"
          />
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {attendance.data.map((record) => (
              <Card key={record.id}>
                <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Guard</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {record.guard?.name ?? 'Unknown'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Employee ID: {record.guard?.employee_id ?? 'Unavailable'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Site</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{record.site ?? 'Not recorded'}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Supervisor: {record.supervisor ?? 'Not recorded'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Shift times</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {record.check_in ?? 'No check-in'} – {record.check_out ?? 'No check-out'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {Number(record.hours_worked).toFixed(2)} hours
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Status</div>
                    <Badge className="capitalize">{humanize(record.status)}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Pagination
              currentPage={attendance.current_page}
              lastPage={attendance.last_page}
              total={attendance.total}
              perPage={attendance.per_page}
              from={attendance.from ?? 0}
              to={attendance.to ?? 0}
              baseUrl={safeRoute('finance.attendance.index')}
              filters={filters}
            />
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
