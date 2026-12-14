import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import type { PageProps } from '@/types';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface PolicyFile {
  id: number;
  filename: string;
  url: string;
}

interface PolicyCategory {
  id: number;
  name: string;
  slug: string;
}

interface PolicyDetail {
  id: number;
  title: string;
  slug: string;
  version?: string | null;
  effective_date?: string | null;
  summary?: string | null;
  content?: string | null;
  category?: PolicyCategory | null;
  files?: PolicyFile[];
}

interface PolicyShowPageProps extends PageProps {
  policy?: PolicyDetail;
}

export default function PublicPolicyShow() {
  const { policy } = usePage<PolicyShowPageProps>().props;
  return (
    <PublicLayout title={policy?.title || 'Policy'}>
      <Head title={policy?.title || 'Policy'} />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow={policy?.category?.name || 'Company policy'}
          title={policy?.title || 'Policy'}
          description={policy?.summary || undefined}
        />
        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5 dark:border-gray-800">
              <Link
                href={safeRoute('public.policies.index')}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-coin-700 dark:text-gray-300 dark:hover:text-coin-300"
              >
                <IconMapper name="ArrowLeft" className="h-4 w-4" /> All policies
              </Link>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {policy?.version ? `Version ${policy.version} · ` : ''}
                {policy?.effective_date || 'Date not specified'}
              </div>
            </div>

            <article className="prose prose-sm max-w-none dark:prose-invert sm:prose">
              {policy?.content ? (
                <div dangerouslySetInnerHTML={{ __html: policy.content }} />
              ) : (
                <p>No content provided.</p>
              )}
            </article>

            {(policy?.files || []).length > 0 && (
              <div className="mt-10 border-t border-gray-200 pt-7 dark:border-gray-800">
                <div className="mb-3 text-sm font-semibold text-gray-950 dark:text-gray-100">Attachments</div>
                <div className="space-y-2">
                  {(policy?.files || []).map((f) => (
                    <a
                      key={f.id}
                      href={f.url}
                      target="_blank"
                      className="flex items-center justify-between gap-3 border-b border-gray-200 py-3 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
                    >
                      <div className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
                        <IconMapper name="FileText" className="w-4 h-4" />
                        <span className="truncate">{f.filename}</span>
                      </div>
                      <IconMapper name="ArrowRight" className="w-4 h-4 text-gray-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
