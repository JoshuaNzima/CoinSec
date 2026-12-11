import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { GUARD_PROFILE_STATUSES, GUARD_TYPE_OPTIONS } from '@/Components/Guards/guardFilterOptions';

interface FilterBarFilters {
  search?: boolean;
  status?: boolean;
  profileStatus?: boolean;
  statusSort?: boolean;
  supervisorSort?: boolean;
  guardType?: boolean;
  zone?: boolean;
  client?: boolean;
  supervisor?: boolean;
  grade?: boolean;
  sort?: boolean;
  riskLevel?: boolean;
  onDuty?: boolean;
}

type SortField = 'name' | 'employee_id' | 'status' | 'supervisor_id';
type SortDirection = 'asc' | 'desc';

interface GuardFilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filterStatus: string;
  onFilterStatusChange: (value: string) => void;
  filterProfileStatus?: string;
  onFilterProfileStatusChange?: (value: string) => void;
  filterGuardType: string;
  onFilterGuardTypeChange: (value: string) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField, direction: SortDirection) => void;
  enabled?: FilterBarFilters;
  bulkMode?: boolean;
  onToggleBulkMode?: () => void;
  totalCount?: number;
  filteredCount?: number;

  // Extra filter options (zone / client / supervisor / grade)
  zones?: Array<{ id: number; name: string }>;
  clients?: Array<{ id: number; name: string }>;
  supervisors?: Array<{ id: number; name: string }>;
  grades?: Array<{ id: number; code: string; name: string }>;
  zoneId?: string;
  onZoneChange?: (value: string) => void;
  clientId?: string;
  onClientChange?: (value: string) => void;
  supervisorId?: string;
  onSupervisorChange?: (value: string) => void;
  allowUnassignedSupervisor?: boolean;
  gradeId?: string;
  onGradeChange?: (value: string) => void;
  onDuty?: boolean;
  onOnDutyChange?: (value: boolean) => void;
}

const DEFAULT_ENABLED: FilterBarFilters = {
  search: true,
  status: true,
  guardType: true,
  sort: true,
};

const selectClass =
  'w-full sm:w-auto px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg ' +
  'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ' +
  'focus:ring-2 focus:ring-coin-500 text-sm';

export default function GuardFilterBar({
  searchTerm,
  onSearchChange,
  filterStatus,
  onFilterStatusChange,
  filterProfileStatus = '',
  onFilterProfileStatusChange,
  filterGuardType,
  onFilterGuardTypeChange,
  sortField,
  sortDirection,
  onSortChange,
  enabled = DEFAULT_ENABLED,
  bulkMode = false,
  onToggleBulkMode,
  totalCount = 0,
  filteredCount = 0,
  zones = [],
  clients = [],
  supervisors = [],
  grades = [],
  zoneId = '',
  onZoneChange,
  clientId = '',
  onClientChange,
  supervisorId = '',
  onSupervisorChange,
  allowUnassignedSupervisor = false,
  gradeId = '',
  onGradeChange,
  onDuty = false,
  onOnDutyChange,
}: GuardFilterBarProps) {
  const handleSort = (field: SortField) => {
    const newDirection: SortDirection = sortField === field ? (sortDirection === 'asc' ? 'desc' : 'asc') : 'asc';
    onSortChange(field, newDirection);
  };

  const sortButton = (field: SortField, label: string) => {
    const isActive = sortField === field;
    return (
      <button
        onClick={() => handleSort(field)}
        className={`px-4 py-2 rounded-lg font-medium transition text-sm whitespace-nowrap ${
          isActive
            ? 'bg-coin-100 text-coin-700 dark:bg-coin-900/30 dark:text-coin-200'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-100'
        }`}
      >
        {label}{' '}
        {isActive &&
          (sortDirection === 'asc' ? (
            <IconMapper name="ArrowUp" size={14} className="inline" />
          ) : (
            <IconMapper name="ArrowDown" size={14} className="inline" />
          ))}
      </button>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm p-4">
      <div className="flex flex-col gap-3">
        {/* Search */}
        {enabled.search && (
          <div className="relative w-full">
            <IconMapper name="Search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search guards by name or ID..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-coin-500"
            />
          </div>
        )}

        {/* Filter row — wraps on desktop, stacks on mobile */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          {/* Profile status filter. These are the guard record's own `status`
              values - the only ones the controllers match in SQL. Attendance
              state is the on-duty toggle below, not a status: offering it here
              sent `status=on_duty`, which no guard carries. */}
          {enabled.status && (
            <Select value={filterStatus} onValueChange={onFilterStatusChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by guard status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Statuses</SelectItem>
                {GUARD_PROFILE_STATUSES.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {enabled.profileStatus && onFilterProfileStatusChange && (
            <Select value={filterProfileStatus} onValueChange={onFilterProfileStatusChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by profile completeness">
                <SelectValue placeholder="All Profiles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Profiles</SelectItem>
                <SelectItem value="complete">Complete Profile</SelectItem>
                <SelectItem value="incomplete">Incomplete Profile</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* Guard Type Filter */}
          {enabled.guardType && (
            <Select value={filterGuardType} onValueChange={onFilterGuardTypeChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by guard type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Types</SelectItem>
                {GUARD_TYPE_OPTIONS.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Zone Filter */}
          {enabled.zone && zones.length > 0 && onZoneChange && (
            <Select value={zoneId} onValueChange={onZoneChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by zone">
                <SelectValue placeholder="All Zones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Zones</SelectItem>
                {zones.map((z) => (
                  <SelectItem key={z.id} value={String(z.id)}>
                    {z.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Client Filter */}
          {enabled.client && clients.length > 0 && onClientChange && (
            <Select value={clientId} onValueChange={onClientChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by client">
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Supervisor Filter */}
          {enabled.supervisor && supervisors.length > 0 && onSupervisorChange && (
            <Select value={supervisorId} onValueChange={onSupervisorChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by supervisor">
                <SelectValue placeholder="All Supervisors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Supervisors</SelectItem>
                {allowUnassignedSupervisor ? <SelectItem value="unassigned">Unassigned</SelectItem> : null}
                {supervisors.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Grade Filter */}
          {enabled.grade && grades.length > 0 && onGradeChange && (
            <Select value={gradeId} onValueChange={onGradeChange}>
              <SelectTrigger className={selectClass} aria-label="Filter by grade">
                <SelectValue placeholder="All Grades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Grades</SelectItem>
                {grades.map((g) => (
                  <SelectItem key={g.id} value={String(g.id)}>
                    {g.code || g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* On-Duty Toggle */}
          {enabled.onDuty && onOnDutyChange && (
            <button
              type="button"
              onClick={() => onOnDutyChange(!onDuty)}
              className={`px-4 py-2 rounded-lg font-medium transition text-sm whitespace-nowrap flex items-center gap-1 ${
                onDuty ? 'bg-coin-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-100'
              }`}
            >
              <IconMapper name={onDuty ? 'CheckCircle' : 'Clock'} size={14} />
              On Duty
            </button>
          )}

          {/* Sort */}
          {enabled.sort && (
            <>
              {sortButton('name', 'Name')}
              {sortButton('employee_id', 'ID')}
              {enabled.statusSort ? sortButton('status', 'Status') : null}
              {enabled.supervisorSort ? sortButton('supervisor_id', 'Supervisor') : null}
            </>
          )}

          {/* Bulk toggle */}
          {onToggleBulkMode && (
            <button
              onClick={onToggleBulkMode}
              className={`px-4 py-2 rounded-lg font-medium transition text-sm flex items-center gap-1 whitespace-nowrap ${
                bulkMode ? 'bg-coin-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-100'
              }`}
            >
              <IconMapper name={bulkMode ? 'CheckSquare' : 'Square'} size={14} />
              Bulk
            </button>
          )}
        </div>
      </div>

      {/* Count display */}
      {(totalCount > 0 || filteredCount > 0) && (
        <div className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          {filteredCount !== totalCount ? (
            <span>
              {filteredCount} of {totalCount} guards
            </span>
          ) : (
            <span>{totalCount} guards</span>
          )}
        </div>
      )}
    </div>
  );
}
