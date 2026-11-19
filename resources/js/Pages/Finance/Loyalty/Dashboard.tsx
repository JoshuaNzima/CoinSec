import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';

interface Client {
  id: number;
  name: string;
  email: string;
  loyaltyPoints?: {
    total_points: number;
    available_points: number;
    redeemed_points: number;
  };
}

interface Stats {
  total_clients: number;
  total_points_distributed: number;
  total_points_redeemed: number;
  total_point_value: number;
  pending_redemptions: number;
}

interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

interface Props {
  clients: {
    data: Client[];
    links: PaginationLink[];
    meta: {
      last_page?: number;
    };
  };
  stats: Stats;
}

export default function LoyaltyDashboard({ clients, stats }: Props) {
  const [sortField, setSortField] = useState<'name' | 'available_points'>('available_points');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sortedClients = [...clients.data].sort((a, b) => {
    let aVal, bVal;

    if (sortField === 'name') {
      aVal = a.name;
      bVal = b.name;
    } else {
      aVal = a.loyaltyPoints?.available_points || 0;
      bVal = b.loyaltyPoints?.available_points || 0;
    }

    return sortDir === 'asc' ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
  });

  return (
    <AuthenticatedLayout header="Loyalty Program">
      <Head title="Loyalty Program Management" />
      <PageContainer>
        <PageHeader
          title="Loyalty program"
          description="Manage client points, redemptions, and estimated rewards value."
          actions={
            <Button asChild variant="outline">
              <Link href={safeRoute('finance.loyalty.export')}>
                <IconMapper name="Download" size={16} className="mr-2" />
                Export report
              </Link>
            </Button>
          }
        />

        <StatGrid columns={3}>
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Total clients"
            value={stats.total_clients}
            subtitle="Enrolled in loyalty"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Coins" size={20} />}
            title="Points distributed"
            value={Math.floor(stats.total_points_distributed).toLocaleString()}
            subtitle="Lifetime points earned"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="Gift" size={20} />}
            title="Points redeemed"
            value={Math.floor(stats.total_points_redeemed).toLocaleString()}
            subtitle="Lifetime redemptions"
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="CircleDollarSign" size={20} />}
            title="Estimated value"
            value={stats.total_point_value}
            subtitle="Value of loyalty points"
            color="amber"
            isCurrency
          />
          <Link
            href={safeRoute('finance.loyalty.pending')}
            className="block rounded-xl focus:outline-none focus:ring-2 focus:ring-coin-500"
          >
            <StatCard
              icon={<IconMapper name="Clock3" size={20} />}
              title="Pending approvals"
              value={stats.pending_redemptions}
              subtitle="Review redemption requests"
              color="red"
            />
          </Link>
        </StatGrid>

        {/* Clients Table */}
        <Card>
          <CardHeader>
            <CardTitle>Client Loyalty Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedClients.length === 0 ? (
              <EmptyState title="No clients found" description="Client loyalty balances will appear here." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        onClick={() => {
                          setSortField('name');
                          setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                        }}
                        className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1 hover:text-gray-600"
                      >
                        Client Name
                        {sortField === 'name' && (
                          <IconMapper name={sortDir === 'asc' ? 'ChevronUp' : 'ChevronDown'} size={16} />
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">
                      <button
                        onClick={() => {
                          setSortField('available_points');
                          setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                        }}
                        className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1 ml-auto hover:text-gray-600"
                      >
                        Available Points
                        {sortField === 'available_points' && (
                          <IconMapper name={sortDir === 'asc' ? 'ChevronUp' : 'ChevronDown'} size={16} />
                        )}
                      </button>
                    </TableHead>
                    <TableHead className="text-right">Total earned</TableHead>
                    <TableHead className="text-right">Redeemed</TableHead>
                    <TableHead className="text-center">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <p className="font-semibold text-gray-900 dark:text-gray-100">{client.name}</p>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600 dark:text-gray-400">{client.email}</TableCell>
                      <TableCell className="text-right">
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          {Math.floor(client.loyaltyPoints?.available_points || 0)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-green-600 dark:text-green-400">
                        {Math.floor(client.loyaltyPoints?.total_points || 0)}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-blue-600 dark:text-blue-400">
                        {Math.floor(client.loyaltyPoints?.redeemed_points || 0)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Link href={safeRoute('finance.loyalty.client', client.id)}>
                          <Button size="sm" variant="outline">
                            <IconMapper name="Eye" size={16} />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* Pagination */}
            {(clients.meta?.last_page ?? 0) > 1 && (
              <div className="mt-4 flex gap-2 justify-center">
                {clients.links.map((link: PaginationLink, i: number) => (
                  <Link key={i} href={link.url || '#'}>
                    <Button
                      variant={link.active ? 'default' : 'outline'}
                      size="sm"
                      dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
