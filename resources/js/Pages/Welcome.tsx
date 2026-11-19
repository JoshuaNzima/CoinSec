import { Head, Link } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import { PageProps } from '@/types';

export default function Welcome({ auth }: PageProps) {
  const destination = auth?.user ? 'dashboard' : 'login';

  return (
    <GuestLayout>
      <Head title="Welcome" />
      <PageContainer>
        <PageHeader
          title="Welcome to CoinSec"
          description="Security operations, workforce, and client management in one place."
          actions={
            auth?.user ? (
              <Link
                href={safeRoute(destination)}
                className="inline-flex h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-700"
              >
                Open dashboard
              </Link>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href={safeRoute('login')}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Log in
                </Link>
                <Link
                  href={safeRoute('register')}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-700"
                >
                  Register
                </Link>
              </div>
            )
          }
        />
        <Card>
          <CardContent className="p-5 text-sm text-gray-600 dark:text-gray-300">
            Sign in to access your role-specific workspace and current operations.
          </CardContent>
        </Card>
      </PageContainer>
    </GuestLayout>
  );
}
