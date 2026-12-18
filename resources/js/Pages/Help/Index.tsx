import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { PageContainer } from '@/Components/ui/page-container';
import PageHero from '@/Components/ui/page-hero';
import { safeRoute } from '@/utils/route';

type Article = {
  id: number;
  title: string;
  slug: string;
  category: string;
  view_count: number;
};

type Props = {
  articles: {
    data: Article[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    meta: {
      links?: Array<{ url: string | null; label: string; active: boolean }>;
      last_page?: number;
      current_page?: number;
    };
  };
  categories: Record<string, string>;
  popularArticles: Article[];
  filters: { search: string; category: string };
  isAuthenticated: boolean;
  userRole?: string | null;
};

export default function HelpIndex({
  articles,
  categories,
  popularArticles,
  filters,
  isAuthenticated,
  userRole,
}: Props) {
  const [search, setSearch] = useState(filters.search || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.category || '');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.get(safeRoute('help.index'), { search, category: selectedCategory }, { preserveState: true });
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    router.get(safeRoute('help.index'), { search, category }, { preserveState: true });
  };

  const content = (
    <PageContainer className={isAuthenticated ? '' : 'mx-auto max-w-7xl px-5 sm:px-8'}>
      <PageHero
        eyebrow="Help Center"
        title="How can we help you?"
        description="Search our knowledge base or browse the articles below."
        actions={
          <Button variant="secondary" asChild>
            <Link href={isAuthenticated ? safeRoute('dashboard') : safeRoute('public.home')}>
              <IconMapper name="ArrowLeft" size={16} className="mr-2" />
              Back to {isAuthenticated ? 'Dashboard' : 'Home'}
            </Link>
          </Button>
        }
      />

      <Card className="p-4 sm:p-6">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help articles..."
            aria-label="Search help articles"
          />
          <Button type="submit">
            <IconMapper name="Search" size={16} className="mr-2" />
            Search
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="space-y-4 lg:col-span-1">
          {/* Categories */}
          <Card className="p-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 text-sm">Categories</h3>
            <div className="space-y-1">
              <button
                onClick={() => handleCategoryChange('')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedCategory === ''
                    ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                All Articles
              </button>
              {Object.entries(categories).map(([key, name]) => (
                <button
                  key={key}
                  onClick={() => handleCategoryChange(key)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedCategory === key
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </Card>

          {/* Popular Articles */}
          {popularArticles.length > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 text-sm">Popular Articles</h3>
              <div className="space-y-2">
                {popularArticles.map((article) => (
                  <Link
                    key={article.id}
                    href={safeRoute('help.show', article.slug)}
                    className="block text-sm text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    {article.title}
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Articles Grid */}
        <div className="lg:col-span-3">
          {filters.search && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Showing results for "{filters.search}"</p>
          )}

          {articles.data.length === 0 ? (
            <Card className="p-8 text-center">
              <IconMapper name="FileQuestion" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">No articles found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Try a different search term or browse categories
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {articles.data.map((article) => (
                <Link key={article.id} href={safeRoute('help.show', article.slug)} className="block">
                  <Card className="h-full p-4 transition-all hover:border-coin-300 hover:shadow-lg dark:hover:border-coin-700">
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 rounded-md bg-coin-100 p-2 dark:bg-coin-900/40">
                        <IconMapper name="FileText" size={20} className="text-coin-700 dark:text-coin-300" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-1 truncate">{article.title}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {categories[article.category] || article.category}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{article.view_count} views</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {(articles.meta?.last_page ?? 1) > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {articles.meta.links?.map((link, i) => (
                <button
                  key={i}
                  onClick={() => link.url && router.get(link.url)}
                  disabled={!link.url}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    link.active
                      ? 'bg-coin-700 text-white dark:bg-coin-600'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  } disabled:opacity-50`}
                  dangerouslySetInnerHTML={{ __html: link.label }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );

  return isAuthenticated ? (
    <AuthenticatedLayout header="Help Center">
      <Head title="Help Center" />
      {content}
    </AuthenticatedLayout>
  ) : (
    <PublicLayout title="Help Center">{content}</PublicLayout>
  );
}
