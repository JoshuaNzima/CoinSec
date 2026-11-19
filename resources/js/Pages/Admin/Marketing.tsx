import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import CampaignDetailDialog from './Marketing/CampaignDetailDialog';
import CampaignFormDialog from './Marketing/CampaignFormDialog';
import { campaignStatusMeta, channelLabel, formatBudget, formatCampaignRange } from './Marketing/campaignMeta';
import type { Campaign, CampaignSummary, ChannelTotal, Paginated } from './Marketing/types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Campaign overview: what is running, what it costs, and what is planned.
 *
 * The KPI row, the channel totals and the campaign table all read the same
 * controller payload, so a campaign created here is counted in all three
 * without a second round trip.
 */

interface MarketingOverviewProps {
  summary: CampaignSummary;
  byChannel: ChannelTotal[];
  recent: Campaign[];
  campaigns: Paginated<Campaign>;
  channels: string[];
  statuses: string[];
}

type Props = PageProps & MarketingOverviewProps;

export default function MarketingPage() {
  const { auth, summary, byChannel, recent, campaigns, channels, statuses } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [viewing, setViewing] = useState<Campaign | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Campaign | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.marketing.campaigns.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const totalBudget = Number(summary.total_budget || 0);

  return (
    <AuthenticatedLayout header="Marketing" user={auth.user}>
      <Head title="Marketing" />

      <PageContainer>
        <PageHeader
          title="Marketing"
          description="Campaign pipeline, channel spend and lead flow."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New campaign
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.marketing.leads.index')}>
                  <IconMapper name="Users" size={16} className="mr-2" />
                  Leads
                </a>
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.marketing.analytics')}>
                  <IconMapper name="ChartColumn" size={16} className="mr-2" />
                  Analytics
                </a>
              </Button>
            </>
          }
        />

        <StatGrid columns={3}>
          <StatCard
            icon={<IconMapper name="Megaphone" size={20} />}
            title="Total campaigns"
            value={summary.total_campaigns || 0}
            subtitle="All time"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Play" size={20} />}
            title="Active"
            value={summary.active_campaigns || 0}
            subtitle="Running now"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="CalendarClock" size={20} />}
            title="Planned"
            value={summary.planned_campaigns || 0}
            subtitle="Awaiting start"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Completed"
            value={summary.completed_campaigns || 0}
            subtitle="Finished"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="Wallet" size={20} />}
            title="Media budget"
            value={totalBudget}
            subtitle="All campaigns"
            color="rose"
            isCurrency
          />
        </StatGrid>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Radio" size={20} className="text-coin-500" />
                Campaigns by channel
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {byChannel.length === 0 ? (
                <EmptyState
                  className="m-4"
                  title="No campaigns yet"
                  description="Create a campaign and its channel spend appears here."
                  icon={<IconMapper name="Megaphone" size={28} />}
                  action={
                    <Button type="button" onClick={() => setCreateOpen(true)}>
                      New campaign
                    </Button>
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Channel</TableHead>
                      <TableHead className="text-right">Campaigns</TableHead>
                      <TableHead className="text-right">Budget</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {byChannel.map((row) => (
                      <TableRow key={row.channel ?? 'unspecified'}>
                        <TableCell className="text-gray-900 dark:text-gray-100">{channelLabel(row.channel)}</TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">{row.count}</TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">
                          {formatBudget(row.budget)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Clock" size={20} className="text-coin-500" />
                Recently added
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recent.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Campaigns you create are listed here, newest first.
                </p>
              ) : (
                recent.map((campaign) => {
                  const status = campaignStatusMeta(campaign.status);

                  return (
                    <button
                      key={campaign.id}
                      type="button"
                      onClick={() => setViewing(campaign)}
                      className="flex w-full items-start justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2 text-left transition-colors hover:border-coin-300 dark:border-gray-800 dark:hover:border-coin-700"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                          {campaign.name}
                        </span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">
                          {channelLabel(campaign.channel)}
                        </span>
                      </span>
                      <Badge variant={status.badge}>{status.label}</Badge>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="List" size={20} className="text-coin-500" />
              All campaigns
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {campaigns.data.length === 0 ? (
              <EmptyState
                className="m-4"
                title="No campaigns yet"
                description="A campaign groups the spend, the channel and the leads it produced."
                icon={<IconMapper name="Megaphone" size={28} />}
                action={
                  <Button type="button" onClick={() => setCreateOpen(true)}>
                    New campaign
                  </Button>
                }
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead className="text-right">Budget</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.data.map((campaign) => {
                    const status = campaignStatusMeta(campaign.status);

                    return (
                      <TableRow key={campaign.id}>
                        <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                          <span className="block max-w-xs truncate" title={campaign.name}>
                            {campaign.name}
                          </span>
                          {campaign.target_audience ? (
                            <span className="block max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">
                              {campaign.target_audience}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-gray-700 dark:text-gray-200">
                          {channelLabel(campaign.channel)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                          {formatCampaignRange(campaign)}
                        </TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">
                          {formatBudget(campaign.budget)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.badge}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs">
                            <button
                              type="button"
                              onClick={() => setViewing(campaign)}
                              className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(campaign)}
                              className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(campaign)}
                              className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

            <Pagination
              currentPage={campaigns.current_page}
              lastPage={campaigns.last_page}
              total={campaigns.total}
              perPage={campaigns.per_page}
              from={campaigns.from ?? 0}
              to={campaigns.to ?? 0}
              baseUrl={safeRoute('admin.marketing')}
            />
          </CardContent>
        </Card>
      </PageContainer>

      <CampaignFormDialog open={createOpen} onOpenChange={setCreateOpen} channels={channels} statuses={statuses} />

      {editing ? (
        <CampaignFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          channels={channels}
          statuses={statuses}
          campaign={editing}
        />
      ) : null}

      <CampaignDetailDialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        campaign={viewing}
        onEdit={(campaign) => {
          setViewing(null);
          setEditing(campaign);
        }}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Delete campaign ${pendingDelete?.name ?? ''}?`}
        description="The campaign and its recorded spend are removed. Leads already attributed to it keep their history."
        confirmLabel="Delete campaign"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
