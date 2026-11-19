import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { ConfirmDialog } from '@/Components/ui/ConfirmDialog';
import CheckpointHeader from './components/CheckpointHeader';
import CheckpointStatsGrid from './components/CheckpointStatsGrid';
import CheckpointFiltersBar from './components/CheckpointFiltersBar';
import CheckpointList from './components/CheckpointList';
import CheckpointFormDialog from './components/CheckpointFormDialog';
import CheckpointQrDialog from './components/CheckpointQrDialog';
import { useCheckpointForms } from './useCheckpointForms';
import { useCheckpointList } from './useCheckpointList';
import { useCheckpointDialogs } from './useCheckpointDialogs';
import type { CheckpointPageProps } from './checkpointTypes';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Checkpoints index (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is now a shell: it reads its three server props through a typed
// `usePage<CheckpointPageProps>()` (no cast, core 1.1), wires three hooks
// together - the create/edit forms, the list state and the dialog controller -
// and lays out seven section components. Every derivation, route and dialog the
// body used to carry inline now lives in a module next to this file.
// ===================================================================

export default function CheckpointsIndex() {
  const { checkpoints, sites, filters } = usePage<CheckpointPageProps>().props;

  const forms = useCheckpointForms();
  const list = useCheckpointList(checkpoints, filters);
  const dialogs = useCheckpointDialogs(forms);

  return (
    <AuthenticatedLayout header="Checkpoints">
      <Head title="Checkpoint Management" />

      <PageContainer>
        <PageHeader title={"Checkpoints"} />
        <CheckpointHeader
          selectedCount={list.selectedIds.length}
          onPrintSelected={list.printSelected}
          onAdd={dialogs.openAdd}
        />

        <CheckpointStatsGrid stats={list.stats} />

        <CheckpointFiltersBar
          sites={sites}
          siteId={list.filterSite}
          status={list.filterStatus}
          groupBy={list.groupBy}
          printLayout={list.printLayout}
          onSiteChange={list.setFilterSite}
          onStatusChange={list.setFilterStatus}
          onGroupChange={list.setGroupBy}
          onPrintLayoutChange={list.setPrintLayout}
          onApply={list.applyFilters}
          onClear={list.clearFilters}
        />

        <CheckpointList
          groups={list.groups}
          groupMode={list.groupBy}
          selectedIds={list.selectedIds}
          onToggleSelect={list.toggleSelect}
          onShowQr={dialogs.openQr}
          onPrintQr={list.printQr}
          onEdit={dialogs.openEdit}
          onDelete={dialogs.openDelete}
          onPrintGroup={list.printGroup}
        />
      </PageContainer>

      <CheckpointFormDialog
        open={dialogs.addOpen}
        mode="create"
        form={forms.addForm}
        sites={sites}
        pending={Boolean(forms.loading.add)}
        error={forms.errors.add}
        geoLoading={forms.geoLoading}
        geoError={forms.geoError}
        onUseCurrentLocation={() => forms.useCurrentLocation('add')}
        onSubmit={dialogs.submitAdd}
        onClose={dialogs.closeAdd}
      />

      <CheckpointFormDialog
        open={dialogs.editOpen}
        mode="edit"
        form={forms.editForm}
        sites={sites}
        pending={Boolean(forms.loading.edit)}
        error={forms.errors.edit}
        geoLoading={forms.geoLoading}
        geoError={forms.geoError}
        onUseCurrentLocation={() => forms.useCurrentLocation('edit')}
        onSubmit={dialogs.submitEdit}
        onClose={dialogs.closeEdit}
      />

      <ConfirmDialog
        open={dialogs.deleteOpen}
        onOpenChange={(open) => {
          if (!open) dialogs.closeDelete();
        }}
        title={dialogs.deleting ? `Delete checkpoint "${dialogs.deleting.name}"?` : 'Delete checkpoint'}
        description={forms.errors.delete || 'This action cannot be undone.'}
        confirmLabel="Delete"
        processing={Boolean(forms.loading.delete)}
        onConfirm={dialogs.confirmDelete}
      />

      <CheckpointQrDialog
        open={dialogs.qrOpen}
        checkpoint={dialogs.qrCheckpoint}
        onPrintPortrait={list.printQr}
        onPrintLandscape={list.printLandscapeQr}
        onClose={dialogs.closeQr}
      />
    </AuthenticatedLayout>
  );
}
