import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

const frontDeskFieldClassName =
  'w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 focus:border-red-500 focus:ring-1 focus:ring-red-500';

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

  const [status, setStatus] = useState(filters.status || '');
  const [priority, setPriority] = useState(filters.priority || '');
  const [search, setSearch] = useState(filters.search || '');

  const applyFilters = () =>
    router.get(safeRoute('admin.front-desk.tickets.index'), { status, priority, search }, { preserveState: true });

  return (
    <AuthenticatedLayout header="Tickets">
      <Head title="Tickets" />
      <PageContainer>
        <PageHeader title={'Tickets'} />
        <div className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-red-900 dark:text-gray-100">Tickets</h1>
                <p className="text-sm text-red-800/80 dark:text-gray-400 mt-1">
                  Manage front-desk tickets and assignments.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                >
                  New Ticket
                </button>
                <Link
                  href={safeRoute('admin.front-desk')}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 text-red-800 dark:text-gray-100 border border-red-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-gray-700"
                >
                  Front Desk
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title or number"
                  className={frontDeskFieldClassName}
                />
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={frontDeskFieldClassName}>
                  <option value="">All Status</option>
                  {(options?.statuses || []).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={frontDeskFieldClassName}
                >
                  <option value="">All Priority</option>
                  {(options?.priorities || []).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <div className="md:col-span-2 flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={applyFilters}
                    className="w-full sm:w-auto px-4 py-2 bg-red-600 text-white rounded focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                  >
                    Apply
                  </button>
                  <button
                    onClick={() => {
                      setStatus('');
                      setPriority('');
                      setSearch('');
                      router.get(safeRoute('admin.front-desk.tickets.index'));
                    }}
                    className="w-full sm:w-auto px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-[980px] w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
                    <tr>
                      <th className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        #
                      </th>
                      <th className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        Title
                      </th>
                      <th className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        Category
                      </th>
                      <th className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        Priority
                      </th>
                      <th className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        Status
                      </th>
                      <th className="px-3 sm:px-4 py-2 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {tickets?.data?.length ? (
                      tickets.data.map((t) => (
                        <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="px-4 py-2 text-gray-900 dark:text-gray-100">{t.ticket_number || t.id}</td>
                          <td className="px-4 py-2 text-gray-700 dark:text-gray-300">{t.title}</td>
                          <td className="px-4 py-2 text-gray-700 dark:text-gray-300">{t.category}</td>
                          <td className="px-4 py-2">
                            <span className={`px-2 py-1 rounded text-xs ${ticketPriorityBadgeClassName(t.priority)}`}>
                              {t.priority}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-gray-700 dark:text-gray-300">{t.status}</td>
                          <td className="px-4 py-2 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => {
                                  setSelected(t);
                                  setEditOpen(true);
                                }}
                                className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm('Delete ticket?'))
                                    router.delete(safeRoute('admin.front-desk.tickets.destroy', t.id));
                                }}
                                className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">
                          No tickets yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {(tickets?.last_page ?? 1) > 1 && (
                <div className="bg-gray-50 dark:bg-gray-950 px-4 py-3 flex flex-wrap justify-center gap-2 border-t border-gray-200 dark:border-gray-800">
                  {(tickets?.links ?? []).map((link, idx) => (
                    <Link
                      key={idx}
                      href={link.url || '#'}
                      className={`px-3 py-1 rounded text-xs ${link.active ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                      dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                  ))}
                </div>
              )}
            </div>

            <TicketModal
              open={createOpen}
              onClose={() => setCreateOpen(false)}
              categories={options?.categories || []}
              priorities={options?.priorities || []}
              statuses={options?.statuses || []}
              users={options?.users || []}
            />
            {selected && (
              <TicketModal
                open={editOpen}
                onClose={() => {
                  setEditOpen(false);
                  setSelected(null);
                }}
                categories={options?.categories || []}
                priorities={options?.priorities || []}
                statuses={options?.statuses || []}
                users={options?.users || []}
                ticket={selected}
              />
            )}
          </div>
        </div>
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
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {ticket ? 'Edit Ticket' : 'New Ticket'}
        </h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
            <input
              className={frontDeskFieldClassName}
              value={data.title}
              onChange={(e) => setData('title', e.target.value)}
            />
            {errors.title && <p className="text-sm text-red-600">{errors.title}</p>}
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
          <div className="sm:col-span-2 flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
