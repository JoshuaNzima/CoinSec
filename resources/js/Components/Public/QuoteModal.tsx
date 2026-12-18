import React from 'react';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Send } from 'lucide-react';

interface Props {
  show: boolean;
  onClose: () => void;
  /** Optional prefix for the subject, e.g. service name */
  subjectPrefix?: string;
}

export default function QuoteModal({ show, onClose, subjectPrefix }: Props) {
  const { data, setData, post, processing, reset, errors } = useForm({
    name: '',
    email: '',
    subject: subjectPrefix ? `Quote Request — ${subjectPrefix}` : 'Request a Quote',
    message: '',
    website: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(route('public.contact.store'), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Dialog open={show} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>Request a quote</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col">
          {/* Honeypot */}
          <input
            type="text"
            name="website"
            value={data.website}
            onChange={(e) => setData('website', e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name *</label>
                <input
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
                />
                {errors.name && <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.name}</div>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Email *</label>
                <input
                  type="email"
                  value={data.email}
                  onChange={(e) => setData('email', e.target.value)}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
                />
                {errors.email && <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.email}</div>}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Subject *</label>
              <input
                value={data.subject}
                onChange={(e) => setData('subject', e.target.value)}
                required
                className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Message *</label>
              <textarea
                value={data.message}
                onChange={(e) => setData('message', e.target.value)}
                required
                className="min-h-[120px] w-full resize-y rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <button
              type="submit"
              disabled={processing}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-coin-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-coin-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
