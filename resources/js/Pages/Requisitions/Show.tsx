import React from 'react';
import { Head, Link, useForm, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import type { PageProps } from '@/types';
import { formatCurrencyMWK } from '@/Components/format';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import BudgetSelect, { type BudgetOption } from '@/Components/Finance/BudgetSelect';
import { getRequesterLabel, getUserReferenceId } from '@/Components/Requisitions/types';
import type {
  AdminForm,
  DisburseForm,
  EditRequisitionForm,
  RequisitionDetail,
  RequisitionForm,
} from '@/Components/Requisitions/types';
import { showConfirm } from '@/Components/ui/dialog-service';


interface RequisitionShowProps extends PageProps {
  requisition: RequisitionDetail;
  budgets: BudgetOption[];
}

const badgeColors: Record<string, string> = {
  pending_admin: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40',
  needs_revision: 'bg-red-500/10 text-red-300 border border-red-500/40',
  pending_disbursement: 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/40',
  pending_funding: 'bg-amber-500/20 text-amber-200 border border-amber-500/40',
  disbursed: 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40',
  expired:
    'bg-gray-100 text-gray-800 border border-gray-200 dark:bg-gray-700/40 dark:text-gray-300 dark:border-gray-600',
};

export default function RequisitionShow({ requisition, budgets }: RequisitionShowProps) {
  const { auth } = usePage<RequisitionShowProps>().props;
  const roles = auth.user.roles ?? [];
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const isAssetManager = roles.includes('asset_manager') || roles.includes('assets_manager');
  const isOwner = getUserReferenceId(requisition.requested_by) === auth.user.id;
  const isFinanceUser = roles.some((role) =>
    ['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'].includes(role),
  );
  const canManageOwnRequest = isOwner && !isFinanceUser;
  const statusIs = (s: string) => String(s || '').toLowerCase();

  const [showResubmitForm, setShowResubmitForm] = React.useState(false);
  const [showEditForm, setShowEditForm] = React.useState(false);

  const resubmitForm = useForm<RequisitionForm>({
    budget_id: requisition.budget_id ? String(requisition.budget_id) : '',
    title: requisition.title ?? '',
    description: requisition.description ?? '',
    needed_by: requisition.needed_by ? new Date(requisition.needed_by).toISOString().slice(0, 10) : '',
    amount: requisition.amount != null ? String(requisition.amount) : '',
  });

  const adminForm = useForm<AdminForm>({
    notes_admin: '',
  });

  const disburseForm = useForm<DisburseForm>({
    notes_disbursement: '',
  });

  const editForm = useForm<EditRequisitionForm>({
    budget_id: requisition.budget_id ? String(requisition.budget_id) : '',
    title: requisition.title ?? '',
    description: requisition.description ?? '',
    needed_by: requisition.needed_by ? new Date(requisition.needed_by).toISOString().slice(0, 10) : '',
    amount: requisition.amount != null ? String(requisition.amount) : '',
    category: requisition.category ?? 'general',
  });

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-100">
          {requisition.title || 'Requisition'}
        </h2>
      }
    >
      <Head title={requisition.title || 'Requisition'} />
      <PageContainer>
        <PageHeader
          title={requisition.title || 'Requisition'}
          description={`Requested by ${getRequesterLabel(requisition.requested_by, requisition.requestedBy)} · Created ${new Date(requisition.created_at).toLocaleString()}${
            requisition.needed_by ? ` · Needed by ${new Date(requisition.needed_by).toLocaleDateString()}` : ''
          }`}
          actions={
            <>
              <span
                className={`inline-flex items-center rounded-full px-2 py-1 text-xs uppercase tracking-wide ${
                  badgeColors[requisition.status] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                }`}
              >
                {requisition.status.replace('_', ' ')}
              </span>
              <Link
                href={safeRoute('requisitions.index')}
                className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Back to list
              </Link>
            </>
          }
        />

        <div className="space-y-4">
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">Details</h2>
            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Description</p>
                <p className="whitespace-pre-wrap break-words">
                  {requisition.description || 'No description provided.'}
                </p>
              </div>
              {requisition.category && (
                <div>
                  <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Category</p>
                  <p className="break-words capitalize">{String(requisition.category).replace('_', ' ')}</p>
                </div>
              )}
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Budget</p>
                <p className="break-words">{requisition.budget?.name ?? 'Unassigned'}</p>
              </div>
              {requisition.amount != null && (
                <div>
                  <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Amount</p>
                  <p className="break-words">{formatCurrencyMWK(requisition.amount)}</p>
                </div>
              )}
            </div>
          </section>

          {(requisition.notes_admin || requisition.notes_disbursement) && (
            <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Workflow notes</h2>

              {requisition.notes_admin && (
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Admin notes</p>
                  <p className="whitespace-pre-wrap break-words">{requisition.notes_admin}</p>
                </div>
              )}

              {requisition.notes_disbursement && (
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  <p className="mb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Disbursement notes</p>
                  <p className="whitespace-pre-wrap break-words">{requisition.notes_disbursement}</p>
                </div>
              )}
            </section>
          )}

          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">Actions</h2>
            <div className="space-y-4">
              {canManageOwnRequest && statusIs(requisition.status) === 'needs_revision' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowResubmitForm((v) => !v)}
                    className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"
                  >
                    {showResubmitForm ? 'Cancel edit' : 'Edit & resubmit'}
                  </button>

                  {showResubmitForm && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        resubmitForm.post(safeRoute('requisitions.resubmit', requisition.id), {
                          preserveScroll: true,
                          onSuccess: () => setShowResubmitForm(false),
                        });
                      }}
                      className="mt-3 space-y-3 text-sm"
                    >
                      <BudgetSelect
                        budgets={budgets}
                        value={resubmitForm.data.budget_id}
                        onChange={(value) => resubmitForm.setData('budget_id', value)}
                        error={resubmitForm.errors?.budget_id}
                        required={false}
                      />
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Title</label>
                        <input
                          type="text"
                          value={resubmitForm.data.title}
                          onChange={(e) => resubmitForm.setData('title', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                          required
                        />
                        {resubmitForm.errors?.title && (
                          <p className="mt-1 text-xs text-red-400">{resubmitForm.errors.title}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
                        <textarea
                          value={resubmitForm.data.description}
                          onChange={(e) => resubmitForm.setData('description', e.target.value)}
                          rows={3}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                        {resubmitForm.errors?.description && (
                          <p className="mt-1 text-xs text-red-400">{resubmitForm.errors.description}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Needed by</label>
                        <input
                          type="date"
                          value={resubmitForm.data.needed_by}
                          onChange={(e) => resubmitForm.setData('needed_by', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                        {resubmitForm.errors?.needed_by && (
                          <p className="mt-1 text-xs text-red-400">{resubmitForm.errors.needed_by}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Amount</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={resubmitForm.data.amount}
                          onChange={(e) => resubmitForm.setData('amount', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                          required
                        />
                        {resubmitForm.errors?.amount && (
                          <p className="mt-1 text-xs text-red-400">{resubmitForm.errors.amount}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={resubmitForm.processing}
                          className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {resubmitForm.processing ? 'Submitting…' : 'Submit for approval'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowResubmitForm(false)}
                          className="inline-flex items-center rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-xs font-medium text-gray-200 hover:bg-gray-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {canManageOwnRequest && statusIs(requisition.status) === 'pending_admin' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEditForm((v) => !v)}
                      className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"
                    >
                      {showEditForm ? 'Cancel edit' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (await showConfirm('Delete this requisition? This cannot be undone.')) {
                          router.delete(safeRoute('requisitions.destroy', requisition.id), {
                            preserveScroll: true,
                            onSuccess: () => router.visit(safeRoute('requisitions.index')),
                          });
                        }
                      }}
                      className="inline-flex items-center rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-xs font-medium text-gray-200 hover:bg-gray-800"
                    >
                      Delete
                    </button>
                  </div>
                  {showEditForm && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        editForm.put(safeRoute('requisitions.update', requisition.id), {
                          preserveScroll: true,
                          onSuccess: () => setShowEditForm(false),
                        });
                      }}
                      className="mt-3 space-y-3 text-sm"
                    >
                      <BudgetSelect
                        budgets={budgets}
                        value={editForm.data.budget_id}
                        onChange={(value) => editForm.setData('budget_id', value)}
                        error={editForm.errors?.budget_id}
                        required={false}
                      />
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Category</label>
                        <select
                          value={editForm.data.category}
                          onChange={(e) => editForm.setData('category', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        >
                          <option value="general">General</option>
                          <option value="fuel">Fuel</option>
                          <option value="vehicle_hire">Vehicle hire</option>
                          <option value="events">Events</option>
                          <option value="k9">K9</option>
                          <option value="utilities">Utilities</option>
                          <option value="office_supplies">Office supplies</option>
                        </select>
                        {editForm.errors?.category && (
                          <p className="mt-1 text-xs text-red-400">{editForm.errors.category}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Title</label>
                        <input
                          type="text"
                          value={editForm.data.title}
                          onChange={(e) => editForm.setData('title', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                          required
                        />
                        {editForm.errors?.title && <p className="mt-1 text-xs text-red-400">{editForm.errors.title}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
                        <textarea
                          value={editForm.data.description}
                          onChange={(e) => editForm.setData('description', e.target.value)}
                          rows={3}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                        {editForm.errors?.description && (
                          <p className="mt-1 text-xs text-red-400">{editForm.errors.description}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Needed by</label>
                        <input
                          type="date"
                          value={editForm.data.needed_by}
                          onChange={(e) => editForm.setData('needed_by', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                        />
                        {editForm.errors?.needed_by && (
                          <p className="mt-1 text-xs text-red-400">{editForm.errors.needed_by}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Amount</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={editForm.data.amount}
                          onChange={(e) => editForm.setData('amount', e.target.value)}
                          className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                          required
                        />
                        {editForm.errors?.amount && (
                          <p className="mt-1 text-xs text-red-400">{editForm.errors.amount}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={editForm.processing}
                          className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {editForm.processing ? 'Saving…' : 'Save changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowEditForm(false)}
                          className="inline-flex items-center rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-xs font-medium text-gray-200 hover:bg-gray-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {isAdmin && statusIs(requisition.status) === 'pending_admin' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                  }}
                  className="space-y-3 text-sm"
                >
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Admin notes (optional)</label>
                    <textarea
                      value={adminForm.data.notes_admin}
                      onChange={(e) => adminForm.setData('notes_admin', e.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Add a note for the requester (optional)"
                    />
                    {adminForm.errors?.notes_admin && (
                      <p className="mt-1 text-xs text-red-400">{adminForm.errors.notes_admin}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adminForm.post(safeRoute('requisitions.approve', requisition.id), {
                          preserveScroll: true,
                        })
                      }
                      disabled={adminForm.processing}
                      className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {adminForm.processing ? 'Processing…' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        adminForm.post(safeRoute('requisitions.decline', requisition.id), {
                          preserveScroll: true,
                        })
                      }
                      disabled={adminForm.processing}
                      className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {adminForm.processing ? 'Processing…' : 'Decline'}
                    </button>
                  </div>
                </form>
              )}

              {isAssetManager &&
                statusIs(requisition.status) === 'pending_disbursement' &&
                (!requisition.items || requisition.items.length === 0) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    disburseForm.post(safeRoute('requisitions.disburse', requisition.id), {
                      preserveScroll: true,
                    });
                  }}
                  className="space-y-3 text-sm"
                >
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">
                      Disbursement notes (optional)
                    </label>
                    <textarea
                      value={disburseForm.data.notes_disbursement}
                      onChange={(e) => disburseForm.setData('notes_disbursement', e.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Add a note about what was disbursed (optional)"
                    />
                    {disburseForm.errors?.notes_disbursement && (
                      <p className="mt-1 text-xs text-red-400">{disburseForm.errors.notes_disbursement}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={disburseForm.processing}
                      className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {disburseForm.processing ? 'Marking…' : 'Mark as disbursed'}
                    </button>
                  </div>
                </form>
              )}

              {isFinanceUser && (
                <p className="text-xs text-gray-500">Finance access is read-only. Admins handle approvals.</p>
              )}
              {!isOwner && !isAdmin && !isAssetManager && !isFinanceUser && (
                <p className="text-xs text-gray-500">No actions available for your role on this requisition.</p>
              )}
            </div>
          </section>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
