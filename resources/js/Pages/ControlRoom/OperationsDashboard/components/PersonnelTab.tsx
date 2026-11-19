/**
 * Operations Dashboard — Personnel tab
 *
 * Shows guards, supervisors and zone commanders summary cards.
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { OperationsDashboardProps } from '../types';

interface PersonnelTabProps {
  personnel: OperationsDashboardProps['personnel'];
}

export const PersonnelTab: React.FC<PersonnelTabProps> = ({ personnel }) => (
  <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      <Card className="dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <IconMapper name="Shield" className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
            Guards
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total</span>
              <span className="font-medium dark:text-gray-100">{personnel?.guards?.total ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Active</span>
              <span className="font-medium text-green-600 dark:text-green-400">
                {personnel?.guards?.active ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">On Duty</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">
                {personnel?.guards?.on_duty ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Unassigned</span>
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {personnel?.guards?.unassigned ?? 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <IconMapper name="Users" className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
            Supervisors
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total</span>
              <span className="font-medium dark:text-gray-100">{personnel?.supervisors?.total ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Active Today</span>
              <span className="font-medium text-green-600 dark:text-green-400">
                {personnel?.supervisors?.active_today ?? 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <IconMapper name="Map" className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
            Zone Commanders
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total Commanders</span>
              <span className="font-medium dark:text-gray-100">{personnel?.zone_commanders?.total ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Zones Covered</span>
              <span className="font-medium text-green-600 dark:text-green-400">
                {personnel?.zone_commanders?.zones_with_commander ?? 0}/
                {personnel?.zone_commanders?.zones_total ?? 0}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-emerald-500"
                style={{
                  width: `${
                    (personnel?.zone_commanders?.zones_total ?? 0) > 0
                      ? ((personnel?.zone_commanders?.zones_with_commander ?? 0) /
                          personnel.zone_commanders.zones_total) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
);