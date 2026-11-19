import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import FlagDetailsCard from './components/FlagDetailsCard';
import FlagReviewCard from './components/FlagReviewCard';
import { flagRoutes } from './flagRoutes';
import type { FlagShowPageProps } from './flagTypes';

// ===================================================================
// Flag detail (master Wave 3.1, Control Room cluster)
// ===================================================================
// The detail page is now two components over one typed prop. The old body read
// its props through an inline `React.FC<{ flag: FlagShowFlag; canReview?: boolean }>`
// and resolved four raw `route` calls inline; the shell reads
// `usePage<FlagShowPageProps>()` and the two cards own the rest. The
// unreferenced `ReviewFlagModal.tsx`, whose review half this shares, is deleted.
// ===================================================================

export default function FlagShow() {
  const { auth, flag, canReview } = usePage<FlagShowPageProps>().props;

  return (
    <AuthenticatedLayout header={`Flag #${flag.id}`} user={auth.user}>
      <Head title={`Flag #${flag.id}`} />

      <PageContainer>
        <PageHeader
          title={`Flag #${flag.id}`}
          description="Full detail and review actions for this flag."
          actions={
            <Link href={flagRoutes.index()}>
              <Button variant="outline" className="gap-1">
                <IconMapper name="ArrowLeft" size={16} />
                Back to flags
              </Button>
            </Link>
          }
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <FlagDetailsCard flag={flag} />
          </div>

          {canReview && (
            <div className="xl:col-span-1">
              <FlagReviewCard flag={flag} />
            </div>
          )}
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
