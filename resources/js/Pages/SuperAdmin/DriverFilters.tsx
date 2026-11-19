import React from 'react';
import IconMapper from '@/Components/IconMapper';

interface DriverFiltersProps {
  search: string;
  status: string;
  zoneId: string;
  gradeId: string;
  sort: string;
  dir: 'asc' | 'desc';
  perPage: string;
  currentPage: number | string | null | undefined;
  lastPage: number | string | null | undefined;
  zones: Array<{ id: number; name: string }>;
  grades: Array<{ id: number; code: string; name: string }>;
  setSearch: React.Dispatch<React.SetStateAction<string>>;
  setStatus: React.Dispatch<React.SetStateAction<string>>;
  setZoneId: React.Dispatch<React.SetStateAction<string>>;
  setGradeId: React.Dispatch<React.SetStateAction<string>>;
  setSort: React.Dispatch<React.SetStateAction<string>>;
  setDir: React.Dispatch<React.SetStateAction<'asc' | 'desc'>>;
  setPerPage: React.Dispatch<React.SetStateAction<string>>;
  applyFilters: () => void;
  resetFilters: () => void;
}

export default function DriverFilters({
  search,
  status,
  zoneId,
  gradeId,
  sort,
  dir,
  perPage,
  currentPage,
  lastPage,
  zones,
  grades,
  setSearch,
  setStatus,
  setZoneId,
  setGradeId,
  setSort,
  setDir,
  setPerPage,
  applyFilters,
  resetFilters,
}: DriverFiltersProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Search</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-400">
              <IconMapper name="Search" size={20} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && applyFilters()}
              placeholder="Name or Employee ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-red-600"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
            <option value="dismissed">Dismissed</option>
            <option value="absconded">Absconded</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Zone</label>
          <select
            value={zoneId}
            onChange={(event) => setZoneId(event.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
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
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Grade</label>
          <select
            value={gradeId}
            onChange={(event) => setGradeId(event.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          >
            <option value="">All</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.code ?? grade.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sort By</label>
          <div className="flex items-center gap-2">
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            >
              <option value="name">Name</option>
              <option value="employee_id">Employee ID</option>
              <option value="status">Status</option>
              <option value="supervisor_id">Supervisor</option>
            </select>
            <button
              onClick={() => setDir((direction) => (direction === 'asc' ? 'desc' : 'asc'))}
              className="px-3 py-2 rounded border dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
            >
              {dir === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Per Page</label>
          <select
            value={perPage}
            onChange={(event) => setPerPage(event.target.value)}
            className="w-32 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          >
            {['10', '20', '50', '100'].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-4 flex flex-col md:flex-row gap-2 md:items-center md:justify-between">
        <div className="text-sm text-gray-600 dark:text-gray-300">
          Page {currentPage ?? ''} of {lastPage ?? ''}
        </div>
        <div className="flex gap-2">
          <button onClick={applyFilters} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded">
            Apply
          </button>
          <button
            onClick={resetFilters}
            className="px-4 py-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
