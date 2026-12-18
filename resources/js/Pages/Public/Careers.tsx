import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface Job {
  id: number;
  title: string;
  location: string;
  type: string;
}

export default function Careers({ jobs = [] as Job[] }: { jobs: Job[] }) {
  const [selected, setSelected] = useState<Job | null>(null);
  const { data, setData, post, processing, reset, errors } = useForm({
    candidate_name: '',
    email: '',
    phone: '',
    notes: '',
    resume: null as File | null,
    website: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    post(safeRoute('public.careers.apply', selected.id), {
      forceFormData: true,
      onSuccess: () => {
        reset();
        setSelected(null);
      },
    });
  };

  return (
    <PublicLayout title="Careers — Coin Security">
      <Head title="Careers" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Careers"
          title="Make a difference in the communities we protect."
          description="Build your career with a team committed to professionalism, service and safety across Malawi."
          actions={
            <a
              href="mailto:info@coinsecuritymw.com"
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-coin-900 transition-colors hover:bg-coin-100 dark:text-coin-900"
            >
              Ask about working with us
            </a>
          }
        />
        <section className="bg-gray-50 py-12 dark:bg-gray-900 sm:py-16">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            {jobs.length === 0 && (
              <div className="border-y border-gray-200 py-12 text-center text-gray-600 dark:border-gray-800 dark:text-gray-300">
                <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">No open positions right now</h2>
                <p className="mt-2">Check back soon for new opportunities.</p>
              </div>
            )}
            <div className="divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
              {jobs.map((job) => (
                <article
                  key={job.id}
                  className="flex flex-col justify-between gap-5 bg-gray-50 py-6 dark:bg-gray-900 sm:flex-row sm:items-center"
                >
                  <div>
                    <h2 className="text-lg font-semibold text-gray-950 dark:text-gray-100">{job.title}</h2>
                    <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {job.location} • {job.type}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelected(job)}
                    className="inline-flex items-center gap-2 self-start rounded-md bg-coin-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500 sm:self-auto"
                  >
                    <IconMapper name="FileText" className="h-4 w-4" /> Apply
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
        <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent size="xl">
            <DialogHeader>
              <DialogTitle>Apply — {selected?.title}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="flex flex-col">
              <DialogBody className="space-y-4">
                <input
                  type="text"
                  name="website"
                  value={data.website}
                  onChange={(e) => setData('website', e.target.value)}
                  className="hidden"
                />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Full Name *
                    </label>
                    <input
                      value={data.candidate_name}
                      onChange={(e) => setData('candidate_name', e.target.value)}
                      required
                      className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
                    />
                    {errors.candidate_name && (
                      <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.candidate_name}</div>
                    )}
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
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                  <input
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
                  />
                  {errors.phone && <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.phone}</div>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Resume (PDF/DOC/DOCX, max 5MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setData('resume', e.currentTarget.files?.[0] ?? null)}
                    className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-coin-100 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-coin-800 hover:file:bg-coin-200 dark:text-gray-300 dark:file:bg-coin-900 dark:file:text-coin-100 dark:hover:file:bg-coin-800"
                  />
                  {errors.resume && <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.resume}</div>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
                  <textarea
                    value={data.notes}
                    onChange={(e) => setData('notes', e.target.value)}
                    className="min-h-[120px] w-full resize-y rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500"
                  />
                  {errors.notes && <div className="mt-1 text-sm text-red-700 dark:text-red-300">{errors.notes}</div>}
                </div>
              </DialogBody>
              <DialogFooter>
                <button
                  type="submit"
                  disabled={processing}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-coin-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-coin-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-coin-600 dark:hover:bg-coin-500"
                >
                  <IconMapper name="Send" className="h-5 w-5" /> Submit
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </PageContainer>
    </PublicLayout>
  );
}
