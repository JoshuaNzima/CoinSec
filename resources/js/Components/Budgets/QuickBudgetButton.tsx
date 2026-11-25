import React from 'react';
import Modal from '@/Components/Modal';
import { useForm, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { Plus, Trash2 } from 'lucide-react';
import { formatCurrencyMWK } from '@/Components/format';

type QuickBudgetForm = {
  title: string;
  description: string;
  needed_by: string;
  category: string;
  items: Array<{
    key: string;
    description: string;
    estimated_cost: string;
    priority: 'low' | 'med' | 'high';
  }>;
};

const createItem = (): QuickBudgetForm['items'][number] => ({
  key: Math.random().toString(36).slice(2),
  description: '',
  estimated_cost: '',
  priority: 'med',
});

export default function QuickBudgetButton({
  categories = ['general'],
  label = 'New budget',
  className = '',
}: {
  categories?: string[];
  label?: string;
  className?: string;
}) {
  const { auth } = usePage<PageProps>().props;
  const user = auth.user;
  const roles = user.roles ?? [];
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const isFinance = roles.some((role) =>
    ['finance_officer', 'accountant', 'finance', 'accounting'].includes(role),
  );

  const [open, setOpen] = React.useState(false);

  const { data, setData, post, processing, errors, reset, transform } = useForm<QuickBudgetForm>({
    title: '',
    description: '',
    needed_by: new Date().toISOString().slice(0, 10),
    category: 'general',
    items: [createItem()],
  });

  const estimatedTotal = data.items.reduce((total, item) => total + (Number(item.estimated_cost) || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    transform((form) => ({
      ...form,
      items: form.items.map((item) => ({
        description: item.description,
        estimated_cost: item.estimated_cost,
        priority: item.priority,
      })),
    }));
    post(safeRoute('budgets.store'), {
      onSuccess: () => {
        reset();
        setOpen(false);
      },
      preserveScroll: true,
    });
  };

  // Hide for admins/super-admins to mirror requisitions quick button behavior
  if (isAdmin || isFinance) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60 ${className}`}
      >
        {label}
      </button>

      <Modal show={open} onClose={() => setOpen(false)} maxWidth="md">
        <form onSubmit={handleSubmit} className="p-4 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">New budget request</h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              List the items you need, their estimated costs, and your priority. Admins decide what can be funded.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Title</label>
              <input
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                value={data.title}
                onChange={(e) => setData('title', e.target.value)}
                maxLength={255}
                required
              />
              {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Category</label>
              <select
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                value={data.category}
                onChange={(e) => setData('category', e.target.value)}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-xs text-red-500">{errors.category}</p>}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Budget items</label>
                <button
                  type="button"
                  onClick={() => setData('items', [...data.items, createItem()])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                >
                  <Plus size={14} /> Add item
                </button>
              </div>
              {data.items.map((item, index) => (
                <div key={item.key} className="grid gap-2 rounded-md border border-gray-200 p-3 dark:border-gray-700 sm:grid-cols-[minmax(0,1fr)_120px_100px_auto]">
                  <div className="space-y-1">
                    <label className="text-xs text-gray-600 dark:text-gray-400">Item</label>
                    <input
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                      value={item.description}
                      onChange={(e) =>
                        setData(
                          'items',
                          data.items.map((current, i) =>
                            i === index ? { ...current, description: e.target.value } : current,
                          ),
                        )
                      }
                      maxLength={255}
                      required
                    />
                    {errors[`items.${index}.description`] && (
                      <p className="text-xs text-red-500">{errors[`items.${index}.description`]}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-gray-600 dark:text-gray-400">Estimated cost</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0.01"
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                      value={item.estimated_cost}
                      onChange={(e) =>
                        setData(
                          'items',
                          data.items.map((current, i) =>
                            i === index ? { ...current, estimated_cost: e.target.value } : current,
                          ),
                        )
                      }
                      required
                    />
                    {errors[`items.${index}.estimated_cost`] && (
                      <p className="text-xs text-red-500">{errors[`items.${index}.estimated_cost`]}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-gray-600 dark:text-gray-400">Priority</label>
                    <select
                      className="w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                      value={item.priority}
                      onChange={(e) =>
                        setData(
                          'items',
                          data.items.map((current, i) =>
                            i === index
                              ? { ...current, priority: e.target.value as QuickBudgetForm['items'][number]['priority'] }
                              : current,
                          ),
                        )
                      }
                    >
                      <option value="low">Low</option>
                      <option value="med">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove item"
                    disabled={data.items.length === 1}
                    onClick={() => setData('items', data.items.filter((_, i) => i !== index))}
                    className="self-end rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-red-600 disabled:opacity-40 dark:hover:bg-gray-800"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {errors.items && <p className="text-xs text-red-500">{errors.items}</p>}
              <p className="text-right text-sm font-medium text-gray-700 dark:text-gray-300">
                Estimated total: {formatCurrencyMWK(estimatedTotal)}
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Description (optional)</label>
              <textarea
                className="min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                value={data.description}
                onChange={(e) => setData('description', e.target.value)}
              />
              {errors.description && <p className="text-xs text-red-500">{errors.description}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Needed by (optional)</label>
              <input
                type="date"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                value={data.needed_by}
                onChange={(e) => setData('needed_by', e.target.value)}
              />
              {errors.needed_by && <p className="text-xs text-red-500">{errors.needed_by}</p>}
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="inline-flex items-center justify-center rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
            >
              {processing ? 'Submitting…' : 'Submit budget'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
