import React from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import type { PageProps } from '@/types';
import type { Paginated } from '@/types/supervisor';
import { safeRoute } from '@/utils/route';
import { formatCurrencyMWK } from '@/Components/format';
import { PageContainer } from '@/Components/ui/page-container';
import HRPageHeader from '@/Components/HR/HRPageHeader';
import { showConfirm } from '@/Components/ui/dialog-service';



interface Benefit {
  id: number;
  name: string;
  code: string;
  category: string | null;
  active: boolean;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  enrollments_count: number;
}

interface BenefitEnrollment {
  id: number;
  status: string;
  amount: string | null;
  start_date: string | null;
  end_date: string | null;
  benefit: { id: number; name: string; code: string } | null;
  employee: { id: number; name: string; employee_id: string | null; is_legacy_guard: boolean } | null;
}

interface BenefitOfficer {
  id: number;
  name: string;
  employee_id: string | null;
}

interface BenefitFilters {
  q: string;
  category: string;
  active: string | boolean | null;
  perPage: number;
}

interface BenefitsPageProps extends PageProps {
  benefits: Paginated<Benefit>;
  enrollments: Paginated<BenefitEnrollment>;
  officers: BenefitOfficer[];
  filters: BenefitFilters;
}

interface BenefitFormData {
  name: string;
  category: string;
  active: boolean;
  description: string;
  start_date: string;
  end_date: string;
}

interface BenefitEnrollmentFormData {
  user_id: string;
  amount: string;
  start_date: string;
}

export default function HRBenefits() {
  const { auth, benefits, enrollments, officers, filters } = usePage<BenefitsPageProps>().props;
  const [openBenefit, setOpenBenefit] = React.useState(false);
  const [editingBenefit, setEditingBenefit] = React.useState<Benefit | null>(null);
  const [openEnroll, setOpenEnroll] = React.useState(false);
  const [benefitForEnroll, setBenefitForEnroll] = React.useState<Benefit | null>(null);
  const [editingEnrollment, setEditingEnrollment] = React.useState<BenefitEnrollment | null>(null);

  const [flt, setFlt] = React.useState<BenefitFilters>({
    q: filters.q || '',
    category: filters.category || '',
    active: filters.active ?? '',
    perPage: filters.perPage || 15,
  });
  React.useEffect(() => {
    setFlt({
      q: filters.q || '',
      category: filters.category || '',
      active: filters.active ?? '',
      perPage: filters.perPage || 15,
    });
  }, [filters]);

  const applyFilters = () =>
    router.get(
      safeRoute('hr.benefits.index'),
      { ...flt },
      { preserveState: true, replace: true, preserveScroll: true },
    );
  const resetFilters = () => {
    const base = { q: '', category: '', active: '', perPage: 15 };
    setFlt(base);
    router.get(safeRoute('hr.benefits.index'), base, {
      preserveState: true,
      replace: true,
      preserveScroll: true,
    });
  };

  const cancelEnrollment = async (en: BenefitEnrollment) => {
    if (!await showConfirm('Cancel this enrollment?')) return;
    router.post(safeRoute('hr.benefits.enrollments.cancel', { enrollment: en.id }), {}, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="HR - Benefits & Rewards" user={auth?.user}>
      <Head title="Benefits" />
      <PageContainer>
        <HRPageHeader
          title="Benefits & Rewards"
          description="Manage the benefits catalog and enrollments for active Officers & Managers."
          actions={
            <Button
              onClick={() => {
                setEditingBenefit(null);
                setOpenBenefit(true);
              }}
            >
              <IconMapper name="FilePlus" size={16} className="mr-1" /> New Benefit
            </Button>
          }
        />

      <div className="space-y-6">
        <p className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          Benefits can currently be enrolled for active accounts in HR Employees &gt; Officers &amp; Managers. Guards
          and field leadership accounts are not eligible. Existing guard enrollments remain visible as historical
          records.
        </p>
        <p className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
          Enrollment amounts are recorded per employee in MWK for HR tracking. They do not change payroll or PAYE.
        </p>
        {/* Filter Card */}
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <div className="relative">
                <IconMapper
                  name="Search"
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  placeholder="Search name/code/description..."
                  value={flt.q}
                  onChange={(e) => setFlt((current) => ({ ...current, q: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  className="w-full border rounded-md pl-9 pr-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
                />
              </div>
            </div>
            <input
              placeholder="Category"
              value={flt.category}
              onChange={(e) => setFlt((current) => ({ ...current, category: e.target.value }))}
              className="w-full border rounded-md px-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
            />
            <select
              value={flt.active === true ? '1' : flt.active === false ? '0' : flt.active || ''}
              onChange={(e) => setFlt((current) => ({ ...current, active: e.target.value }))}
              className="w-full border rounded-md px-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
            >
              <option value="">All</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
            <select
              value={flt.perPage}
              onChange={(e) => setFlt((current) => ({ ...current, perPage: Number(e.target.value) }))}
              className="w-full border rounded-md px-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
            >
              {[10, 15, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}/page
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button onClick={applyFilters} className="flex-1">
                Apply
              </Button>
              <Button onClick={resetFilters} variant="ghost">
                Reset
              </Button>
            </div>
          </div>
        </Card>

        {/* Content Grid */}
        <div className="space-y-6">
          {/* Benefits Column */}
          <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-3">Benefits</div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {benefits.data.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-6">No benefits found.</div>
              )}
              {benefits.data.map((b) => (
                <div key={b.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {b.name} <span className="text-xs text-gray-500 dark:text-gray-400">({b.code})</span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {b.category || '—'} · {b.start_date || '-'} → {b.end_date || '-'}
                      </div>
                      {b.description && (
                        <div className="text-xs text-gray-700 dark:text-gray-300 mt-2 line-clamp-2">
                          {b.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${b.active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'}`}
                      >
                        {b.active ? 'Active' : 'Inactive'}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        Enrolled: {b.enrollments_count || 0}
                      </span>
                      <button
                        onClick={() => {
                          setEditingBenefit(b);
                          setOpenBenefit(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-xs"
                      >
                        <IconMapper name="Pencil" className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => {
                          setBenefitForEnroll(b);
                          setOpenEnroll(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
                      >
                        <IconMapper name="UserPlus" className="w-3 h-3" /> Enroll
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {benefits && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Page {benefits.current_page} of {benefits.last_page}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!benefits.prev_page_url}
                    onClick={() =>
                      benefits.prev_page_url &&
                      router.visit(benefits.prev_page_url, {
                        preserveState: true,
                        replace: true,
                        preserveScroll: true,
                      })
                    }
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Prev
                  </button>
                  <button
                    disabled={!benefits.next_page_url}
                    onClick={() =>
                      benefits.next_page_url &&
                      router.visit(benefits.next_page_url, {
                        preserveState: true,
                        replace: true,
                        preserveScroll: true,
                      })
                    }
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </Card>

          {/* Enrollments Column */}
          <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 flex items-center justify-between">
              <span>Benefit Enrollments</span>
              <a
                href={safeRoute('hr.benefits.enrollments.export')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-xs"
              >
                <IconMapper name="Download" className="w-3 h-3" /> Export CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Employee</th>
                    <th className="px-3 py-2 font-medium">Benefit</th>
                    <th className="px-3 py-2 text-right font-medium">Amount / value</th>
                    <th className="px-3 py-2 font-medium">Period</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {enrollments.data.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-gray-500 dark:text-gray-400">
                        No benefit enrollments.
                      </td>
                    </tr>
                  ) : (
                    enrollments.data.map((en) => (
                      <tr key={en.id} className="text-gray-700 dark:text-gray-200">
                        <td className="px-3 py-3">
                          <div className="font-medium">{en.employee?.name || 'Employee'}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {en.employee?.is_legacy_guard ? 'Legacy guard' : 'Officer/Manager'}
                            {en.employee?.employee_id ? ` · ${en.employee.employee_id}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3">{en.benefit?.name || 'Benefit'}</td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {en.amount === null ? 'Not specified' : formatCurrencyMWK(en.amount)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          {en.start_date || '-'} → {en.end_date || '-'}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] ${en.status === 'active' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'}`}
                          >
                            {en.status}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            {en.status === 'active' && !en.employee?.is_legacy_guard && (
                              <button
                                onClick={() => setEditingEnrollment(en)}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-gray-100 px-2 py-1 text-xs text-gray-800 dark:bg-gray-800 dark:text-gray-100"
                              >
                                <IconMapper name="Pencil" className="w-3 h-3" /> Edit amount
                              </button>
                            )}
                            {en.status === 'active' && (
                              <button
                                onClick={() => cancelEnrollment(en)}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-rose-600 px-2 py-1 text-xs text-white hover:bg-rose-700"
                              >
                                <IconMapper name="X" className="w-3 h-3" /> Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {enrollments && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Page {enrollments.current_page} of {enrollments.last_page}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!enrollments.prev_page_url}
                    onClick={() =>
                      enrollments.prev_page_url &&
                      router.visit(enrollments.prev_page_url, {
                        preserveState: true,
                        replace: true,
                        preserveScroll: true,
                      })
                    }
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Prev
                  </button>
                  <button
                    disabled={!enrollments.next_page_url}
                    onClick={() =>
                      enrollments.next_page_url &&
                      router.visit(enrollments.next_page_url, {
                        preserveState: true,
                        replace: true,
                        preserveScroll: true,
                      })
                    }
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <BenefitModal open={openBenefit} onClose={() => setOpenBenefit(false)} benefit={editingBenefit} />
        <EnrollModal
          open={openEnroll}
          onClose={() => setOpenEnroll(false)}
          officers={officers}
          benefit={benefitForEnroll}
        />
        <EnrollmentAmountModal
          open={editingEnrollment !== null}
          onClose={() => setEditingEnrollment(null)}
          enrollment={editingEnrollment}
        />
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function BenefitModal({ open, onClose, benefit }: { open: boolean; onClose: () => void; benefit: Benefit | null }) {
  const isEdit = !!benefit;
  const form = useForm<BenefitFormData>({
    name: benefit?.name || '',
    category: benefit?.category || '',
    active: benefit?.active ?? true,
    description: benefit?.description || '',
    start_date: benefit?.start_date || '',
    end_date: benefit?.end_date || '',
  });
  const { setData } = form;
  React.useEffect(() => {
    setData({
      name: benefit?.name || '',
      category: benefit?.category || '',
      active: benefit?.active ?? true,
      description: benefit?.description || '',
      start_date: benefit?.start_date || '',
      end_date: benefit?.end_date || '',
    });
  }, [benefit, setData]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      form.put(safeRoute('hr.benefits.update', { benefit: benefit.id }), { onSuccess: onClose, preserveScroll: true });
    } else {
      form.post(safeRoute('hr.benefits.store'), { onSuccess: onClose, preserveScroll: true });
    }
  };
  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {isEdit ? 'Edit Benefit' : 'New Benefit'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Name</label>
              <input
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.name}
                onChange={(e) => form.setData('name', e.target.value)}
              />
              {form.errors.name && <p className="text-xs text-red-600 mt-1">{form.errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium">Code</label>
              <input
                readOnly
                className="w-full border rounded-md bg-gray-100 p-2 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                value={benefit?.code ?? 'Generated automatically when saved'}
              />
              {!isEdit && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  A unique code is assigned when this benefit is created.
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium">Category</label>
              <input
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.category}
                onChange={(e) => form.setData('category', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Start Date</label>
              <input
                type="date"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.start_date}
                onChange={(e) => form.setData('start_date', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">End Date</label>
              <input
                type="date"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.end_date}
                onChange={(e) => form.setData('end_date', e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.data.active}
                onChange={(e) => form.setData('active', e.target.checked)}
              />
              <span>Active</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium">Description</label>
            <textarea
              rows={4}
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.description}
              onChange={(e) => form.setData('description', e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={form.processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {form.processing ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function EnrollModal({
  open,
  onClose,
  officers,
  benefit,
}: {
  open: boolean;
  onClose: () => void;
  officers: BenefitOfficer[];
  benefit: Benefit | null;
}) {
  const form = useForm<BenefitEnrollmentFormData>({ user_id: '', amount: '', start_date: '' });
  const { setData } = form;
  React.useEffect(() => {
    setData({ user_id: '', amount: '', start_date: '' });
  }, [benefit, setData]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!benefit) return;
    form.post(safeRoute('hr.benefits.enroll', { benefit: benefit.id }), { onSuccess: onClose, preserveScroll: true });
  };
  return (
    <Modal show={open} onClose={onClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Enroll Officer or Manager</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium">Officer or Manager</label>
            <select
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.user_id}
              onChange={(e) => form.setData('user_id', e.target.value)}
              disabled={officers.length === 0}
            >
              <option value="">Select officer or manager…</option>
              {officers.map((officer) => (
                <option key={officer.id} value={officer.id}>
                  {officer.name}
                  {officer.employee_id ? ` (${officer.employee_id})` : ''}
                </option>
              ))}
            </select>
            {form.errors.user_id && <p className="text-xs text-red-600 mt-1">{form.errors.user_id}</p>}
            {officers.length === 0 && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                No active Officers &amp; Managers accounts are available for enrollment.
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium">Amount / value (MWK)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.amount}
              onChange={(e) => form.setData('amount', e.target.value)}
              placeholder="Leave blank if not monetary"
            />
            {form.errors.amount && <p className="text-xs text-red-600 mt-1">{form.errors.amount}</p>}
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              This value is for HR tracking and is not added to payroll.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium">Start Date</label>
            <input
              type="date"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.start_date}
              onChange={(e) => form.setData('start_date', e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={form.processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.processing || officers.length === 0}
              className="px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {form.processing ? 'Saving…' : 'Enroll'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function EnrollmentAmountModal({
  open,
  onClose,
  enrollment,
}: {
  open: boolean;
  onClose: () => void;
  enrollment: BenefitEnrollment | null;
}) {
  const form = useForm<{ amount: string }>({ amount: '' });
  const { setData } = form;
  React.useEffect(() => {
    setData({ amount: enrollment?.amount ?? '' });
  }, [enrollment, setData]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!enrollment) return;
    form.put(safeRoute('hr.benefits.enrollments.update', { enrollment: enrollment.id }), {
      onSuccess: onClose,
      preserveScroll: true,
    });
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Update benefit amount</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
          {enrollment?.employee?.name} · {enrollment?.benefit?.name}
        </p>
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium">Amount / value (MWK)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.amount}
              onChange={(e) => form.setData('amount', e.target.value)}
              placeholder="Leave blank if not monetary"
            />
            {form.errors.amount && <p className="text-xs text-red-600 mt-1">{form.errors.amount}</p>}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            This value is for HR tracking and is not added to payroll.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100"
              disabled={form.processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {form.processing ? 'Saving…' : 'Save amount'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
