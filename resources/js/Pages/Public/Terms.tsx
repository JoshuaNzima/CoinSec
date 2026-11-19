import React from 'react';
import { Head } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import { openCookieSettings } from '@/Components/Public/consentStorage';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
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
      <PageContainer>
        <PageHeader title={'Terms'} />

        <section className="relative overflow-hidden bg-white pt-28 pb-16">
          <div className="absolute inset-0 bg-grid opacity-20" />
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-coin-accent/20 to-transparent animate-scan-line" />
          </div>
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="inline-block text-xs font-semibold tracking-widest uppercase text-coin-accent bg-coin-accent/10 px-4 py-1.5 rounded-full mb-4">
              Legal
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-coin-text">Terms of Use</h1>
            <p className="mt-4 text-coin-muted">
              These Terms govern your use of the Coin Security website and client portal. Please read them carefully.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-coin-border bg-coin-surface px-3 py-1 text-xs font-medium text-coin-muted">
                <IconMapper name="Tag" size={14} className="text-coin-accent" />
                Version {version}
              </span>
              {updated && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-coin-border bg-coin-surface px-3 py-1 text-xs font-medium text-coin-muted">
                  <IconMapper name="CalendarDays" size={14} className="text-coin-accent" />
                  Last updated {updated}
                </span>
              )}
              <button
                type="button"
                onClick={openCookieSettings}
                className="inline-flex items-center gap-1.5 rounded-full border border-coin-border bg-coin-surface px-3 py-1 text-xs font-medium text-coin-text transition-colors hover:border-coin-accent/40 hover:text-coin-accent"
              >
                <IconMapper name="Cookie" size={14} />
                Manage cookies
              </button>
            </div>
          </div>
        </section>

        <section className="py-12 bg-coin-surface">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            {sections.length === 0 ? (
              <p className="text-coin-muted">Our Terms of Use are being finalised. Please check back shortly.</p>
            ) : (
              <div className="space-y-8 text-coin-muted">
                {sections.map((section) => (
                  <div key={section.heading}>
                    <h2 className="text-xl font-semibold text-coin-text">{section.heading}</h2>
                    <div className="mt-2 space-y-3">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={`${section.heading}-${index}`}>{paragraph}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-12 rounded-xl border border-coin-border bg-coin-card p-5 text-sm text-coin-muted">
              <p>
                Questions about these Terms? Contact us via the{' '}
                <a
                  href={`${safeRoute('public.home')}#intake`}
                  className="font-medium text-coin-accent hover:text-coin-accent-light"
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
