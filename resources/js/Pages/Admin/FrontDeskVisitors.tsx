import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

const frontDeskFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-500 dark:focus:ring-coin-500';

const visitorStatusBadgeClassName = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('in') || s.includes('checked_in')) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200';
  }
  if (s.includes('out') || s.includes('checked_out')) {
    return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  }
  return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200';
};

interface Visitor {
  id: number;
  name: string;
  company?: string | null;
  purpose?: string | null;
  contact_person?: string | null;
  badge_number?: string | null;
  status: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
}
interface Paginated<T> {
  data: T[];
  last_page: number;
  links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
  visitors?: Paginated<Visitor>;
  filters?: { status?: string; search?: string };
  options?: { statuses: string[] };
}

export default function FrontDeskVisitors({
  visitors,
  filters = {},
  options = { statuses: ['checked_in', 'checked_out'] },
}: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Visitor | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Visitor | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [status, setStatus] = useState(filters.status || '');
  const [search, setSearch] = useState(filters.search || '');

  const applyFilters = () =>
    router.get(safeRoute('admin.front-desk.visitors.index'), { status, search }, { preserveState: true });

  const resetFilters = () => {
    setStatus('');
    setSearch('');
    router.get(safeRoute('admin.front-desk.visitors.index'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.front-desk.visitors.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const hasFilters = Boolean(filters.search || filters.status);

  return (
    <AuthenticatedLayout header="Visitors">
      <Head title="Visitors" />
      <PageContainer>
        <PageHeader
          title="Visitors"
          description="Keep a clear, current record of visitor arrivals, badges and departures."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New visitor
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.front-desk')}>Front desk</Link>
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:items-end">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="visitor-search">Search visitors</Label>
                <Input
                  id="visitor-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Name, company or badge number"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="visitor-status">Visit status</Label>
                <Select value={status || '__all__'} onValueChange={(value) => setStatus(value === '__all__' ? '' : value)}>
                  <SelectTrigger id="visitor-status" />
                  <SelectContent>
                    <SelectItem value="__all__">All statuses</SelectItem>
                    {options.statuses.map((item) => (
                      <SelectItem key={item} value={item}>{item}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row xl:justify-end">
                <Button type="button" onClick={applyFilters}>Apply filters</Button>
                <Button type="button" variant="outline" onClick={resetFilters} disabled={!hasFilters}>Reset</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="Users" size={20} className="text-coin-500 dark:text-coin-300" />
                  Visitor register
                </CardTitle>
                <CardDescription>Review arrivals, check-in status and departures.</CardDescription>
              </div>
              <Badge variant="secondary">{visitors?.data?.length ?? 0} shown</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!visitors?.data?.length ? (
              <EmptyState
                className="m-4"
                title={hasFilters ? 'No visitors match these filters' : 'No visitors recorded yet'}
                description={
                  hasFilters
                    ? 'Adjust or reset the filters to see more visitor records.'
                    : 'New arrivals will appear here with their check-in status and badge details.'
                }
                icon={<IconMapper name="Users" size={28} />}
                action={
                  hasFilters ? (
                    <Button type="button" variant="outline" onClick={resetFilters}>Reset filters</Button>
                  ) : (
                    <Button type="button" onClick={() => setCreateOpen(true)}>Register visitor</Button>
                  )
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-[760px] w-full text-sm">
                  <thead className="border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Badge</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Visitor</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Company</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Visit time</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {visitors.data.map((v) => (
                      <tr key={v.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{v.badge_number || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="block font-medium text-gray-900 dark:text-gray-100">{v.name}</span>
                          {v.contact_person ? <span className="block text-xs text-gray-500 dark:text-gray-400">Host: {v.contact_person}</span> : null}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{v.company || '—'}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={visitorStatusBadgeClassName(v.status)}>{v.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          <span className="block">{v.check_in_at || '—'}</span>
                          {v.check_out_at ? <span className="block text-xs text-gray-500 dark:text-gray-400">Departed {v.check_out_at}</span> : null}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <Button type="button" variant="ghost" size="sm" onClick={() => { setSelected(v); setEditOpen(true); }}>Edit</Button>
                            <Button type="button" variant="ghost" size="sm" className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300" onClick={() => setPendingDelete(v)}>Delete</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
          <CardContent className="border-t border-gray-200 bg-gray-50 py-3 dark:border-gray-800 dark:bg-gray-950">
              {(visitors?.last_page ?? 1) > 1 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {(visitors?.links ?? []).map((link, idx) => (
                    <Link
                      key={idx}
                      href={link.url || '#'}
                      className={`rounded-md px-3 py-1.5 text-xs ${link.active ? 'bg-coin-700 text-white dark:bg-coin-600' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'}`}
                      dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                  ))}
                </div>
              )}
          </CardContent>
        </Card>

        <VisitorModal open={createOpen} onClose={() => setCreateOpen(false)} statuses={options.statuses} />
        {selected ? (
          <VisitorModal open={editOpen} onClose={() => { setEditOpen(false); setSelected(null); }} statuses={options.statuses} visitor={selected} />
        ) : null}

        <ConfirmDialog
          open={pendingDelete !== null}
          onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
          title={`Delete visitor ${pendingDelete?.name ?? ''}?`}
          description="This removes the visitor record from the front-desk register. This action cannot be undone."
          confirmLabel="Delete visitor"
          processing={deleteBusy}
          onConfirm={confirmDelete}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function VisitorModal({
  open,
  onClose,
  statuses,
  visitor,
}: {
  open: boolean;
  onClose: () => void;
  statuses: string[];
  visitor?: Visitor;
}) {
  const { data, setData, post, put, processing, errors, reset } = useForm<{
    name: string;
    company: string;
    purpose: string;
    contact_person: string;
    badge_number: string;
    status: string;
  }>({
    name: visitor?.name || '',
    company: visitor?.company || '',
    purpose: visitor?.purpose || '',
    contact_person: visitor?.contact_person || '',
    badge_number: visitor?.badge_number || '',
    status: visitor?.status || statuses[0] || 'checked_in',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (visitor) {
      put(safeRoute('admin.front-desk.visitors.update', visitor.id), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    } else {
      post(safeRoute('admin.front-desk.visitors.store'), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    }
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle>{visitor ? 'Edit visitor' : 'New visitor'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit}>
          <DialogBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input
              className={frontDeskFieldClassName}
              value={data.name}
              onChange={(e) => setData('name', e.target.value)}
            />
            {errors.name && <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Company</label>
            <input
              className={frontDeskFieldClassName}
              value={data.company}
              onChange={(e) => setData('company', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Person</label>
            <input
              className={frontDeskFieldClassName}
              value={data.contact_person}
              onChange={(e) => setData('contact_person', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Badge Number</label>
            <input
              className={frontDeskFieldClassName}
              value={data.badge_number}
              onChange={(e) => setData('badge_number', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              className={frontDeskFieldClassName}
              value={data.status}
              onChange={(e) => setData('status', e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Purpose</label>
            <textarea
              className={frontDeskFieldClassName}
              rows={3}
              value={data.purpose}
              onChange={(e) => setData('purpose', e.target.value)}
            />
          </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={processing}>Cancel</Button>
            <Button type="submit" disabled={processing}>{processing ? 'Saving…' : visitor ? 'Save changes' : 'Register visitor'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
