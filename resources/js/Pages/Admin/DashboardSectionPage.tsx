import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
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
        <PageHeader
          title={title}
          description="A focused view of current performance and operational activity."
          actions={
            <Link href={safeRoute('admin.dashboard')}>
              <Button variant="outline">
                <span className="mr-2">←</span>
                Admin Dashboard
              </Button>
            </Link>
          }
        />
        <DashboardSection section={section} {...data} />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
