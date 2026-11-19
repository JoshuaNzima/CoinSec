import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ExpenseRequestForm from '@/Components/Finance/ExpenseRequestForm';
import { Card, CardContent } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

interface Props {
  categories: string[];
}

export default function RequestExpense({ categories }: Props) {
  return (
    <AuthenticatedLayout header="Request Requisition">
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader
          title="New requisition"
          description="Submit a one-time requisition for items such as travel, fuel, or supplies."
        />
        <Card>
          <CardContent className="p-4 sm:p-6">
            <ExpenseRequestForm categories={categories} />
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
