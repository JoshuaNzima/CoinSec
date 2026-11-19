/**
 * Operations Dashboard — Sites tab
 *
 * Lists all sites with their coverage/attendance cards.
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { OperationsDashboardProps } from '../types';
import { SiteCard } from './SiteCard';

interface SitesTabProps {
  sites: OperationsDashboardProps['sites'];
}

export const SitesTab: React.FC<SitesTabProps> = ({ sites }) => (
  <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
    <Card className="dark:bg-gray-900 dark:border-gray-800">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="text-base sm:text-lg">All Sites Status</CardTitle>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0">
        <div className="space-y-3">
          {sites?.map((s) => (
            <SiteCard key={s.id} site={s} />
          ))}
          {(!sites || sites.length === 0) && (
            <EmptyState title="No sites configured" description="Sites will appear here once configured." />
          )}
        </div>
      </CardContent>
    </Card>
  </div>
);