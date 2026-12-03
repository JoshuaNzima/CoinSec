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

const ticketPriorityBadgeClassName = (priority: string) => {
  const p = (priority || '').toLowerCase();
  if (p.includes('urgent') || p.includes('high')) {
    return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
  }
  if (p.includes('normal') || p.includes('medium')) {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200';
  }
  return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
};

interface Ticket {
  id: number;
  ticket_number?: string | null;
  title: string;
  category: string;
  priority: string;
  status: string;
  assigned_to?: number | null;
  description?: string | null;
}
interface Paginated<T> {
  data: T[];
  last_page: number;
  links: { url: string | null; label: string; active: boolean }[];
}
interface UserOpt {
  id: number;
  name: string;
}

interface Props {
  tickets?: Paginated<Ticket>;
  filters?: { status?: string; priority?: string; search?: string };
  options?: { statuses: string[]; priorities: string[]; categories: string[]; users: UserOpt[] };
}

export default function FrontDeskTickets({ tickets, filters = {}, options }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Ticket | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [status, setStatus] = useState(filters.status || '');
  const [priority, setPriority] = useState(filters.priority || '');
  const [search, setSearch] = useState(filters.search || '');

  const applyFilters = () =>
    router.get(safeRoute('admin.front-desk.tickets.index'), { status, priority, search }, { preserveState: true });

  const resetFilters = () => {
    setStatus('');
    setPriority('');
    setSearch('');
    router.get(safeRoute('admin.front-desk.tickets.index'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.front-desk.tickets.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const hasFilters = Boolean(filters.search || filters.status || filters.priority);

  return (
    <AuthenticatedLayout header="Tickets">
      <Head title="Tickets" />
      <PageContainer>
        <PageHeader
          title="Tickets"
          description="Manage service requests, priorities and ownership from one queue."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New ticket
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.front-desk')}>Front desk</Link>
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5 xl:items-end">
              <div className="space-y-1.5 xl:col-span-2">
                <Label htmlFor="ticket-search">Search tickets</Label>
                <Input
                  id="ticket-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Title or ticket number"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ticket-status">Status</Label>
                <Select value={status || '__all__'} onValueChange={(value) => setStatus(value === '__all__' ? '' : value)}>
                  <SelectTrigger id="ticket-status" />
                  <SelectContent>
                    <SelectItem value="__all__">All statuses</SelectItem>
                    {(options?.statuses || []).map((item) => (
                      <SelectItem key={item} value={item}>{item}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ticket-priority">Priority</Label>
                <Select
                  value={priority || '__all__'}
                  onValueChange={(value) => setPriority(value === '__all__' ? '' : value)}
                >
                  <SelectTrigger id="ticket-priority" />
                  <SelectContent>
                    <SelectItem value="__all__">All priorities</SelectItem>
                    {(options?.priorities || []).map((item) => (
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
                  <IconMapper name="Ticket" size={20} className="text-coin-500 dark:text-coin-300" />
                  Ticket queue
                </CardTitle>
                <CardDescription>Review and update requests in the current result set.</CardDescription>
              </div>
              <Badge variant="secondary">{tickets?.data?.length ?? 0} shown</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!tickets?.data?.length ? (
              <EmptyState
                className="m-4"
                title={hasFilters ? 'No tickets match these filters' : 'No tickets yet'}
                description={
                  hasFilters
                    ? 'Adjust or reset the filters to see more tickets.'
                    : 'New service requests will appear here for triage and assignment.'
                }
                icon={<IconMapper name="Ticket" size={28} />}
                action={
                  hasFilters ? (
                    <Button type="button" variant="outline" onClick={resetFilters}>Reset filters</Button>
                  ) : (
                    <Button type="button" onClick={() => setCreateOpen(true)}>New ticket</Button>
                  )
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-[760px] w-full text-sm">
                  <thead className="border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Ticket</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Priority</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {tickets.data.map((t) => (
                      <tr key={t.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.ticket_number || t.id}</td>
                        <td className="px-4 py-3">
                          <span className="block max-w-sm truncate font-medium text-gray-900 dark:text-gray-100">{t.title}</span>
                          {t.description ? <span className="block max-w-sm truncate text-xs text-gray-500 dark:text-gray-400">{t.description}</span> : null}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{t.category}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={ticketPriorityBadgeClassName(t.priority)}>{t.priority}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary">{t.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <Button type="button" variant="ghost" size="sm" onClick={() => { setSelected(t); setEditOpen(true); }}>Edit</Button>
                            <Button type="button" variant="ghost" size="sm" className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300" onClick={() => setPendingDelete(t)}>Delete</Button>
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
              {(tickets?.last_page ?? 1) > 1 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {(tickets?.links ?? []).map((link, idx) => (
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

        <TicketModal open={createOpen} onClose={() => setCreateOpen(false)} categories={options?.categories || []} priorities={options?.priorities || []} statuses={options?.statuses || []} users={options?.users || []} />
        {selected ? (
          <TicketModal open={editOpen} onClose={() => { setEditOpen(false); setSelected(null); }} categories={options?.categories || []} priorities={options?.priorities || []} statuses={options?.statuses || []} users={options?.users || []} ticket={selected} />
        ) : null}

        <ConfirmDialog
          open={pendingDelete !== null}
          onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
          title={`Delete ticket ${pendingDelete?.ticket_number || pendingDelete?.id || ''}?`}
          description="This removes the ticket from the front-desk queue. This action cannot be undone."
          confirmLabel="Delete ticket"
          processing={deleteBusy}
          onConfirm={confirmDelete}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function TicketModal({
  open,
  onClose,
  categories,
  priorities,
  statuses,
  users,
  ticket,
}: {
  open: boolean;
  onClose: () => void;
  categories: string[];
  priorities: string[];
  statuses: string[];
  users: UserOpt[];
  ticket?: Ticket;
}) {
  const { data, setData, post, put, processing, errors, reset } = useForm<{
    title: string;
    category: string;
    priority: string;
    status: string;
    assigned_to: number | '';
    description: string;
  }>({
    title: ticket?.title || '',
    category: ticket?.category || categories[0] || 'request',
    priority: ticket?.priority || priorities[0] || 'low',
    status: ticket?.status || statuses[0] || 'open',
    assigned_to: ticket?.assigned_to ?? '',
    description: ticket?.description || '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ticket) {
      put(safeRoute('admin.front-desk.tickets.update', ticket.id), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    } else {
      post(safeRoute('admin.front-desk.tickets.store'), {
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
          <DialogTitle>{ticket ? 'Edit ticket' : 'New ticket'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit}>
          <DialogBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
            <input
              className={frontDeskFieldClassName}
              value={data.title}
              onChange={(e) => setData('title', e.target.value)}
            />
            {errors.title && <p className="text-sm text-red-600 dark:text-red-400">{errors.title}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
            <select
              className={frontDeskFieldClassName}
              value={data.category}
              onChange={(e) => setData('category', e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
            <select
              className={frontDeskFieldClassName}
              value={data.priority}
              onChange={(e) => setData('priority', e.target.value)}
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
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
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assigned to</label>
            <select
              className={frontDeskFieldClassName}
              value={data.assigned_to}
              onChange={(e) => setData('assigned_to', e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea
              className={frontDeskFieldClassName}
              rows={4}
              value={data.description}
              onChange={(e) => setData('description', e.target.value)}
            />
          </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={processing}>Cancel</Button>
            <Button type="submit" disabled={processing}>{processing ? 'Saving…' : ticket ? 'Save changes' : 'Create ticket'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
