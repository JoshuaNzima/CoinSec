import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { zoneRoutes } from './zoneRoutes';
import type { ZoneCoverageStat, ZoneRef } from '../types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface ZoneReportsProps {
  zone: ZoneRef;
  stats?: ZoneCoverageStat[];
}

/**
 * Zone Reports - the per-zone coverage and attendance history.
 *
 * `Zone::getZoneCoverageStats()` returns one row per day (seven by default),
 * each already carrying its coverage, attendance, active-guard and
 * present-guard figures; this page renders those rows directly rather than
 * recomputing anything the model has already resolved.
 */
export default function ZoneReports({ zone, stats = [] }: ZoneReportsProps) {
  return (
    <AuthenticatedLayout header={`Zone Reports • ${zone.name}`}>
      <Head title={`Zone Reports • ${zone.name}`} />
      <PageContainer>
        <PageHeader title={`Zone Reports • ${zone.name}`} />
      <div className="space-y-4">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Coverage & Attendance (7 days)</h3>
              <Link
                href={zoneRoutes.index()}
                className="text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
              >
                Back to Zones
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {stats.length === 0 ? (
              <div className="text-sm text-gray-500 dark:text-gray-400">No coverage history for this zone yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {stats.map((stat) => (
                  <div key={stat.date} className="p-3 rounded border dark:border-gray-600">
                    <div className="text-sm text-gray-500 dark:text-gray-400">{stat.date}</div>
                    <div className="text-sm text-gray-900 dark:text-gray-100">
                      Coverage: <span className="font-semibold">{stat.coverage_rate}%</span>
                    </div>
                    <div className="text-sm text-gray-900 dark:text-gray-100">
                      Attendance: <span className="font-semibold">{stat.attendance_rate}%</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Active {stat.active_guards} / Required {stat.required_guards} • Present {stat.present_guards}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
