import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';

interface GuardsPageSummaryProps {
  stats: {
    total: number;
    active: number;
    assigned: number;
    incomplete: number;
    inactive: number;
  };
  onExport: () => void;
  onImport: () => void;
  onAdd: () => void;
}

export default function GuardsPageSummary({ stats, onExport, onImport, onAdd }: GuardsPageSummaryProps) {
  return (
    <>
      <SuperAdminPageHeader
        title="Guard Directory"
        description="Manage guard profiles, assignments and workforce status."
        iconName="Shield"
        eyebrow="WORKFORCE"
        actions={
          <>
            <Button variant="outline" onClick={onExport}>
              <IconMapper name="Download" size={18} className="mr-2" />
              Export
            </Button>
            <Button variant="outline" onClick={onImport}>
              <IconMapper name="Upload" size={18} className="mr-2" />
              Bulk Import
            </Button>
            <Button onClick={onAdd}>
              <IconMapper name="Plus" size={18} className="mr-2" />
              Add Guard
            </Button>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard
            icon={<IconMapper name="Users" size={24} />}
            title="Total Guards"
            value={stats.total}
            subtitle="All personnel"
            color="red"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={24} />}
            title="Active Guards"
            value={stats.active}
            subtitle="Currently active"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="MapPin" size={24} />}
            title="Assigned"
            value={stats.assigned}
            subtitle="To sites"
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="AlertCircle" size={24} />}
            title="Incomplete"
            value={stats.incomplete}
            subtitle="Profiles need attention"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="UserX" size={24} />}
            title="Inactive"
            value={stats.inactive}
            subtitle="Suspended/Dismissed/etc"
            color="red"
          />
        </div>
      </div>
    </>
  );
}
