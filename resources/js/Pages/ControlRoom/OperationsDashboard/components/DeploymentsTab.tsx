/**
 * Operations Dashboard — Deployments tab
 *
 * Shows zone-level deployment coverage cards.
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import { OperationsDashboardProps } from '../types';
import { coverageBarColor } from '../display';

interface DeploymentsTabProps {
  deployments: OperationsDashboardProps['deployments'];
}

export const DeploymentsTab: React.FC<DeploymentsTabProps> = ({ deployments }) => (
  <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {deployments?.map((d) => (
        <Card key={d.zone_name} className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="text-base sm:text-lg">{d.zone_name}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">Sites Covered</span>
                <span className="font-medium dark:text-gray-100">
                  {d.covered_sites}/{d.total_sites}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${coverageBarColor(d.coverage_percentage)}`}
                  style={{ width: `${Math.min(d.coverage_percentage, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-sm pt-2">
                <span className="text-gray-500 dark:text-gray-400">Active Guards</span>
                <span className="font-medium dark:text-gray-100">
                  {d.active_guards}/{d.total_guards}
                </span>
              </div>
              <div className="text-right">
                <span
                  className={`text-lg font-bold ${
                    d.coverage_percentage >= 90
                      ? 'text-green-600 dark:text-green-400'
                      : d.coverage_percentage >= 70
                        ? 'text-yellow-600 dark:text-yellow-400'
                        : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {d.coverage_percentage}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      {(!deployments || deployments.length === 0) && (
        <div className="col-span-full">
          <EmptyState title="No deployment data" description="Zone deployment data will appear here." />
        </div>
      )}
    </div>
  </div>
);