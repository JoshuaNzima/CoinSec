import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import GuardDetailsModal from '@/Components/Guards/GuardDetailsModal';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import { StatCard } from '@/Components/ui/StatCard';
import { normalizePagination } from '@/utils/pagination';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';


interface Guard {
  id: number;
  name: string;
  employee_id: string;
  phone?: string;
  email?: string;
  status?: string;
  supervisor?: { id: number; name: string } | null;
  site?: { id: number; name: string } | null;
  is_profile_complete?: boolean;
  is_on_duty?: boolean;
  attendance_rate?: number;
  performance_score?: number;
  shifts_this_month?: number;
  incidents_count?: number;
  joined_date?: string;
}

interface Filters {
  search?: string;
  status?: string;
  per_page?: number | string;
  view?: 'active' | 'inactive';
}

interface GuardsIndexProps {
  guards: {
    data: Guard[];
    meta?: any;
    links?: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: Filters;
  stats: {
    total_guards: number;
    active_guards: number;
    inactive_guards: number;
    on_duty_today: number;
    average_attendance: number;
    average_performance: number;
    total_incidents: number;
    filtered_total?: number;
    unfiltered_total?: number;
  };
}

export default function GuardsIndex({ guards, filters, stats }: GuardsIndexProps) {
  const [search, setSearch] = React.useState(filters.search || '');
  const view = filters.view || 'active';
  const [selectedGuardDetails, setSelectedGuardDetails] = useState<any | null>(null);
  const { meta } = normalizePagination(guards, Number(filters?.per_page ?? 20));
  const [perPage] = React.useState<number>(meta.per_page);

  const openDetails = async (guardId: number) => {
    try {
      const res = await fetch(safeRoute('admin.guards.json', guardId), {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      const data = await res.json();
      setSelectedGuardDetails(data);
    } catch {}
  };

  const handleComplianceUpdate = async (
    guardId: number,
    data: { fingerprint_registered?: boolean; uniform_issued?: boolean; equipment_issued?: string[] },
  ) => {
    try {
      const res = await fetch(safeRoute('admin.guards.compliance', guardId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
        },
        credentials: 'same-origin',
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success && selectedGuardDetails) {
        setSelectedGuardDetails({
          ...selectedGuardDetails,
          ...result.guard,
        });
      }
    } catch (error) {
      console.error('Failed to update compliance:', error);
    }
  };

  const handleSearch = () => {
    router.get(safeRoute('admin.guards.index'), { search, per_page: perPage, view }, { preserveState: true });
  };

  const handleViewChange = (nextView: 'active' | 'inactive') => {
    router.get(
      safeRoute('admin.guards.index'),
      { search, per_page: perPage, view: nextView },
      { preserveState: true, preserveScroll: true },
    );
  };

  // Stats cards
  const statCards = useMemo(
    () => [
      {
        icon: <IconMapper name="Shield" size={24} />,
        title: 'Total Guards',
        value: stats.total_guards,
        subtitle: 'All personnel',
        color: 'red' as const,
      },
      {
        icon: <IconMapper name="CheckCircle" size={24} />,
        title: 'Active Guards',
        value: stats.active_guards,
        subtitle: 'Currently active',
        color: 'green' as const,
      },
      {
        icon: <IconMapper name="XCircle" size={24} />,
        title: 'Inactive Guards',
        value: stats.inactive_guards,
        subtitle: 'Not currently active',
        color: 'slate' as const,
      },
      {
        icon: <IconMapper name="MapPin" size={24} />,
        title: 'On Duty Now',
        value: stats.on_duty_today,
        subtitle: 'Assigned to sites',
        color: 'blue' as const,
      },
      {
        icon: <IconMapper name="TrendingUp" size={24} />,
        title: 'Avg Attendance',
        value: `${stats.average_attendance}%`,
        subtitle: 'This month',
        color: 'purple' as const,
      },
    ],
    [stats],
  );

  const getPerformanceColor = (score?: number) => {
    if (!score) return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    if (score >= 90) return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
    if (score >= 70) return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
    if (score >= 50) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
  };

  const getAttendanceColor = (rate?: number) => {
    if (!rate) return 'text-gray-600 dark:text-gray-400';
    if (rate >= 95) return 'text-green-600 dark:text-green-400';
    if (rate >= 80) return 'text-blue-600 dark:text-blue-400';
    if (rate >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <AuthenticatedLayout header="Guards Directory">
      <Head title="Guards Directory" />
      <PageContainer>
        <PageHeader
          title="Guards directory"
          description="Review guard profiles, assignments, attendance, and performance."
          actions={
            <Link
              href={safeRoute('admin.guards.export')}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <IconMapper name="Download" size={18} />
              Export
            </Link>
          }
        />
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Guard status filters">
          {(['active', 'inactive'] as const).map((nextView) => {
            const selected = view === nextView;
            const count = nextView === 'active' ? stats.active_guards : stats.inactive_guards;

            return (
              <button
                key={nextView}
                type="button"
                aria-pressed={selected}
                onClick={() => handleViewChange(nextView)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  selected
                    ? 'bg-coin-700 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                {nextView === 'active' ? 'Active Guards' : 'Inactive Guards'} ({count})
              </button>
            );
          })}
        </div>
          {/* Stats Grid */}
          <StatGrid columns={6} className="mb-6">
            {statCards.map((stat, idx) => (
              <StatCard key={idx} {...stat} />
            ))}
          </StatGrid>

          {/* Filters */}
          <Card className="p-4 md:p-5 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <span className="absolute left-3 top-3 text-gray-400">
                  <IconMapper name="Search" size={20} />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search by name, employee ID or phone..."
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-950 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-coin-500 focus:border-coin-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleSearch} className="bg-coin-700 hover:bg-coin-800 dark:bg-coin-600 dark:hover:bg-coin-500">
                  <IconMapper name="Search" size={18} className="mr-2" />
                  Search
                </Button>
              </div>
            </div>
            {/* Filtered count context — shown whenever any filter is active */}
            {stats.filtered_total !== undefined && stats.filtered_total !== stats.unfiltered_total && (
              <div className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Showing <span className="font-semibold text-gray-700 dark:text-gray-200">{stats.filtered_total}</span>{' '}
                of <span className="font-semibold text-gray-700 dark:text-gray-200">{stats.unfiltered_total}</span>{' '}
                total guards
                {filters.status && filters.status !== 'all' && (
                  <span>
                    {' '}
                    &middot; filtered by status: <span className="font-medium">{filters.status.replace('_', ' ')}</span>
                  </span>
                )}
              </div>
            )}
          </Card>

          {/* Mobile Cards */}
          <div className="md:hidden grid gap-4 mb-6">
            {guards.data.map((guard) => (
              <div
                key={guard.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-coin-600 to-coin-800 flex items-center justify-center text-white font-bold text-lg">
                    {guard.name?.charAt(0) || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <button onClick={() => openDetails(guard.id)} className="text-left">
                      <p className="font-medium text-gray-900 dark:text-gray-100 truncate hover:underline">
                        {guard.name}
                      </p>
                    </button>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{guard.employee_id}</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Status:</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        guard.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {guard.status || 'Active'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Site:</span>
                    <span className="text-gray-900 dark:text-gray-100">{guard.site?.name || 'Unassigned'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Attendance:</span>
                    <span className={`font-medium ${getAttendanceColor(guard.attendance_rate)}`}>
                      {guard.attendance_rate ? `${guard.attendance_rate}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Performance:</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPerformanceColor(guard.performance_score)}`}
                    >
                      {guard.performance_score ? `${guard.performance_score}%` : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Guard
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Employee ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Site
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Attendance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Performance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Shifts
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {guards.data.map((guard) => (
                  <tr key={guard.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white font-semibold text-sm mr-3">
                          {guard.name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <button onClick={() => openDetails(guard.id)} className="text-left">
                            <div className="font-medium text-gray-900 dark:text-gray-100 hover:underline">
                              {guard.name}
                            </div>
                          </button>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{guard.phone || 'No phone'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{guard.employee_id}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {guard.site?.name || <span className="text-gray-400 italic">Unassigned</span>}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          guard.status === 'active'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {guard.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              (guard.attendance_rate || 0) >= 95
                                ? 'bg-green-500'
                                : (guard.attendance_rate || 0) >= 80
                                  ? 'bg-blue-500'
                                  : (guard.attendance_rate || 0) >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                            }`}
                            style={{ width: `${guard.attendance_rate || 0}%` }}
                          />
                        </div>
                        <span className={`text-sm font-medium ${getAttendanceColor(guard.attendance_rate)}`}>
                          {guard.attendance_rate ? `${guard.attendance_rate}%` : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getPerformanceColor(guard.performance_score)}`}
                      >
                        {guard.performance_score ? `${guard.performance_score}%` : 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {guard.shifts_this_month || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Pagination */}
          <Pagination
            currentPage={meta.current_page}
            lastPage={meta.last_page}
            total={meta.total}
            perPage={meta.per_page}
            from={meta.from}
            to={meta.to}
            baseUrl={safeRoute('admin.guards.index')}
            filters={{ search, per_page: perPage, view }}
          />
        {/* Guard Details Modal */}
        <GuardDetailsModal
          open={!!selectedGuardDetails}
          onClose={() => setSelectedGuardDetails(null)}
          guard={selectedGuardDetails}
          scope="admin"
          onComplianceUpdate={handleComplianceUpdate}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
