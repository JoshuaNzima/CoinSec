import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import type { PageProps } from '@/types';
import PageHero from '@/Components/ui/page-hero';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';

interface PolicyCategoryOption {
  id: number;
  name: string;
  slug: string;
}

interface PolicyListItem {
  id: number;
  title: string;
  slug: string;
  version?: string | null;
  effective_date?: string | null;
  summary?: string | null;
  category?: { name: string } | null;
}

interface PolicyPaginator {
  data: PolicyListItem[];
  current_page: number;
  last_page: number;
  prev_page_url: string | null;
  next_page_url: string | null;
}

interface PolicyFilters {
  q?: string;
  category_id?: string | number | null;
  perPage?: number;
}

interface PolicyFilterState {
  q: string;
  category_id: string | number;
  perPage: number;
}

interface PoliciesIndexPageProps extends PageProps {
  categories?: PolicyCategoryOption[];
  policies?: PolicyPaginator;
  filters?: PolicyFilters;
}

export default function PublicPoliciesIndex() {
  const { categories = [], policies, filters = {} } = usePage<PoliciesIndexPageProps>().props;
  const [flt, setFlt] = React.useState<PolicyFilterState>({
    q: filters.q || '',
    category_id: filters.category_id || '',
    perPage: filters.perPage || 12,
  });
  React.useEffect(() => {
    setFlt({ q: filters.q || '', category_id: filters.category_id || '', perPage: filters.perPage || 12 });
  }, [filters]);
  const apply = () =>
    router.get(
      safeRoute('public.policies.index'),
      { ...flt },
      { preserveState: true, replace: true, preserveScroll: true },
    );
  const reset = () => {
    const base = { q: '', category_id: '', perPage: 12 };
    setFlt(base);
    router.get(safeRoute('public.policies.index'), base, { preserveState: true, replace: true, preserveScroll: true });
  };

  return (
    <PublicLayout title="Policies">
      <Head title="Policies" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Company"
          title="Public policies"
          description="Browse published Coin Security policies and guidance."
        />
        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto max-w-7xl space-y-8 px-5 sm:px-8">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="col-span-2 sm:col-span-3">
                  <input
                    aria-label="Search policies"
                    placeholder="Search policies..."
                    value={flt.q}
                    onChange={(e) => setFlt((s) => ({ ...s, q: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') apply();
                    }}
                    className="w-full rounded-md border p-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </div>
                <select
                  aria-label="Filter by policy category"
                  value={flt.category_id}
                  onChange={(e) => setFlt((s) => ({ ...s, category_id: e.target.value }))}
                  className="w-full rounded-md border p-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  <option value="">All categories</option>
                  {(categories || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Policies per page"
                  value={flt.perPage}
                  onChange={(e) => setFlt((s) => ({ ...s, perPage: Number(e.target.value) }))}
                  className="w-full rounded-md border p-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  {[6, 12, 18, 24].map((n) => (
                    <option key={n} value={n}>
                      {n}/page
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <button
                    onClick={apply}
                    className="w-full rounded-md bg-coin-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
                  >
                    Apply
                  </button>
                  <button
                    onClick={reset}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-800 dark:bg-gray-800 md:grid-cols-2 lg:grid-cols-3">
              {(!policies || (policies.data || []).length === 0) && (
                <div className="bg-white py-8 text-sm text-gray-600 dark:bg-gray-950 dark:text-gray-400">
                  No policies available.
                </div>
              )}
              {(policies?.data || []).map((p) => (
                <Link
                  key={p.id}
                  href={safeRoute('public.policies.show', p.slug)}
                  className="group block bg-white p-5 transition-colors hover:bg-gray-50 dark:bg-gray-950 dark:hover:bg-gray-900 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-950 transition-colors group-hover:text-coin-700 dark:text-gray-100 dark:group-hover:text-coin-300">
                        {p.title}
                      </div>
                      <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                        {p.category?.name || 'Uncategorized'} · {p.version ? `v${p.version} · ` : ''}
                        {p.effective_date || '-'}
                      </div>
                      {p.summary && (
                        <div className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                          {p.summary}
                        </div>
                      )}
                    </div>
                    <IconMapper
                      name="ArrowRight"
                      className="h-4 w-4 text-gray-400 transition-colors group-hover:text-coin-700 dark:group-hover:text-coin-300"
                    />
                  </div>
                </Link>
              ))}
            </div>

            {policies && (
              <div className="mt-4 flex items-center justify-between">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Page {policies.current_page} of {policies.last_page}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!policies.prev_page_url}
                    onClick={() => {
                      if (policies.prev_page_url) {
                        router.visit(policies.prev_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    Prev
                  </button>
                  <button
                    disabled={!policies.next_page_url}
                    onClick={() => {
                      if (policies.next_page_url) {
                        router.visit(policies.next_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </PageContainer>
    </PublicLayout>
  );
}
