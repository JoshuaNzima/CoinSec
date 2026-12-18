import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { StatusBadge, PriorityBadge, CategoryBadge } from '@/Pages/Client/Partials/ClientStatusBadges';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface Reply {
  id: number;
  user_name: string;
  message: string;
  created_at: string;
  payment_proof: { name: string; url: string } | null;
}

interface Ticket {
  id: number;
  ticket_number: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  replies: Reply[];
}

interface ClientSupportDetailProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  ticket: Ticket;
}

const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ClientSupportDetail({ auth, ticket }: ClientSupportDetailProps) {
  const form = useForm({
    message: '',
  });

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    form.post(safeRoute('client.support.reply', ticket.id), {
      onSuccess: () => form.reset(),
    });
  };

  return (
    <ClientLayout title={`Ticket ${ticket.ticket_number}`} user={auth?.user}>
      <Head title={`Ticket ${ticket.ticket_number}`} />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title={ticket.subject}
          subtitle={`${ticket.ticket_number} · ${ticket.category}`}
          icon="Headphones"
          containerClassName="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"
          backLink={
            <Link
              href={safeRoute('client.support')}
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-red-900 dark:text-gray-400 dark:hover:text-red-200"
            >
              <IconMapper name="ArrowLeft" size={16} />
              Back to Support
            </Link>
          }
          actions={<StatusBadge status={ticket.status} />}
        />

        <div className="client-page-content mx-auto max-w-4xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:hidden">
            <h1 className="text-base font-bold text-red-950 dark:text-white">{ticket.subject}</h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ticket.ticket_number} · {ticket.category}
            </p>
          </div>
          {/* Ticket Info */}
          <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-wrap gap-3 mb-4">
              <CategoryBadge category={ticket.category} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 sm:gap-4">
              <div>
                <p className="text-gray-500 dark:text-gray-400">Created</p>
                <p className="text-gray-900 dark:text-gray-100">{formatDateTime(ticket.created_at)}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">Last Updated</p>
                <p className="text-gray-900 dark:text-gray-100">{formatDateTime(ticket.updated_at)}</p>
              </div>
            </div>
          </Card>

          {/* Replies */}
          <div className="space-y-4">
            {ticket.replies.map((reply) => (
              <Card key={reply.id} className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-red-100 dark:bg-red-900/30">
                      <IconMapper name="User" size={16} className="text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{reply.user_name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(reply.created_at)}</p>
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{reply.message}</div>
                {reply.payment_proof && (
                  <a
                    href={reply.payment_proof.url}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-900 hover:bg-red-50 dark:border-gray-600 dark:text-red-200 dark:hover:bg-gray-700"
                  >
                    <IconMapper name="Paperclip" size={16} />
                    Download proof: {reply.payment_proof.name}
                  </a>
                )}
              </Card>
            ))}
          </div>

          {/* Reply Form */}
          {ticket.status !== 'closed' && (
            <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <IconMapper name="Reply" size={18} className="text-red-600 dark:text-red-400" />
                Add Reply
              </h3>
              <form onSubmit={handleReply} className="space-y-4">
                <textarea
                  value={form.data.message}
                  onChange={(e) => form.setData('message', e.target.value)}
                  placeholder="Type your reply..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm resize-none"
                />
                {form.errors.message && <p className="text-red-500 text-xs">{form.errors.message}</p>}
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={form.processing}
                    className="min-h-11 w-full bg-red-800 text-white hover:bg-red-900 sm:w-auto"
                  >
                    <IconMapper name="Send" size={16} className="mr-2" />
                    {form.processing ? 'Sending...' : 'Send Reply'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {ticket.status === 'closed' && (
            <Card className="p-4 sm:p-6 bg-gray-100 dark:bg-gray-800 dark:border-gray-700 text-center">
              <IconMapper name="CheckCircle" size={32} className="mx-auto text-green-500 mb-2" />
              <p className="text-gray-600 dark:text-gray-400">This ticket has been closed</p>
            </Card>
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
