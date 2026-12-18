import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import AnimatedSection from '@/Components/Public/AnimatedSection';
import QuoteModal from '@/Components/Public/QuoteModal';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface Service {
  slug: string;
  title: string;
  icon: string;
  intro: string;
  features: string[];
}

export default function ServicePage({ service }: { service: Service }) {
  const [showQuote, setShowQuote] = useState(false);

  return (
    <PublicLayout title={`${service?.title ?? 'Service'} — Coin Security`}>
      <Head title={service?.title ?? 'Service'} />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Coin Security service"
          title={service?.title ?? 'Security service'}
          description={service?.intro}
          actions={
            <>
              <button
                type="button"
                onClick={() => setShowQuote(true)}
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-coin-900 transition-colors hover:bg-coin-100 dark:text-coin-900"
              >
                <IconMapper name="Phone" className="h-4 w-4" /> Request a quote
              </button>
              <Link
                href={safeRoute('public.services')}
                className="inline-flex items-center gap-2 rounded-md border border-white/40 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <IconMapper name="ArrowLeft" className="h-4 w-4" /> All services
              </Link>
            </>
          }
        />
        <section className="bg-white py-14 dark:bg-gray-950 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <AnimatedSection>
              <div className="mb-9 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-700 dark:text-coin-300">
                  The service
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 dark:text-gray-100">
                  What this includes
                </h2>
              </div>
            </AnimatedSection>
            <div className="grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700 md:grid-cols-2">
              {service.features.map((f, i) => (
                <AnimatedSection key={i} delay={i * 0.06}>
                  <div className="flex min-h-24 items-center gap-5 bg-white px-5 py-6 dark:bg-gray-950 sm:px-7">
                    <span className="text-sm font-semibold tabular-nums text-coin-700 dark:text-coin-300">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{f}</div>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </section>
        <QuoteModal show={showQuote} onClose={() => setShowQuote(false)} subjectPrefix={service?.title} />
      </PageContainer>
    </PublicLayout>
  );
}
