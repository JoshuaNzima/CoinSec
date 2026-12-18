import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import { formatDistanceToNow } from '@/Components/format';
import { StatusBadge, PriorityBadge, CategoryBadge } from '@/Pages/Client/Partials/ClientStatusBadges';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface Ticket {
  id: number;
  ticket_number: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface ClientSupportProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
  } | null;
  tickets: Ticket[];
}

export default function ClientSupport({ auth, client, tickets }: ClientSupportProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const form = useForm({
    subject: '',
    category: 'general',
    priority: 'medium',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    form.post(safeRoute('client.support.store'), {
      onSuccess: () => {
        form.reset();
        setIsCreateModalOpen(false);
      },
    });
  };

  const stats = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
  };

  if (!client) {
    return (
      <ClientLayout title="Support" user={auth?.user}>
        <Head title="Support" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Your account is not linked to any client.</p>
              </div>
            </div>
          </Card>
        </div>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Support" user={auth?.user}>
      <Head title="Support" />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="Support Center"
          subtitle="Get help and submit support tickets"
          icon="Headphones"
          actions={
            <Button onClick={() => setIsCreateModalOpen(true)} className="bg-red-900 text-white hover:bg-red-800">
              <IconMapper name="Plus" size={16} className="mr-2" />
              New Ticket
            </Button>
          }
        />

        <div className="client-page-content mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-[11px] leading-tight sm:text-sm text-gray-500 dark:text-gray-400">Total Tickets</p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-[11px] leading-tight sm:text-sm text-gray-500 dark:text-gray-400">Open</p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.open}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-[11px] leading-tight sm:text-sm text-gray-500 dark:text-gray-400">Resolved</p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-green-600 dark:text-green-400">{stats.resolved}</p>
            </Card>
          </div>

          {/* Tickets List */}
          {tickets.length === 0 ? (
            <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
              <IconMapper name="Inbox" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">No support tickets yet</p>
              <Button onClick={() => setIsCreateModalOpen(true)} className="bg-red-600 hover:bg-red-700 text-white">
                <IconMapper name="Plus" size={16} className="mr-2" />
                Create Your First Ticket
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {tickets.map((ticket) => (
                <Link key={ticket.id} href={safeRoute('client.support.show', ticket.id)} className="block">
                  <Card className="rounded-2xl border-gray-200/80 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                            {ticket.ticket_number}
                          </span>
                          <StatusBadge status={ticket.status} />
                        </div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-100 text-sm sm:text-base truncate">
                          {ticket.subject}
                        </h3>
                        <div className="flex items-center gap-2 mt-2">
                          <CategoryBadge category={ticket.category} />
                          <PriorityBadge priority={ticket.priority} />
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDistanceToNow(ticket.created_at)}
                        </p>
                        <IconMapper name="ChevronRight" size={16} className="text-gray-400 mt-2 ml-auto" />
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle className="text-gray-900 dark:text-gray-100">New Support Ticket</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <DialogBody className="space-y-4">
              <div>
                <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Subject</label>
                <input
                  type="text"
                  value={form.data.subject}
                  onChange={(e) => form.setData('subject', e.target.value)}
                  placeholder="Brief description of your issue"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                />
                {form.errors.subject && <p className="text-red-500 text-xs mt-1">{form.errors.subject}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Category</label>
                  <select
                    value={form.data.category}
                    onChange={(e) => form.setData('category', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                  >
                    <option value="general">General</option>
                    <option value="technical">Technical</option>
                    <option value="billing">Billing</option>
                    <option value="security">Security</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Priority</label>
                  <select
                    value={form.data.priority}
                    onChange={(e) => form.setData('priority', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Message</label>
                <textarea
                  value={form.data.message}
                  onChange={(e) => form.setData('message', e.target.value)}
                  placeholder="Describe your issue in detail..."
                  rows={5}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm resize-none"
                />
                {form.errors.message && <p className="text-red-500 text-xs mt-1">{form.errors.message}</p>}
              </div>
            </DialogBody>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
                className="dark:border-gray-600 dark:text-gray-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.processing}>
                {form.processing ? 'Creating...' : 'Create Ticket'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </ClientLayout>
  );
}
