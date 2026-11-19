import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import DashboardSection, { type DashboardSectionProps } from '@/Components/Admin/DashboardSection';
import { safeRoute } from '@/utils/route';

type DashboardSectionData = Omit<DashboardSectionProps, 'section'>;

interface DashboardUser {
  id: number;
  name: string;
  email: string;
  roles?: string[];
  permissions?: string[];
}

export type DashboardSectionPageProps = DashboardSectionData & {
  auth?: { user?: DashboardUser };
};

interface Props extends DashboardSectionPageProps {
  section: DashboardSectionProps['section'];
  title: string;
}

export default function DashboardSectionPage({ section, title, auth, ...data }: Props) {
  return (
    <AuthenticatedLayout header={title} user={auth?.user}>
      <Head title={title} />
      <PageContainer>
        <PageHeader title={title} />
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <Link className="text-sm text-coin-700 hover:text-coin-800" href={safeRoute('admin.dashboard')}>
            Back to Admin Dashboard
          </Link>
          <DashboardSection section={section} {...data} />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
