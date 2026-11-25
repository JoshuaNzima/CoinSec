import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';


export default function ZoneCommanderWindow() {
  return (
    <AuthenticatedLayout header="Zone Commander Window">
      <Head title="Zone Commander Window" />
      <PageContainer>
        <PageHeader
          title="Zone Commander Window"
          description="A central workspace for zone-level operational activity."
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="MapPin" size={20} className="text-coin-500" />
              Zone insights are on the way
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="max-w-2xl text-sm text-gray-600 dark:text-gray-300">
              This workspace is reserved for zone-level operational insights. When available, your assigned zones and
              current activity will appear here.
            </p>
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
