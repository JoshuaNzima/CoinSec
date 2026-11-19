import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Pagination } from '@/Components/ui/Pagination';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import LeadFormDialog from './Marketing/LeadFormDialog';
import PipelineBoard from './Marketing/PipelineBoard';
import { stageLabel, stageMeta } from './Marketing/stageMeta';
import type { CampaignOption, LeadFilters, LeadRow, LeadSummary, Paginated } from './Marketing/types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * The lead pipeline: a kanban funnel and a paginated table over the same
 * filtered set.
 *
 * The board is the default view because the funnel is the point of the page -
 * the table is the fallback for reaching one record. Both read the same
 * controller payload, so a lead moved on the board is in its new column in the
 * table too.
 */

interface MarketingLeadsProps {
  leads: Paginated<LeadRow>;
  pipeline: LeadRow[];
  pipelineTruncated: boolean;
  filters: LeadFilters;
  summary: LeadSummary;
  statuses: string[];
  sources: string[];
  campaigns: CampaignOption[];
}

type Props = PageProps & MarketingLeadsProps;

/** Sentinel for "no filter", because a native option cannot carry `''`. */
const ALL = '__all__';

/** `2026-09-29 10:12:00` -> `29 Sep 2026`. */
function formatDate(value: string | null): string {
  if (!value) return '-';
  const parsed = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function MarketingLeads() {
  const { auth, leads, pipeline, pipelineTruncated, filters, summary, statuses, sources, campaigns, errors } =
    usePage<Props>().props;

  const [view, setView] = useState<string>('board');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<LeadRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LeadRow | null>(null);
  const [pendingConvert, setPendingConvert] = useState<LeadRow | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [movingLeadId, setMovingLeadId] = useState<number | null>(null);

  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || ALL);
  const [source, setSource] = useState(filters.source || ALL);

  const hasFilters = Boolean(filters.status || filters.source || filters.search);
  const converted = summary.converted || 0;
  const total = summary.total || 0;
  const conversionRate = total > 0 ? Math.round((converted / total) * 1000) / 10 : 0;

  const applyFilters = () => {
    router.get(
      safeRoute('admin.marketing.leads.index'),
      {
        search: search || undefined,
        status: status === ALL ? undefined : status,
        source: source === ALL ? undefined : source,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    setSource(ALL);
    router.get(safeRoute('admin.marketing.leads.index'), {}, { preserveState: true, preserveScroll: true });
  };

  const changeStage = (lead: LeadRow, next: string) => {
    if (next === lead.status) return;

    setMovingLeadId(lead.id);
    router.post(
      safeRoute('admin.marketing.leads.status', lead.id),
      { status: next },
      {
        preserveScroll: true,
        preserveState: true,
        onFinish: () => setMovingLeadId(null),
      },
    );
  };

  const confirmConvert = () => {
    if (!pendingConvert) return;

    setActionBusy(true);
    router.post(
      safeRoute('admin.marketing.leads.convert', pendingConvert.id),
      {},
      {
        preserveScroll: true,
        onFinish: () => {
          setActionBusy(false);
          setPendingConvert(null);
        },
      },
    );
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setActionBusy(true);
    router.delete(safeRoute('admin.marketing.leads.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setActionBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const rescanScore = (lead: LeadRow) => {
    router.post(safeRoute('admin.marketing.leads.recalculate-score', lead.id), {}, { preserveScroll: true });
  };

  const canConvert = (lead: LeadRow) =>
    lead.converted_client_id === null && (lead.status === 'qualified' || lead.status === 'converted');

  const emptyTitle = hasFilters ? 'No leads match these filters' : 'No leads yet';
  const emptyDescription = hasFilters
    ? 'Clear the filters to see the whole funnel.'
    : 'Leads you capture appear here, grouped by pipeline stage.';

  const emptyAction = hasFilters ? (
    <Button type="button" variant="outline" onClick={resetFilters}>
      Clear filters
    </Button>
  ) : (
    <Button type="button" onClick={() => setCreateOpen(true)}>
      New lead
    </Button>
  );

  return (
    <AuthenticatedLayout header="Marketing Leads" user={auth.user}>
      <Head title="Marketing Leads" />

      <PageContainer>
        <PageHeader
          title="Leads"
          description="Capture, qualify and convert prospects into clients."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New lead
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

        <StatGrid columns={6}>
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Total leads"
            value={total}
            subtitle="All time"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Sparkles" size={20} />}
            title="New"
            value={summary.new || 0}
            subtitle="Not yet contacted"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="PhoneCall" size={20} />}
            title="Contacted"
            value={summary.contacted || 0}
            subtitle="In conversation"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="BadgeCheck" size={20} />}
            title="Qualified"
            value={summary.qualified || 0}
            subtitle="Ready to convert"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Converted"
            value={converted}
            subtitle="Became clients"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="TrendingUp" size={20} />}
            title="Conversion rate"
            value={`${conversionRate}%`}
            subtitle="Converted of total"
            color="rose"
          />
        </StatGrid>

        {errors?.lead ? (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
            <IconMapper name="TriangleAlert" size={16} className="mt-0.5 shrink-0" />
            <span>{errors.lead}</span>
          </div>
        ) : null}

        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full space-y-1.5 sm:w-64">
                <Label htmlFor="lead-search">Search</Label>
                <Input
                  id="lead-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Name, email or phone"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="lead-filter-status">Stage</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="lead-filter-status" />
                  <SelectContent>
                    <SelectItem value={ALL}>All stages</SelectItem>
                    {statuses.map((option) => (
                      <SelectItem key={option} value={option}>
                        {stageLabel(option)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="lead-filter-source">Source</Label>
                <Select value={source} onValueChange={setSource}>
                  <SelectTrigger id="lead-filter-source" />
                  <SelectContent>
                    <SelectItem value={ALL}>All sources</SelectItem>
                    {sources.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button type="button" onClick={applyFilters}>
                  Apply
                </Button>
                <Button type="button" variant="ghost" onClick={resetFilters} disabled={!hasFilters}>
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={view} onValueChange={setView}>
          <TabsList>
            <TabsTrigger value="board">Pipeline</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
          </TabsList>

          <TabsContent value="board">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="GitBranch" size={20} className="text-coin-500" />
                  Pipeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pipeline.length === 0 ? (
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    icon={<IconMapper name="Users" size={28} />}
                    action={emptyAction}
                  />
                ) : (
                  <PipelineBoard
                    leads={pipeline}
                    truncated={pipelineTruncated}
                    movingLeadId={movingLeadId}
                    onStageChange={changeStage}
                    onEdit={setEditing}
                    onConvert={setPendingConvert}
                    onDelete={setPendingDelete}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="table">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="List" size={20} className="text-coin-500" />
                  All leads
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {leads.data.length === 0 ? (
                  <EmptyState
                    className="m-4"
                    title={emptyTitle}
                    description={emptyDescription}
                    icon={<IconMapper name="Users" size={28} />}
                    action={emptyAction}
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lead</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Campaign</TableHead>
                        <TableHead>Stage</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leads.data.map((lead) => (
                        <TableRow key={lead.id}>
                          <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                            {lead.name}
                            {lead.converted_client_id ? (
                              <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-300">
                                client #{lead.converted_client_id}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-gray-700 dark:text-gray-200">
                            <span className="block">{lead.email || '-'}</span>
                            {lead.phone ? (
                              <span className="block text-xs text-gray-500 dark:text-gray-400">{lead.phone}</span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-gray-700 dark:text-gray-200">{lead.source || '-'}</TableCell>
                          <TableCell className="text-gray-700 dark:text-gray-200">{lead.campaign || '-'}</TableCell>
                          <TableCell>
                            <Badge variant={stageMeta(lead.status).badge}>{stageLabel(lead.status)}</Badge>
                          </TableCell>
                          <TableCell className="text-right text-gray-900 dark:text-gray-100">
                            {lead.score || 0}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                            {formatDate(lead.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs">
                              {canConvert(lead) ? (
                                <button
                                  type="button"
                                  onClick={() => setPendingConvert(lead)}
                                  className="font-medium text-emerald-700 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
                                >
                                  Convert
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => rescanScore(lead)}
                                className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
                              >
                                Re-score
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(lead)}
                                className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(lead)}
                                className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                              >
                                Delete
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                <Pagination
                  currentPage={leads.current_page}
                  lastPage={leads.last_page}
                  total={leads.total}
                  perPage={leads.per_page}
                  from={leads.from ?? 0}
                  to={leads.to ?? 0}
                  baseUrl={safeRoute('admin.marketing.leads.index')}
                  filters={{
                    search: filters.search || undefined,
                    status: filters.status || undefined,
                    source: filters.source || undefined,
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </PageContainer>

      <LeadFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        campaigns={campaigns}
        sources={sources}
        statuses={statuses}
      />

      {editing ? (
        <LeadFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          campaigns={campaigns}
          sources={sources}
          statuses={statuses}
          lead={editing}
        />
      ) : null}

      <ConfirmDialog
        open={pendingConvert !== null}
        onOpenChange={(open) => {
          if (!open) setPendingConvert(null);
        }}
        title={`Convert ${pendingConvert?.name ?? 'this lead'} to a client?`}
        description="A client record and a default site are created, and the lead is marked converted. This cannot be undone from here."
        confirmLabel="Convert to client"
        confirmVariant="default"
        processing={actionBusy}
        onConfirm={confirmConvert}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Delete lead ${pendingDelete?.name ?? ''}?`}
        description="The lead and its pipeline history are removed. A client already created from this lead is not affected."
        confirmLabel="Delete lead"
        processing={actionBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
