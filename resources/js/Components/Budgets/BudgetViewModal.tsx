import React from 'react';
import Modal from '@/Components/Modal';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { formatCurrencyMWK } from '@/Components/format';
import type { PageProps } from '@/types';
import type {
  BudgetAdminForm,
  BudgetRequestRecord,
  BudgetResubmitForm,
  BudgetUser,
} from '@/types/budgets';
import { safeRoute } from '@/utils/route';
import { Plus, Trash2 } from 'lucide-react';

type Props = {
  budgetId: number | null;
  open: boolean;
  onClose: () => void;
  categories: string[];
};

function isBudgetUser(value: unknown): value is BudgetUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'name' in value &&
    typeof value.name === 'string'
  );
}

function isBudgetRequestRecord(value: unknown): value is BudgetRequestRecord {
  if (typeof value !== 'object' || value === null || !('id' in value) || !('title' in value)) {
    return false;
  }
  if (typeof value.id !== 'number' || typeof value.title !== 'string' || !('status' in value)) {
    return false;
  }
  if (
    value.status !== 'pending_admin' &&
    value.status !== 'needs_revision' &&
    value.status !== 'pending_release' &&
    value.status !== 'approved' &&
    value.status !== 'released'
  ) {
    return false;
  }
  return 'requested_by' in value && (typeof value.requested_by === 'number' || isBudgetUser(value.requested_by));
}

const createResubmitItem = (
  item: Partial<BudgetResubmitForm['items'][number]> = {},
): BudgetResubmitForm['items'][number] => ({
  key: item.key ?? Math.random().toString(36).slice(2),
  description: item.description ?? '',
  estimated_cost: item.estimated_cost ?? '',
  priority: item.priority ?? 'med',
});

export default function BudgetViewModal({ budgetId, open, onClose, categories }: Props) {
  const { auth } = usePage<PageProps>().props;
  const roles = auth.user.roles ?? [];
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const isFinance =
    roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting'].includes(r)) ||
    roles.includes('super_admin');
  const userId = auth.user.id;

  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [item, setItem] = React.useState<BudgetRequestRecord | null>(null);
  const [showResubmit, setShowResubmit] = React.useState(false);

  const adminForm = useForm<BudgetAdminForm>({ notes_admin: '', items: [] });
  const resubmitForm = useForm<BudgetResubmitForm>({
    title: '',
    category: 'general',
    description: '',
    needed_by: '',
    items: [createResubmitItem()],
  });
  const setAdminFormData = adminForm.setData;
  const setResubmitFormData = resubmitForm.setData;

  React.useEffect(() => {
    if (!open || !budgetId) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    setItem(null);
    void (async () => {
      try {
        const response = await fetch(safeRoute('budgets.show', budgetId), {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        });
        if (!response.ok) throw new Error(`Failed to load budget request (${response.status}).`);
        const data: unknown = await response.json();
        if (!isBudgetRequestRecord(data)) throw new Error('The server returned an invalid budget request.');
        if (!active) return;
        setItem(data);
        const requestItems = data.items?.length
          ? data.items
          : [{
              id: 0,
              description: data.title,
              estimated_cost: data.requested_amount ?? data.amount ?? '',
              priority: 'med' as const,
            }];
        setResubmitFormData({
          title: data?.title ?? '',
          category: data?.category && categories.includes(data.category) ? data.category : 'other',
          description: data?.description ?? '',
          needed_by: data?.needed_by ? String(data.needed_by).slice(0, 10) : '',
          items: requestItems.map((requestItem) =>
            createResubmitItem({
              description: requestItem.description,
              estimated_cost: String(requestItem.estimated_cost),
              priority: requestItem.priority,
            }),
          ),
        });
        setAdminFormData(
          'items',
          (data.items ?? []).map((requestItem) => ({
            id: requestItem.id,
            accepted: Boolean(requestItem.accepted),
            priority: requestItem.admin_priority ?? requestItem.priority,
          })),
        );
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : 'Failed to load budget request.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, budgetId, setResubmitFormData, setAdminFormData, categories]);

  const requesterId = item ? (typeof item.requested_by === 'number' ? item.requested_by : item.requested_by.id) : null;
  const isOwner = requesterId !== null && userId === requesterId;
  const canManageOwnRequest = isOwner && !isFinance;
  const estimatedTotal = resubmitForm.data.items.reduce(
    (total, requestItem) => total + (Number(requestItem.estimated_cost) || 0),
    0,
  );

  const updateResubmitItem = (
    index: number,
    field: 'description' | 'estimated_cost' | 'priority',
    value: string,
  ) => {
    resubmitForm.setData(
      'items',
      resubmitForm.data.items.map((requestItem, itemIndex) =>
        itemIndex === index
          ? { ...requestItem, [field]: value }
          : requestItem,
      ),
    );
  };

  const relName = (...relations: (BudgetUser | null | undefined)[]): string => {
    return relations.find((relation) => relation?.name)?.name ?? '';
  };
  const requestedByLabel = (budget: BudgetRequestRecord): string => {
    const requester = typeof budget.requested_by === 'number' ? budget.requestedBy : budget.requested_by;
    const name = relName(requester);
    if (name) return name;
    const id = typeof budget.requested_by === 'number' ? budget.requested_by : budget.requested_by.id;
    return `User #${id}`;
  };

  const close = () => {
    setShowResubmit(false);
    adminForm.reset();
    resubmitForm.reset();
    onClose();
  };

  return (
    <Modal show={open} onClose={close} maxWidth="2xl">
      <div className="p-4 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">
              {item?.title || 'Budget request'}
            </h2>
            {!!item && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>Requested by {requestedByLabel(item)}</span>
                <span className="hidden sm:inline">•</span>
                <span>Created {item.created_at ? new Date(item.created_at).toLocaleString() : '-'}</span>
                {item.needed_by && (
                  <>
                    <span className="hidden sm:inline">•</span>
                    <span>Needed by {new Date(item.needed_by).toLocaleDateString()}</span>
                  </>
                )}
                {relName(item.approvedBy, item.approved_by) && (
                  <>
                    <span className="hidden sm:inline">•</span>
                    <span>Approved by {relName(item.approvedBy, item.approved_by)}</span>
                  </>
                )}
                {item.status === 'released' && relName(item.releasedBy, item.released_by) && (
                  <>
                    <span className="hidden sm:inline">•</span>
                    <span>
                      Released by {relName(item.releasedBy, item.released_by)} on{' '}
                      {item.updated_at ? new Date(item.updated_at).toLocaleString() : '-'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          <button
            onClick={close}
            className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </div>

        {loading && <div className="py-8 text-center text-sm text-gray-500">Loading…</div>}
        {loadError && <div className="py-4 text-sm text-red-600 dark:text-red-400">{loadError}</div>}

        {!loading && item && (
          <div className="space-y-4">
            <section className="bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-lg p-3 sm:p-4">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Details</h3>
              <div className="space-y-2 text-sm text-gray-800 dark:text-gray-200">
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Description</div>
                  <div className="whitespace-pre-wrap break-words">
                    {item.description || 'No description provided.'}
                  </div>
                </div>
                {item.category && (
                  <div>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Category</div>
                    <div className="capitalize">{String(item.category).replace('_', ' ')}</div>
                  </div>
                )}
                {item.amount != null && (
                  <div>
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {['approved', 'released'].includes(item.status) ? 'Approved amount' : 'Estimated request amount'}
                    </div>
                    <div>{formatCurrencyMWK(item.requested_amount ?? item.amount)}</div>
                    {['approved', 'released'].includes(item.status) &&
                      Number(item.requested_amount ?? item.amount) !== Number(item.amount) && (
                        <div className="text-xs text-emerald-700 dark:text-emerald-300">
                          Accepted total: {formatCurrencyMWK(item.amount)}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </section>

            {!!item.items?.length && (
              <section className="rounded-lg border border-gray-200 bg-white p-3 sm:p-4 dark:border-gray-800 dark:bg-gray-950">
                <h3 className="mb-3 text-xs font-semibold text-gray-700 dark:text-gray-300">Requested items</h3>
                <div className="space-y-2">
                  {item.items.map((requestItem) => (
                    <div
                      key={requestItem.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900"
                    >
                      <span className="font-medium text-gray-900 dark:text-gray-100">{requestItem.description}</span>
                      <span className="text-gray-700 dark:text-gray-300">
                        {formatCurrencyMWK(requestItem.estimated_cost)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Requested priority: {requestItem.priority}
                      </span>
                      {requestItem.accepted !== null && requestItem.accepted !== undefined && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {requestItem.accepted ? 'Accepted' : 'Not funded'}
                          {requestItem.admin_priority ? ` · Admin priority: ${requestItem.admin_priority}` : ''}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {item.finance_budget && (
              <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 sm:p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <h3 className="mb-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  Finance budget tracking
                </h3>
                <div className="grid gap-2 text-sm text-gray-800 dark:text-gray-200 sm:grid-cols-2">
                  <div>Budgeted: {formatCurrencyMWK(item.finance_budget.budgeted_amount)}</div>
                  <div>Spent: {formatCurrencyMWK(item.finance_budget.spent ?? 0)}</div>
                  <div>Committed: {formatCurrencyMWK(item.finance_budget.committed ?? 0)}</div>
                  <div>Remaining: {formatCurrencyMWK(item.finance_budget.remaining ?? 0)}</div>
                  <div className="sm:col-span-2">
                    Fiscal period: {item.finance_budget.fiscal_month
                      ? `${item.finance_budget.fiscal_month}/${item.finance_budget.fiscal_year}`
                      : `Annual ${item.finance_budget.fiscal_year}`}
                  </div>
                </div>
                {(isFinance || isAdmin) && (
                  <Link
                    href={safeRoute('finance.budgets.show', item.finance_budget.id)}
                    className="mt-3 inline-flex text-xs font-medium text-emerald-800 underline dark:text-emerald-200"
                  >
                    Open Finance budget
                  </Link>
                )}
              </section>
            )}

            {(item.notes_admin || item.notes_release) && (
              <section className="bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-lg p-3 sm:p-4">
                <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Workflow notes</h3>
                {item.notes_admin && (
                  <div className="text-sm text-gray-800 dark:text-gray-200">
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Admin notes</div>
                    <div className="whitespace-pre-wrap break-words">{item.notes_admin}</div>
                  </div>
                )}
                {item.notes_release && (
                  <div className="text-sm text-gray-800 dark:text-gray-200">
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Release notes
                    </div>
                    <div className="whitespace-pre-wrap break-words">{item.notes_release}</div>
                  </div>
                )}
              </section>
            )}

            <section className="bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-lg p-3 sm:p-4">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">Actions</h3>
              <div className="space-y-4">
                {canManageOwnRequest && item.status === 'needs_revision' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowResubmit((v) => !v)}
                      className="inline-flex items-center rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"
                    >
                      {showResubmit ? 'Cancel edit' : 'Edit & resubmit'}
                    </button>
                    {showResubmit && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          resubmitForm.transform((form) => ({
                            ...form,
                            items: form.items.map((requestItem) => ({
                              description: requestItem.description,
                              estimated_cost: requestItem.estimated_cost,
                              priority: requestItem.priority,
                            })),
                          }));
                          resubmitForm.post(safeRoute('budgets.resubmit', item.id), {
                            preserveScroll: true,
                            onSuccess: () => {
                              setShowResubmit(false);
                              close();
                              router.reload();
                            },
                          });
                        }}
                        className="mt-2 space-y-2"
                      >
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Title
                          </label>
                          <input
                            type="text"
                            value={resubmitForm.data.title}
                            onChange={(e) => resubmitForm.setData('title', e.target.value)}
                            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                            required
                          />
                          {resubmitForm.errors.title && (
                            <p className="mt-1 text-xs text-red-500">{resubmitForm.errors.title}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Category
                          </label>
                          <select
                            value={resubmitForm.data.category}
                            onChange={(e) => resubmitForm.setData('category', e.target.value)}
                            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                            required
                          >
                            {categories.map((category) => (
                              <option key={category} value={category}>
                                {category.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                          {resubmitForm.errors.category && (
                            <p className="mt-1 text-xs text-red-500">{resubmitForm.errors.category}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Description
                          </label>
                          <textarea
                            value={resubmitForm.data.description}
                            onChange={(e) => resubmitForm.setData('description', e.target.value)}
                            rows={3}
                            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                          />
                          {resubmitForm.errors.description && (
                            <p className="mt-1 text-xs text-red-500">{resubmitForm.errors.description}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Needed by
                          </label>
                          <input
                            type="date"
                            value={resubmitForm.data.needed_by}
                            onChange={(e) => resubmitForm.setData('needed_by', e.target.value)}
                            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                          />
                          {resubmitForm.errors.needed_by && (
                            <p className="mt-1 text-xs text-red-500">{resubmitForm.errors.needed_by}</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                              Budget items
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                resubmitForm.setData('items', [...resubmitForm.data.items, createResubmitItem()])
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-red-600"
                            >
                              <Plus size={14} /> Add item
                            </button>
                          </div>
                          {resubmitForm.data.items.map((requestItem, index) => (
                            <div
                              key={requestItem.key}
                              className="grid gap-2 rounded-md border border-gray-200 p-3 dark:border-gray-700 sm:grid-cols-[minmax(0,1fr)_120px_100px_auto]"
                            >
                              <input
                                aria-label="Item"
                                value={requestItem.description}
                                onChange={(e) => updateResubmitItem(index, 'description', e.target.value)}
                                maxLength={255}
                                required
                                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                              />
                              <input
                                aria-label="Estimated cost"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={requestItem.estimated_cost}
                                onChange={(e) => updateResubmitItem(index, 'estimated_cost', e.target.value)}
                                required
                                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                              />
                              <select
                                aria-label="Priority"
                                value={requestItem.priority}
                                onChange={(e) => updateResubmitItem(index, 'priority', e.target.value)}
                                className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                              >
                                <option value="low">Low</option>
                                <option value="med">Medium</option>
                                <option value="high">High</option>
                              </select>
                              <button
                                type="button"
                                aria-label="Remove item"
                                disabled={resubmitForm.data.items.length === 1}
                                onClick={() =>
                                  resubmitForm.setData(
                                    'items',
                                    resubmitForm.data.items.filter((_, itemIndex) => itemIndex !== index),
                                  )
                                }
                                className="rounded-md p-2 text-gray-500 hover:text-red-600 disabled:opacity-40"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ))}
                          {resubmitForm.errors.items && (
                            <p className="text-xs text-red-500">{resubmitForm.errors.items}</p>
                          )}
                          <p className="text-right text-sm font-medium text-gray-700 dark:text-gray-300">
                            Estimated total: {formatCurrencyMWK(estimatedTotal)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={resubmitForm.processing}
                            className="inline-flex items-center rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {resubmitForm.processing ? 'Submitting…' : 'Submit for approval'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowResubmit(false)}
                            className="inline-flex items-center rounded-md border border-gray-300 dark:border-gray-700 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {isAdmin && ['pending_admin', 'pending_release'].includes(item.status) && (
                  <form onSubmit={(e) => e.preventDefault()} className="space-y-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Choose the items to fund and set their final priority. Only accepted items are included in the
                      Finance budget total.
                    </p>
                    {!!item.items?.length && (
                      <div className="space-y-2">
                        {item.items.map((requestItem) => {
                          const decisionIndex = adminForm.data.items.findIndex(
                            (decision) => decision.id === requestItem.id,
                          );
                          const decision = adminForm.data.items[decisionIndex];
                          return (
                            <div
                              key={requestItem.id}
                              className="grid gap-2 rounded-md border border-gray-200 p-3 dark:border-gray-700 sm:grid-cols-[minmax(0,1fr)_auto_110px]"
                            >
                              <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {requestItem.description}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {formatCurrencyMWK(requestItem.estimated_cost)} · Requested priority:{' '}
                                  {requestItem.priority}
                                </p>
                              </div>
                              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <input
                                  type="checkbox"
                                  checked={decision?.accepted ?? false}
                                  onChange={(e) =>
                                    adminForm.setData(
                                      'items',
                                      adminForm.data.items.map((currentDecision) =>
                                        currentDecision.id === requestItem.id
                                          ? { ...currentDecision, accepted: e.target.checked }
                                          : currentDecision,
                                      ),
                                    )
                                  }
                                />
                                Fund item
                              </label>
                              <select
                                aria-label={`Admin priority for ${requestItem.description}`}
                                value={decision?.priority ?? requestItem.priority}
                                onChange={(e) =>
                                  adminForm.setData(
                                    'items',
                                    adminForm.data.items.map((currentDecision) =>
                                      currentDecision.id === requestItem.id
                                        ? {
                                            ...currentDecision,
                                            priority: e.target.value as 'low' | 'med' | 'high',
                                          }
                                        : currentDecision,
                                    ),
                                  )
                                }
                                className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                              >
                                <option value="low">Low</option>
                                <option value="med">Medium</option>
                                <option value="high">High</option>
                              </select>
                            </div>
                          );
                        })}
                        {adminForm.errors.items && <p className="text-xs text-red-500">{adminForm.errors.items}</p>}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Admin notes (optional)
                      </label>
                      <textarea
                        value={adminForm.data.notes_admin}
                        onChange={(e) => adminForm.setData('notes_admin', e.target.value)}
                        rows={3}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                        placeholder="Add a note for the requester (optional)"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          adminForm.post(safeRoute('budgets.approve', item.id), {
                            preserveScroll: true,
                            onSuccess: () => {
                              close();
                              router.reload();
                            },
                          })
                        }
                        disabled={adminForm.processing}
                        className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {adminForm.processing ? 'Processing…' : 'Approve & activate budget'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          adminForm.post(safeRoute('budgets.decline', item.id), {
                            preserveScroll: true,
                            onSuccess: () => {
                              close();
                              router.reload();
                            },
                          })
                        }
                        disabled={adminForm.processing}
                        className="inline-flex items-center rounded-md bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {adminForm.processing ? 'Processing…' : 'Decline'}
                      </button>
                    </div>
                  </form>
                )}

                {isFinance && <p className="text-xs text-gray-500 dark:text-gray-400">Finance access is read-only.</p>}

                {!isOwner && !isAdmin && !isFinance && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">No actions available for your role.</p>
                )}
              </div>
            </section>

            <div className="flex items-center justify-end gap-2">
              <Link
                href={safeRoute('budgets.index')}
                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Go to list
              </Link>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
