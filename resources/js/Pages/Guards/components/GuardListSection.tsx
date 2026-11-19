import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import GuardListItem from '@/Components/Guards/GuardListItem';
import GuardRowActions from '@/Pages/Guards/components/GuardRowActions';
import type { GuardModeFeatures } from '@/Pages/Guards/guardModes';
import type { GuardsPaginator } from '@/Pages/Guards/guardPaginator';
import type { GuardRow } from '@/types/guards';

interface GuardListSectionProps {
  paginator: GuardsPaginator;
  rows: GuardRow[];
  features: GuardModeFeatures;
  showAssignment: boolean;
  showZone: boolean;
  showSupervisor: boolean;
  canAct: boolean;
  busy: boolean;
  bulkMode: boolean;
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
  onToggleSelectAll: () => void;
  pageFilters: Record<string, string | number>;
  indexUrl: string;
  detailRouteFor: (guard: GuardRow) => string | undefined;
  onCheckIn: (guard: GuardRow) => void;
  onCheckOut: (guard: GuardRow) => void;
  onQuickPresent: (guard: GuardRow) => void;
  onQuickAbsent: (guard: GuardRow) => void;
  /**
   * The record-management buttons for a row, when the mode exposes them.
   *
   * It is a render prop rather than a node because the actions differ per row:
   * the lifecycle menu is built from each guard's own status. The page supplies
   * it, so the list never has to know which mode it is drawing.
   */
  renderManageActions?: (guard: GuardRow) => React.ReactNode;
  hasFilters: boolean;
  onResetFilters: () => void;
}

/**
 * The guard list: its card, its rows, its empty state and its paginator.
 *
 * It owns nothing but presentation - selection and the dialogs stay with the
 * page, because the dialogs outlive the list.
 */
export default function GuardListSection({
  paginator,
  rows,
  features,
  showAssignment,
  showZone,
  showSupervisor,
  canAct,
  busy,
  bulkMode,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  pageFilters,
  indexUrl,
  detailRouteFor,
  onCheckIn,
  onCheckOut,
  onQuickPresent,
  onQuickAbsent,
  renderManageActions,
  hasFilters,
  onResetFilters,
}: GuardListSectionProps) {
  const allSelected = rows.length > 0 && selectedIds.size === rows.length;
  const showsAttendanceActions = features.quickPresent || features.quickAbsent || features.checkIn || features.checkOut;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Users" size={20} className="text-coin-500" />
          Guards ({rows.length} of {paginator.total})
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {rows.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No guards match these filters' : 'No guards in your scope yet'}
            description={
              hasFilters
                ? 'Try a different search term, or clear the filters to see the whole list.'
                : 'Guards appear here once they are assigned to you.'
            }
            icon={<IconMapper name="Users" size={28} />}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={onResetFilters}>
                  <IconMapper name="RefreshCw" size={16} className="mr-2" />
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {bulkMode ? (
              <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-900/60">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  aria-label={allSelected ? 'Deselect all guards' : 'Select all guards'}
                  className="h-4 w-4 rounded border-gray-300 text-coin-700 focus:ring-coin-500 dark:border-gray-700"
                />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  {allSelected ? 'Deselect all' : `Select all (${rows.length})`}
                </span>
              </div>
            ) : null}

            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {rows.map((guard) => (
                <li key={guard.id}>
                  <GuardListItem
                    guard={{
                      id: guard.id,
                      employee_id: guard.employee_id,
                      name: guard.name,
                      phone: guard.phone ?? undefined,
                      status: guard.status,
                      guard_type: guard.guard_type,
                      is_on_duty: guard.is_on_duty,
                      duty_status: guard.duty_status,
                      coverage: guard.coverage,
                      attendance: guard.attendance,
                      current_assignment: guard.current_assignment,
                      zone: guard.zone?.name ?? null,
                      supervisor_name: guard.supervisor?.name ?? null,
                    }}
                    showAttendance={features.quickPresent || features.checkIn || features.checkOut}
                    showAssignment={showAssignment}
                    showZone={showZone}
                    showSupervisor={showSupervisor}
                    selected={selectedIds.has(guard.id)}
                    bulkMode={bulkMode}
                    onToggleSelect={onToggleSelect}
                    detailRoute={detailRouteFor(guard)}
                    actions={
                      showsAttendanceActions || renderManageActions ? (
                        <>
                          {showsAttendanceActions ? (
                            <GuardRowActions
                              guard={guard}
                              features={features}
                              canAct={canAct}
                              busy={busy}
                              onCheckIn={onCheckIn}
                              onCheckOut={onCheckOut}
                              onQuickPresent={onQuickPresent}
                              onQuickAbsent={onQuickAbsent}
                            />
                          ) : null}
                          {renderManageActions?.(guard)}
                        </>
                      ) : null
                    }
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>

      <Pagination
        currentPage={paginator.current_page}
        lastPage={paginator.last_page}
        total={paginator.total}
        perPage={paginator.per_page}
        from={paginator.from ?? undefined}
        to={paginator.to ?? undefined}
        baseUrl={indexUrl}
        filters={pageFilters}
      />
    </Card>
  );
}
