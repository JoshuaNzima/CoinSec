import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import AnimatedSection from '@/Components/Public/AnimatedSection';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface Service {
  slug: string;
  title: string;
  icon: string;
  summary: string;
  features?: string[];
}

export default function ServicesIndex({ services = [] as Service[] }: { services: Service[] }) {
  return (
    <PublicLayout title="Services — Coin Security">
      <Head title="Services" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Services"
          title="Security solutions shaped around you."
          description="Physical security and technology services, designed around your people, property and risk profile."
          actions={
            <Link
              href={`${safeRoute('public.home')}#intake`}
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-coin-900 transition-colors hover:bg-coin-100 dark:text-coin-900"
            >
              Discuss your requirements
            </Link>
          }
        />
        <section className="bg-gray-50 py-14 dark:bg-gray-900 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700 md:grid-cols-2 lg:grid-cols-3">
              {services.map((s, i) => (
                <AnimatedSection key={s.slug} delay={i * 0.07}>
                  <Link
                    href={safeRoute('public.services.show', s.slug)}
                    className="group block h-full bg-white p-7 transition-colors hover:bg-gray-50 dark:bg-gray-950 dark:hover:bg-gray-900 sm:p-8"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-md bg-coin-700 text-white dark:bg-coin-600">
                      <IconMapper name={s.icon} className="h-5 w-5" />
                    </div>
                    <h2 className="mt-5 text-lg font-semibold text-gray-950 transition-colors group-hover:text-coin-700 dark:text-gray-100 dark:group-hover:text-coin-300">
                      {s.title}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">{s.summary}</p>
                    {s.features?.length ? (
                      <ul className="mt-5 space-y-2 border-t border-gray-200 pt-4 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-300">
                        {s.features.slice(0, 3).map((f, fi) => (
                          <li key={fi} className="flex gap-2">
                            <span className="text-coin-700 dark:text-coin-300">/</span>
                            {f}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-coin-700 transition-colors group-hover:text-coin-600 dark:text-coin-300 dark:group-hover:text-coin-100">
                      Learn more <IconMapper name="ArrowRight" className="h-4 w-4" />
                    </div>
                  </Link>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
