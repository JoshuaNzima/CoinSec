import React from 'react';
import { Head } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import { openCookieSettings } from '@/Components/Public/consentStorage';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface TermsSection {
  heading: string;
  paragraphs: string[];
}

interface Props {
  version: string;
  updated_at: string | null;
  sections: TermsSection[];
}

function formatUpdatedAt(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Terms({ version, updated_at, sections }: Props) {
  const updated = formatUpdatedAt(updated_at);

  return (
    <PublicLayout title="Terms of Use — Coin Security">
      <Head title="Terms of Use" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Legal"
          title="Terms of use"
          description="The terms that govern your use of the Coin Security website and client portal."
          actions={
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-coin-100">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/30 px-3 py-2">
                <IconMapper name="Tag" size={14} className="text-coin-300" />
                Version {version}
              </span>
              {updated && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/30 px-3 py-2">
                  <IconMapper name="CalendarDays" size={14} className="text-coin-300" />
                  Last updated {updated}
                </span>
              )}
              <button
                type="button"
                onClick={openCookieSettings}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/30 px-3 py-2 text-white transition-colors hover:bg-white/10"
              >
                <IconMapper name="Cookie" size={14} />
                Manage cookies
              </button>
            </div>
          }
        />

        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            {sections.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-300">
                Our Terms of Use are being finalised. Please check back shortly.
              </p>
            ) : (
              <div className="divide-y divide-gray-200 text-gray-600 dark:divide-gray-800 dark:text-gray-300">
                {sections.map((section) => (
                  <article key={section.heading} className="py-7 first:pt-0">
                    <h2 className="text-xl font-semibold text-gray-950 dark:text-gray-100">{section.heading}</h2>
                    <div className="mt-3 space-y-3 leading-7">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={`${section.heading}-${index}`}>{paragraph}</p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="mt-10 rounded-lg border-l-4 border-coin-600 bg-gray-50 p-5 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
              <p>
                Questions about these Terms? Contact us via the{' '}
                <a
                  href={`${safeRoute('public.home')}#intake`}
                  className="font-medium text-coin-700 underline underline-offset-4 hover:text-coin-600 dark:text-coin-300 dark:hover:text-coin-100"
                >
                  contact form
                </a>{' '}
                and our team will be happy to help.
              </p>
            </div>
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
