import React from 'react';
import { Card } from '@/Components/ui/card';
import AdminDownsList from './AdminDownsList';
import DownsPagination from './DownsPagination';
import type { Down, Paginator } from '../types';
import type { DownActions } from '../downActions';

export default function HRDownsSection({
  downs,
  paginator,
  actions,
}: {
  downs: Down[];
  paginator: Paginator<Down> | null;
  actions: DownActions;
}) {
  return (
    <Card className="p-6">
      <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Downs List</h2>
      <AdminDownsList
        downs={downs}
        onEscalate={actions.escalate}
        onResolve={actions.resolve}
        onAbscond={actions.abscond}
      />
      {paginator && <DownsPagination paginator={paginator} />}
    </Card>
  );
}
