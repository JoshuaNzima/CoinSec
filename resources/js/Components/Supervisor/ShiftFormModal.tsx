import React from 'react';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import ShiftForm, { type ShiftFormInitial } from '@/Components/ShiftForm';
import { safeRoute } from '@/utils/route';
import type { ManagedGuardOption, ManagedSiteOption, ShiftTypeOption } from '@/types/supervisor';

interface ShiftFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift?: ShiftFormInitial | null;
  guards: ManagedGuardOption[];
  sites: ManagedSiteOption[];
  shiftTypes: ShiftTypeOption[];
}

/**
 * Wraps the shared ShiftForm in a dialog for the supervisor shift manager
 * (Supervisor Improvement Plan, Phase 5.2).
 *
 * The form is reused rather than forked: it is handed the supervisor routes
 * and supervisor mode, which drops the explicit start/end time inputs in
 * favour of the two config-derived shift types.
 */
export default function ShiftFormModal({
  open,
  onOpenChange,
  shift = null,
  guards,
  sites,
  shiftTypes,
}: ShiftFormModalProps) {
  const isEditing = shift !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit shift' : 'Schedule a shift'}</DialogTitle>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {isEditing
              ? 'Only a shift that has not started can be edited.'
              : 'Pick a guard from your pool. Day and night shifts use the configured windows.'}
          </p>
        </DialogHeader>

        <DialogBody>
          <ShiftForm
            shift={shift}
            guards={guards}
            sites={sites}
            shiftTypes={shiftTypes}
            mode="supervisor"
            storeRoute={safeRoute('supervisor.shifts.store')}
            updateUrlFor={(id) => safeRoute('supervisor.shifts.update', { shift: id })}
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
