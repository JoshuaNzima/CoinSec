import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';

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
      <div className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-700 to-rose-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                <IconMapper name="Shield" size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold">Guards Management</h1>
                <p className="text-red-100 text-sm mt-1">Manage field guards and assignments</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={onExport}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
              >
                <IconMapper name="Download" size={18} className="mr-2" />
                Export
              </Button>
              <Button
                variant="outline"
                onClick={onImport}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
              >
                <IconMapper name="Upload" size={18} className="mr-2" />
                Bulk Import
              </Button>
              <Button onClick={onAdd} className="bg-white text-red-700 hover:bg-red-50">
                <IconMapper name="Plus" size={18} className="mr-2" />
                Add Guard
              </Button>
            </div>
          </div>
        </div>
      </div>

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
