import React from 'react';
import { Head } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import AnimatedSection from '@/Components/Public/AnimatedSection';
import SectionHeading from '@/Components/Public/SectionHeading';
import AnimatedCounter from '@/Components/ui/AnimatedCounter';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { assetUrl } from '@/utils/assetUrl';

const stats = [
  { value: 500, suffix: '+', label: 'Clients Protected' },
  { value: 12, suffix: '+', label: 'Years Experience' },
  { value: 1200, suffix: '+', label: 'Security Personnel' },
  { value: 98, suffix: '%', label: 'Client Retention' },
];

const timeline = [
  { year: '2012', event: 'Coin Security founded in Lilongwe' },
  { year: '2015', event: 'Expanded to Blantyre & Mzuzu' },
  { year: '2019', event: 'Launched off-site CCTV monitoring center' },
  { year: '2023', event: '1,200+ personnel, 500+ clients served' },
];

const values = [
  { title: 'Integrity', description: 'Honesty and transparency in every engagement.' },
  {
    title: 'Excellence',
    description: 'Continuous training and technology investment for the highest service standard.',
  },
  { title: 'Community', description: 'Deeply invested in the safety and prosperity of Malawian communities.' },
  { title: 'Innovation', description: 'AI monitoring, GPS tracking — staying ahead of threats.' },
];

export default function About() {
  return (
    <PublicLayout title="About — Coin Security">
      <Head title="About" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Our company"
          title="Built on trust. Grounded in Malawi."
          description="Professional security services backed by people, process discipline and a customer-first culture."
        />

        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-700 dark:text-coin-300">
                From Lilongwe, for Malawi
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-gray-950 dark:text-gray-100 sm:text-4xl">
                A local partner with a clear standard of care.
              </h2>
              <p className="mt-5 max-w-xl leading-7 text-gray-600 dark:text-gray-300">
                Since 2012, we have combined trained security professionals with live monitoring, modern tools and
                responsive service to help protect people and property.
              </p>
            </div>
            <img
              src={assetUrl('images/compound.png')}
              alt="Coin Security officer and rapid response vehicle"
              className="aspect-[4/3] w-full rounded-lg object-cover"
            />
          </div>
        </section>

        {/* Stats bar */}
        <section className="border-y border-gray-200 bg-gray-50 py-10 dark:border-gray-800 dark:bg-gray-900">
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((s, i) => (
                <AnimatedSection key={s.label} delay={i * 0.08}>
                  <div className="text-center">
                    <div className="text-3xl font-semibold text-coin-700 dark:text-coin-300 md:text-4xl">
                      <AnimatedCounter value={s.value} suffix={s.suffix} duration={2000} />
                    </div>
                    <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">{s.label}</div>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-14 dark:bg-gray-950 sm:py-20">
          <div className="mx-auto max-w-7xl space-y-12 px-5 sm:px-8">
            {/* Values grid */}
            <AnimatedSection>
              <SectionHeading label="Our values" title="What drives us" />
            </AnimatedSection>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {values.map((v, i) => (
                <AnimatedSection key={v.title} delay={i * 0.08}>
                  <div className="h-full rounded-lg border-t-2 border-coin-600 bg-gray-50 p-6 dark:bg-gray-900">
                    <h4 className="mb-2 text-lg font-semibold text-gray-950 dark:text-gray-100">{v.title}</h4>
                    <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{v.description}</p>
                  </div>
                </AnimatedSection>
              ))}
            </div>

            {/* Core pillars */}
            <AnimatedSection delay={0.1}>
              <SectionHeading label="Why choose us" title="Our core pillars" />
            </AnimatedSection>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: 'Shield',
                  title: 'Licensed & Vetted',
                  desc: 'All personnel are licensed, background-checked, and continuously trained.',
                },
                {
                  icon: 'Activity',
                  title: 'Operational Excellence',
                  desc: 'Clear SLAs, post orders, and digital reporting for accountability.',
                },
                {
                  icon: 'Headphones',
                  title: '24/7 Support',
                  desc: 'Always-on support for incidents, escalations, and service updates.',
                },
              ].map((item, i) => (
                <AnimatedSection key={i} delay={i * 0.1}>
                  <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex h-11 w-11 items-center justify-center rounded-md bg-coin-700 text-white dark:bg-coin-600">
                      <IconMapper name={item.icon} className="w-6 h-6" />
                    </div>
                    <div className="mt-4 text-lg font-semibold text-gray-950 dark:text-gray-100">{item.title}</div>
                    <div className="mt-1 text-gray-600 dark:text-gray-300">{item.desc}</div>
                  </div>
                </AnimatedSection>
              ))}
            </div>

            {/* About text */}
            <AnimatedSection delay={0.15}>
              <div className="rounded-lg border-l-4 border-coin-600 bg-gray-50 p-8 dark:bg-gray-900">
                <div className="space-y-4 leading-relaxed text-gray-600 dark:text-gray-300">
                  <p className="text-base">
                    We combine trained security professionals with live monitoring, modern tooling, and data to protect
                    people and property.
                  </p>
                  <p className="text-base">
                    Our operating model emphasizes preventive controls, rapid incident response, and transparent
                    reporting. We adapt to your risk profile and scale services as your needs evolve.
                  </p>
                </div>
              </div>
            </AnimatedSection>

            {/* Timeline */}
            <AnimatedSection delay={0.2}>
              <div className="border-t border-gray-200 pt-8 dark:border-gray-800">
                <h3 className="mb-6 text-lg font-semibold text-gray-950 dark:text-gray-100">Our Journey</h3>
                <div className="max-w-lg mx-auto space-y-0">
                  {timeline.map((item, i) => (
                    <div key={item.year} className="flex gap-4 pb-5 last:pb-0 relative">
                      {i < timeline.length - 1 && (
                        <div className="absolute bottom-0 left-[7px] top-5 w-px bg-coin-200 dark:bg-coin-800" />
                      )}
                      <div className="relative z-10 mt-1 flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border-2 border-coin-600 bg-white dark:bg-gray-950">
                        <div className="h-[5px] w-[5px] rounded-full bg-coin-600" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-coin-700 dark:text-coin-300">{item.year}</span>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{item.event}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </AnimatedSection>
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
