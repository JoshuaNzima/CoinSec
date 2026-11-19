/**
 * Operations Dashboard — Site card
 *
 * Reusable card showing a site's coverage, attendance, guard count and
 * last incident. Used in both the Overview and Sites tabs.
 */
import React from 'react';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { formatDistanceToNow } from 'date-fns';
import { Site } from '../types';
import { siteCoverage, siteAttendanceRate, siteStatusColor, coverageBarColor } from '../display';

interface SiteCardProps {
  site: Site;
}

export const SiteCard: React.FC<SiteCardProps> = ({ site }) => {
  const coverage = siteCoverage(site);
  const attendanceRate = siteAttendanceRate(site);
  const statusColor = siteStatusColor(site.status);

  return (
    <div className="p-3 sm:p-4 rounded-lg border hover:border-blue-200 hover:bg-blue-50/50 transition-all group dark:border-gray-800 dark:hover:border-blue-700/40 dark:hover:bg-blue-900/10">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 sm:gap-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-medium text-sm sm:text-base group-hover:text-blue-900 dark:text-gray-100 dark:group-hover:text-blue-200 truncate">
              {site.name}
            </h4>
            <Badge variant="outline" className={`text-[10px] ${statusColor}`}>
              {site.status}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 truncate">
            {site.client_name} • {site.zone_name}
          </p>
          <div className="mt-2 sm:mt-3 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 w-16 sm:w-20">Coverage</span>
              <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 sm:h-2">
                <div
                  className={`h-1.5 sm:h-2 rounded-full ${coverageBarColor(coverage)}`}
                  style={{ width: `${Math.min(coverage, 100)}%` }}
                />
              </div>
              <span className="text-[10px] sm:text-xs font-medium w-8 sm:w-10 text-right">{coverage}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 w-16 sm:w-20">Attendance</span>
              <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 sm:h-2">
                <div
                  className={`h-1.5 sm:h-2 rounded-full ${coverageBarColor(attendanceRate)}`}
                  style={{ width: `${Math.min(attendanceRate, 100)}%` }}
                />
              </div>
              <span className="text-[10px] sm:text-xs font-medium w-8 sm:w-10 text-right">{attendanceRate}%</span>
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right flex sm:block items-center gap-3 sm:gap-0">
          <p className="font-medium text-sm sm:text-base text-blue-600 dark:text-blue-200">
            {site.guard_count}/{site.required_guards} Guards
          </p>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{site.attendance_today} Present</p>
          {site.last_incident && (
            <p className="text-[10px] sm:text-xs text-red-500 dark:text-red-400 mt-0 sm:mt-1">
              Incident: {formatDistanceToNow(new Date(site.last_incident), { addSuffix: true })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};