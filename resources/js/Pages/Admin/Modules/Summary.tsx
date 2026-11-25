import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import EmptyState from '@/Components/ui/empty-state';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

type Props = PageProps<{
  module: string;
  summary: Record<string, number | string>;
}>;

const labelize = (key: string) => key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function ModuleSummary({ auth, module, summary }: Props) {
  const entries = Object.entries(summary || {});
  const title = `${labelize(module)} — Summary`;

  return (
    <AuthenticatedLayout header={title} user={auth.user}>
      <Head title={title} />
      <PageContainer>
        <PageHeader
          title={title}
          description="Read-only overview of the selected module."
          actions={
            <Link href={safeRoute('admin.modules.index')}>
              <Button variant="outline">
                <IconMapper name="Grid" size={16} className="mr-2" />
                All modules
              </Button>
            </Link>
          }
        />
        {entries.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <EmptyState title="No summary available" description="There is no summary data for this module yet." />
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {entries.map(([key, value]) => (
              <Card key={key}>
                <CardContent className="p-5">
                  <div className="text-sm text-gray-600 dark:text-gray-400">{labelize(key)}</div>
                  <div className="mt-2 break-words text-2xl font-semibold text-gray-900 dark:text-gray-100">
                    {String(value)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
