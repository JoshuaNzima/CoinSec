import React from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

interface Props {
  categories: string[];
  currentYear: number;
}

export default function CreateBudget({ categories, currentYear }: Props) {
  const { data, setData, post, processing, errors } = useForm({
    name: '',
    category: categories[0],
    budgeted_amount: '',
    fiscal_year: currentYear.toString(),
    fiscal_month: '',
    description: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('finance.budgets.store'));
  };

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = Array.from({ length: 10 }, (_, i) => currentYear - 3 + i);

  return (
    <AuthenticatedLayout header="Create Budget">
      <Head title="Create Budget" />

      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader title="Create budget" description="Set a spending limit and reporting period for a category." />
        <Card>
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Budget Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Budget Name *</label>
                <input
                  type="text"
                  required
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  placeholder="e.g., Marketing Q1 2025"
                />
                {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.name}</p>}
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
                <select
                  value={data.category}
                  onChange={(e) => setData('category', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
                {errors.category && <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.category}</p>}
              </div>

              {/* Budgeted Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Budgeted Amount *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-gray-500 dark:text-gray-400">MWK</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={data.budgeted_amount}
                    onChange={(e) => setData('budgeted_amount', e.target.value)}
                    className="w-full pl-12 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                    placeholder="0.00"
                  />
                </div>
                {errors.budgeted_amount && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.budgeted_amount}</p>
                )}
              </div>

              {/* Fiscal Year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fiscal Year *</label>
                <select
                  value={data.fiscal_year}
                  onChange={(e) => setData('fiscal_year', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                {errors.fiscal_year && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.fiscal_year}</p>
                )}
              </div>

              {/* Fiscal Month (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fiscal Month (Optional)
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Leave empty for annual budget, or select a month for monthly budget
                </p>
                <select
                  value={data.fiscal_month}
                  onChange={(e) => setData('fiscal_month', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  <option value="">Annual Budget</option>
                  {months.map((month) => (
                    <option key={month.value} value={month.value.toString()}>
                      {month.label}
                    </option>
                  ))}
                </select>
                {errors.fiscal_month && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.fiscal_month}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea
                  value={data.description}
                  onChange={(e) => setData('description', e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  placeholder="Add notes about this budget..."
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.description}</p>
                )}
              </div>

              {/* Info Box */}
              <div className="bg-coin-50 border border-coin-200 dark:bg-coin-900/20 dark:border-coin-800 rounded-lg p-4">
                <p className="flex items-start gap-2 text-sm text-coin-800 dark:text-coin-200">
                  <IconMapper name="Info" size={18} className="mt-0.5 shrink-0" />
                  <span>
                    Expenses and requisitions must be assigned to this active budget. Approved requisitions reserve
                    funds; disbursed requisitions and approved expenses count as spent.
                  </span>
                </p>
              </div>

              {/* Buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
                <Button asChild variant="outline" className="w-full sm:w-auto">
                  <Link href={safeRoute('finance.budgets.index')}>Cancel</Link>
                </Button>
                <Button type="submit" disabled={processing} className="w-full sm:w-auto">
                  {processing ? 'Creating...' : 'Create Budget'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
