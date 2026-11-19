import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { LEAD_STAGES, STAGE_META, stageLabel } from './Marketing/stageMeta';
import type { BudgetMonthRow, GroupCountRow, SourceConversionRow } from './Marketing/types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Campaign and lead performance.
 *
 * Every figure is computed on the backend from the same tables the pipeline
 * writes to, so the funnel here and the board on the leads page cannot drift.
 * The funnel rows come from `LEAD_STAGES` rather than a local list, so a stage
 * added to the model appears in both places at once.
 */

interface MarketingAnalyticsProps {
  campaignsByStatus: GroupCountRow[];
  leadsBySource: GroupCountRow[];
  budgetByMonth: BudgetMonthRow[];
  conversions: number;
  totalLeads: number;
  conversionRate: number;
  leadFunnel: Record<string, number>;
  leadSourceConversion: SourceConversionRow[];
}

type Props = PageProps & MarketingAnalyticsProps;

/** `2026-09` -> `Sep 2026`. Falls back to the raw value. */
function formatMonth(value: string): string {
  const parsed = new Date(`${value}-01T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export default function MarketingAnalytics() {
  const {
    auth,
    campaignsByStatus,
    leadsBySource,
    budgetByMonth,
    conversions,
    totalLeads,
    conversionRate,
    leadFunnel,
    leadSourceConversion,
  } = usePage<Props>().props;

  const funnelTotal = LEAD_STAGES.reduce((sum, stage) => sum + (leadFunnel[stage] ?? 0), 0);
  const knownStages = new Set<string>(LEAD_STAGES);
  const unknownStages = Object.keys(leadFunnel).filter((stage) => !knownStages.has(stage));
  const furthestStageCount = Math.max(...LEAD_STAGES.map((stage) => leadFunnel[stage] ?? 0), 0);

  return (
    <AuthenticatedLayout header="Marketing Analytics" user={auth.user}>
      <Head title="Marketing Analytics" />

      <PageContainer>
        <PageHeader
          title="Analytics"
          description="How campaigns and lead sources actually convert."
          actions={
            <>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.marketing')}>
                  <IconMapper name="Megaphone" size={16} className="mr-2" />
                  Campaigns
                </a>
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.marketing.leads.index')}>
                  <IconMapper name="Users" size={16} className="mr-2" />
                  Leads
                </a>
              </Button>
            </>
          }
        />

        <StatGrid columns={3}>
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Conversions"
            value={conversions}
            subtitle="Leads that became clients"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Total leads"
            value={totalLeads}
            subtitle="All time"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="TrendingUp" size={20} />}
            title="Conversion rate"
            value={`${conversionRate}%`}
            subtitle="Converted of total"
            color="rose"
          />
        </StatGrid>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="Filter" size={20} className="text-coin-500" />
              Lead funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            {funnelTotal === 0 ? (
              <EmptyState
                title="No leads to chart yet"
                description="Capture a lead and its funnel position appears here."
                icon={<IconMapper name="Users" size={28} />}
                action={
                  <Button type="button" asChild>
                    <a href={safeRoute('admin.marketing.leads.index')}>Go to leads</a>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {LEAD_STAGES.map((stage) => {
                  const count = leadFunnel[stage] ?? 0;
                  // Bars are relative to the busiest stage, because a single
                  // stage holding all the leads would otherwise render every
                  // other bar as an invisible sliver.
                  const width = furthestStageCount > 0 ? Math.round((count / furthestStageCount) * 100) : 0;
                  const share = funnelTotal > 0 ? Math.round((count / funnelTotal) * 1000) / 10 : 0;

                  return (
                    <div key={stage}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-200">
                          <IconMapper name={STAGE_META[stage].icon} size={16} className="text-coin-500" />
                          {stageLabel(stage)}
                        </span>
                        <span className="text-gray-900 dark:text-gray-100">
                          <span className="font-semibold">{count}</span>
                          <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{share}%</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                        <div className={`h-full ${STAGE_META[stage].bar}`} style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}

                {unknownStages.length > 0 ? (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    {unknownStages.length} stage{unknownStages.length === 1 ? '' : 's'} on saved leads
                    {unknownStages.length === 1 ? ' is' : ' are'} not part of the current pipeline and
                    {unknownStages.length === 1 ? ' is' : ' are'} not charted.
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Target" size={20} className="text-coin-500" />
                Lead conversion by source
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {leadSourceConversion.length === 0 ? (
                <EmptyState
                  className="m-4"
                  title="No leads by source yet"
                  description="Once leads carry a source, the conversion rate per source appears here."
                  icon={<IconMapper name="Target" size={28} />}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Converted</TableHead>
                      <TableHead className="text-right">Rate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leadSourceConversion.map((row) => (
                      <TableRow key={row.source}>
                        <TableCell className="text-gray-900 dark:text-gray-100">{row.source}</TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">{row.total}</TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">{row.converted}</TableCell>
                        <TableCell className="text-right font-medium text-gray-900 dark:text-gray-100">
                          {row.conversion_rate}%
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
                <IconMapper name="Layers" size={20} className="text-coin-500" />
                Campaigns by status
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {campaignsByStatus.length === 0 ? (
                <EmptyState
                  className="m-4"
                  size="sm"
                  title="No campaigns yet"
                  description="Campaigns you create are counted here by status."
                  icon={<IconMapper name="Megaphone" size={28} />}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaignsByStatus.map((row) => (
                      <TableRow key={row.status ?? 'unspecified'}>
                        <TableCell className="capitalize text-gray-900 dark:text-gray-100">
                          {row.status || 'Unspecified'}
                        </TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">{row.count}</TableCell>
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
                <IconMapper name="Radio" size={20} className="text-coin-500" />
                Leads by source
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {leadsBySource.length === 0 ? (
                <EmptyState
                  className="m-4"
                  size="sm"
                  title="No leads yet"
                  description="Leads you capture are counted here by source."
                  icon={<IconMapper name="Users" size={28} />}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead className="text-right">Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leadsBySource.map((row) => (
                      <TableRow key={row.source ?? 'unspecified'}>
                        <TableCell className="text-gray-900 dark:text-gray-100">
                          {row.source || 'Unspecified'}
                        </TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">{row.count}</TableCell>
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
                <IconMapper name="Wallet" size={20} className="text-coin-500" />
                Budget by month
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {budgetByMonth.length === 0 ? (
                <EmptyState
                  className="m-4"
                  size="sm"
                  title="No scheduled spend"
                  description="Campaigns with a start date are summed here by month."
                  icon={<IconMapper name="Wallet" size={28} />}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead className="text-right">Budget</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {budgetByMonth.map((row) => (
                      <TableRow key={row.ym}>
                        <TableCell className="text-gray-900 dark:text-gray-100">{formatMonth(row.ym)}</TableCell>
                        <TableCell className="text-right text-gray-700 dark:text-gray-200">
                          MWK {Number(row.total || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
