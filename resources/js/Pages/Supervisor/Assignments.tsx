import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import Select from '@/Components/Select';
import InputError from '@/Components/InputError';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { assignmentTypeVariant, guardStatusVariant, humaniseWorkflowValue } from '@/lib/statusBadges';
import { safeRoute } from '@/utils/route';
import type { AssignmentGuard, AssignmentsPageProps } from '@/types/supervisor';

type AssignmentType = 'permanent' | 'temporary';

interface AssignmentForm {
  client_site_id: string;
  start_date: string;
  end_date: string;
  assignment_type: AssignmentType;
  notes: string;
}

/** Today as `YYYY-MM-DD`, the default start date for a new assignment. */
function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function blankForm(): AssignmentForm {
  return {
    client_site_id: '',
    start_date: todayIso(),
    end_date: '',
    assignment_type: 'permanent',
    notes: '',
  };
}

/**
 * Guard assignments (Supervisor Improvement Plan, Phase 5.3).
 *
 * The bespoke `from-red-800 via-red-700 to-rose-800` hero and its inline
 * `data:image/svg+xml` background pattern are gone: `PageHeader` is the header,
 * the shell owns the page background and gutters, and the local stat tiles are
 * the shared `StatCard`. The assign/reassign/unassign modals now render through
 * `Components/ui/dialog`.
 */
export default function Assignments({ guards = [], sites = [] }: AssignmentsPageProps) {
  const [selectedGuard, setSelectedGuard] = useState<AssignmentGuard | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isUnassignModalOpen, setIsUnassignModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState<AssignmentForm>(blankForm);

  const assignedGuards = guards.filter((guard) => guard.current_assignment);
  const unassignedGuards = guards.filter((guard) => !guard.current_assignment);

  const openAssignModal = (guard: AssignmentGuard) => {
    setSelectedGuard(guard);
    setFormData(blankForm());
    setIsAssignModalOpen(true);
  };

  const openReassignModal = (guard: AssignmentGuard) => {
    setSelectedGuard(guard);
    setFormData({ ...blankForm(), assignment_type: guard.current_assignment?.assignment_type ?? 'permanent' });
    setIsAssignModalOpen(true);
  };

  const closeAssignModal = () => {
    if (processing) return;

    setIsAssignModalOpen(false);
    setSelectedGuard(null);
  };

  const handleAssign = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedGuard) return;

    setProcessing(true);
    router.post(
      safeRoute('supervisor.assignments.assign'),
      {
        guard_id: selectedGuard.id,
        ...formData,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setIsAssignModalOpen(false);
          setSelectedGuard(null);
        },
        onFinish: () => setProcessing(false),
      },
    );
  };

  const handleUnassign = () => {
    if (!selectedGuard?.current_assignment) return;

    setProcessing(true);
    router.delete(safeRoute('supervisor.assignments.unassign', { assignment: selectedGuard.current_assignment.id }), {
      preserveScroll: true,
      onSuccess: () => {
        setIsUnassignModalOpen(false);
        setSelectedGuard(null);
      },
      onFinish: () => setProcessing(false),
    });
  };

  return (
    <AuthenticatedLayout header="Guard Assignments">
      <Head title="Assignments" />

      <PageContainer>
        <PageHeader
          title="Guard Assignments"
          description="Manage your team's site deployments. Only guards assigned to you are listed."
        />

        <StatGrid>
          <StatCard
            icon={<IconMapper name="Users" size={24} />}
            title="Total Guards"
            value={guards.length}
            subtitle="Under your supervision"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="UserCheck" size={24} />}
            title="Assigned"
            value={assignedGuards.length}
            subtitle="Active deployments"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="UserX" size={24} />}
            title="Unassigned"
            value={unassignedGuards.length}
            subtitle="Need assignment"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Building" size={24} />}
            title="Active Sites"
            value={sites.length}
            subtitle="Available for assignment"
            color="purple"
          />
        </StatGrid>

        {unassignedGuards.length > 0 ? (
          <Card>
            <CardHeader className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
              <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-100">
                <IconMapper name="AlertCircle" size={20} className="text-amber-600 dark:text-amber-400" />
                Unassigned Guards ({unassignedGuards.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {unassignedGuards.map((guard) => (
                  <button
                    type="button"
                    key={guard.id}
                    onClick={() => openAssignModal(guard)}
                    className="rounded-xl border-2 border-amber-200 bg-white p-4 text-left transition-all hover:border-amber-400 dark:border-amber-800/50 dark:bg-gray-950 dark:hover:border-amber-700"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-white">
                          {guard.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate font-semibold text-gray-900 dark:text-gray-100">{guard.name}</h4>
                          <p className="truncate text-sm text-gray-500 dark:text-gray-400">{guard.employee_id}</p>
                        </div>
                      </div>
                      <Badge variant={guardStatusVariant(guard.status)}>{humaniseWorkflowValue(guard.status)}</Badge>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-amber-600 dark:text-amber-400">Click to assign</span>
                      <span className="inline-flex items-center text-sm font-medium text-coin-700 dark:text-coin-300">
                        <IconMapper name="Plus" size={16} className="mr-1" />
                        Assign
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/20">
            <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-100">
              <IconMapper name="CheckCircle" size={20} className="text-emerald-600 dark:text-emerald-400" />
              Assigned Guards ({assignedGuards.length})
            </CardTitle>
          </CardHeader>

          {assignedGuards.length === 0 ? (
            <CardContent>
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                  <IconMapper name="MapPin" size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No assigned guards</h3>
                <p className="mt-1 text-gray-500 dark:text-gray-400">
                  Assign guards from the unassigned section above.
                </p>
              </div>
            </CardContent>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
                {assignedGuards.map((guard) => (
                  <div key={guard.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 font-bold text-white">
                          {guard.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-gray-900 dark:text-gray-100">{guard.name}</div>
                          <div className="truncate text-xs text-gray-500 dark:text-gray-400">{guard.employee_id}</div>
                        </div>
                      </div>
                      <Badge variant={assignmentTypeVariant(guard.current_assignment?.assignment_type)}>
                        {humaniseWorkflowValue(guard.current_assignment?.assignment_type)}
                      </Badge>
                    </div>

                    <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {guard.current_assignment?.client_name}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">
                        {guard.current_assignment?.site_name}
                      </div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Since: {guard.current_assignment?.start_date}
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openReassignModal(guard)}>
                        <IconMapper name="RefreshCw" size={16} className="mr-1" />
                        Reassign
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setSelectedGuard(guard);
                          setIsUnassignModalOpen(true);
                        }}
                      >
                        <IconMapper name="X" size={16} className="mr-1" />
                        Unassign
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guard</TableHead>
                      <TableHead>Employee ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Current Assignment</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignedGuards.map((guard) => (
                      <TableRow key={guard.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">
                              {guard.name.charAt(0)}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-gray-100">{guard.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-700 dark:text-gray-300">{guard.employee_id}</TableCell>
                        <TableCell>
                          <Badge variant={guardStatusVariant(guard.status)}>
                            {humaniseWorkflowValue(guard.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {guard.current_assignment?.client_name}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {guard.current_assignment?.site_name}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={assignmentTypeVariant(guard.current_assignment?.assignment_type)}>
                            {humaniseWorkflowValue(guard.current_assignment?.assignment_type)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => openReassignModal(guard)}>
                              <IconMapper name="RefreshCw" size={16} className="mr-1" />
                              Reassign
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                setSelectedGuard(guard);
                                setIsUnassignModalOpen(true);
                              }}
                            >
                              <IconMapper name="X" size={16} className="mr-1" />
                              Unassign
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      </PageContainer>

      <Dialog
        open={isAssignModalOpen}
        onOpenChange={(next) => (next ? setIsAssignModalOpen(true) : closeAssignModal())}
      >
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>
              {selectedGuard?.current_assignment ? 'Reassign' : 'Assign'} {selectedGuard?.name}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAssign}>
            <DialogBody className="space-y-4">
              <Select
                label="Client Site *"
                name="client_site_id"
                value={formData.client_site_id}
                onChange={(event) => setFormData({ ...formData, client_site_id: event.target.value })}
                required
              >
                <option value="">Select a site...</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.full_name}
                  </option>
                ))}
              </Select>
              {sites.length === 0 ? <InputError message="No sites are in your scope yet." /> : null}

              <div>
                <Label>Assignment Type *</Label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={formData.assignment_type === 'permanent' ? 'default' : 'outline'}
                    className="w-full"
                    onClick={() => setFormData({ ...formData, assignment_type: 'permanent' })}
                  >
                    <IconMapper name="CheckCircle" size={16} className="mr-2" />
                    Permanent
                  </Button>
                  <Button
                    type="button"
                    variant={formData.assignment_type === 'temporary' ? 'default' : 'outline'}
                    className="w-full"
                    onClick={() => setFormData({ ...formData, assignment_type: 'temporary' })}
                  >
                    <IconMapper name="Clock" size={16} className="mr-2" />
                    Temporary
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="assignment-start-date">Start Date *</Label>
                  <Input
                    id="assignment-start-date"
                    type="date"
                    className="mt-1"
                    value={formData.start_date}
                    onChange={(event) => setFormData({ ...formData, start_date: event.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="assignment-end-date">
                    End Date {formData.assignment_type === 'temporary' ? <span className="text-red-500">*</span> : null}
                  </Label>
                  <Input
                    id="assignment-end-date"
                    type="date"
                    className="mt-1"
                    value={formData.end_date}
                    min={formData.start_date}
                    onChange={(event) => setFormData({ ...formData, end_date: event.target.value })}
                    required={formData.assignment_type === 'temporary'}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="assignment-notes">Notes (optional)</Label>
                <Textarea
                  id="assignment-notes"
                  className="mt-1 resize-none"
                  rows={3}
                  value={formData.notes}
                  onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                  placeholder="Add any relevant notes..."
                />
              </div>
            </DialogBody>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeAssignModal} disabled={processing}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                {processing ? (
                  <>
                    <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <IconMapper name="Check" size={16} className="mr-2" />
                    {selectedGuard?.current_assignment ? 'Reassign Guard' : 'Assign Guard'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isUnassignModalOpen}
        onOpenChange={(next) => {
          if (!next && !processing) {
            setIsUnassignModalOpen(false);
            setSelectedGuard(null);
          }
        }}
      >
        <DialogContent size="md">
          <DialogBody className="pt-2 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <IconMapper name="AlertTriangle" size={24} className="text-red-600 dark:text-red-400" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">Unassign Guard?</h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              Are you sure you want to unassign <strong>{selectedGuard?.name}</strong> from{' '}
              <strong>
                {selectedGuard?.current_assignment?.client_name} &mdash; {selectedGuard?.current_assignment?.site_name}
              </strong>
              ?
            </p>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsUnassignModalOpen(false);
                setSelectedGuard(null);
              }}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleUnassign} disabled={processing}>
              {processing ? (
                <>
                  <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                'Yes, Unassign'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthenticatedLayout>
  );
}
