import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';

interface DirectoryControlsProps {
  view: string;
  search: string;
  status: string;
  profileStatus: string;
  zoneId: string;
  supervisorId: string;
  sort: string;
  dir: 'asc' | 'desc';
  zones: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string }>;
  inactiveCount: number;
  currentPage: number | string;
  lastPage: number | string;
  onViewChange: (view: 'active' | 'inactive') => void;
  setSearch: React.Dispatch<React.SetStateAction<string>>;
  applyFilters: () => void;
  setStatus: React.Dispatch<React.SetStateAction<string>>;
  setProfileStatus: React.Dispatch<React.SetStateAction<string>>;
  setZoneId: React.Dispatch<React.SetStateAction<string>>;
  setSupervisorId: React.Dispatch<React.SetStateAction<string>>;
  setSort: React.Dispatch<React.SetStateAction<string>>;
  setDir: React.Dispatch<React.SetStateAction<'asc' | 'desc'>>;
}

export default function DirectoryControls({
  view,
  search,
  status,
  profileStatus,
  zoneId,
  supervisorId,
  sort,
  dir,
  zones,
  supervisors,
  inactiveCount,
  currentPage,
  lastPage,
  onViewChange,
  setSearch,
  applyFilters,
  setStatus,
  setProfileStatus,
  setZoneId,
  setSupervisorId,
  setSort,
  setDir,
}: DirectoryControlsProps) {
  return (
    <>
      <div className="flex items-center gap-2 bg-white dark:bg-gray-900 p-2 rounded-lg border border-gray-200 dark:border-gray-800 w-fit">
        <button
          onClick={() => onViewChange('active')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            view === 'active'
              ? 'bg-red-600 text-white'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <IconMapper name="Users" size={16} className="inline mr-2" />
          Active Guards
        </button>
        <button
          onClick={() => onViewChange('inactive')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            view === 'inactive'
              ? 'bg-red-600 text-white'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <IconMapper name="UserX" size={16} className="inline mr-2" />
          Inactive Guards
        </button>
      </div>

      <Card className="p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Search</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-400">
                <IconMapper name="Search" size={18} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                placeholder="Name or Employee ID..."
                className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
              />
            </div>
          </div>
          {view === 'active' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
              >
                <option value="">All Active</option>
                <option value="active">Active</option>
                <option value="on_leave">On Leave</option>
                <option value="training">Training</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Profile</label>
            <select
              value={profileStatus}
              onChange={(e) => setProfileStatus(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
            >
              <option value="">All</option>
              <option value="complete">Complete</option>
              <option value="incomplete">Incomplete</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Zone</label>
            <select
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
            >
              <option value="">All</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Supervisor/Sergeant
            </label>
            <select
              value={supervisorId}
              onChange={(e) => setSupervisorId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
            >
              <option value="">All</option>
              <option value="unassigned">Unassigned</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sort By</label>
            <div className="flex items-center gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
              >
                <option value="name">Name</option>
                <option value="employee_id">Employee ID</option>
                <option value="status">Status</option>
                <option value="supervisor_id">Supervisor</option>
              </select>
              <button
                onClick={() => setDir((current) => (current === 'asc' ? 'desc' : 'asc'))}
                className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 text-sm"
              >
                {dir === 'asc' ? 'Asc' : 'Desc'}
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {view === 'inactive'
              ? `Showing ${inactiveCount} inactive guards`
              : `Page ${currentPage ?? '-'} of ${lastPage ?? '-'}`}
          </div>
          <Button type="button" onClick={applyFilters}>
            <IconMapper name="Search" size={16} className="mr-2" />
            Apply filters
          </Button>
        </div>
      </Card>
    </>
  );
}
