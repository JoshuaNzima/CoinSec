import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import StatCard from '@/Components/ui/StatCard';
import { formatCurrencyMWK, formatDistanceToNow } from '@/Components/format';
import { StatusBadge, SeverityBadge } from './Partials/ClientStatusBadges';
import ClientTour from './Partials/ClientTour';
import ContractReviewModal from './Partials/ContractReviewModal';
import LoyaltyRedeemModal from './Partials/LoyaltyRedeemModal';
import { contractNeedsReview } from './Partials/contractStatus';
import type { ClientContractSummary, ContractModalMode } from './Partials/contractStatus';
import { ContractStatusPill } from './Partials/ContractStatusPill';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';

// ── Types ────────────────────────────────────────────────────────────
interface ClientDashboardProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    contract_start_date: string | null;
    contract_end_date: string | null;
    monthly_rate: number;
    status: string;
    supervisor_name?: string | null;
  } | null;
  stats: {
    activeSites: number;
    totalGuards: number;
    guardsOnDuty: number;
    monthlyReports: number;
    activeAlerts: number;
  };
  sites: Array<{
    id: number;
    name: string;
    address: string;
    contact_person: string | null;
    phone: string | null;
    required_guards: number;
    status: string;
    site_type: string;
  }>;
  recentIncidents: Array<{
    id: number;
    title: string;
    type: string;
    severity: string;
    status: string;
    site_name: string | null;
    guard_name: string | null;
    created_at: string;
  }>;
  invoices: Array<{
    id: number;
    invoice_number: string;
    total_amount: number;
    status: string;
    due_date: string | null;
    billing_period: string | null;
  }>;
  contractStatus: {
    status: string;
    message: string;
    days_remaining: number | null;
    is_expiring_soon: boolean;
  } | null;
  paymentSummary: {
    expected_amount: number;
    total_due: number;
    total_paid: number;
    outstanding_amount: number;
    outstanding_months: number;
    billing_start: string | null;
    is_overdue: boolean;
  } | null;
  guardsOnDuty?: Array<{
    id: number;
    guard_id: number;
    guard_name: string | null;
    guard_phone: string | null;
    position: string | null;
    site_id: number;
    site_name: string | null;
    check_in_time: string | null;
    status: string;
    hours_worked: number | null;
  }>;
  activityFeed?: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    timestamp: string;
    icon: string;
    color: string;
  }>;
  notifications?: Array<{
    id: string;
    type: string;
    title: string;
    message: string;
    icon: string;
    action_url?: string;
  }>;
  bankDetails?: {
    bank_name: string;
    account_number: string;
    branch: string;
    swift_code: string;
  } | null;
  recentPayments?: Array<{
    id: number;
    month: number;
    year: number;
    amount_paid: number;
    paid_at: string | null;
    period: string;
  }>;
  importantContacts?: Array<{
    name: string;
    role: string;
    phone: string | null;
    email: string | null;
    type: 'hotline' | 'personnel' | 'placeholder';
    icon: string;
  }>;
  isFirstLogin?: boolean;
  welcomeMessage?: string | null;
  loyaltyEnabled?: boolean;
  loyaltySummary?: {
    total_points: number;
    available_points: number;
    redeemed_points: number;
    pending_points: number;
    current_tier: {
      id: number;
      name: string;
      level: number;
      multiplier: number;
      color: string;
      icon: string;
      benefits: string[];
    } | null;
    next_tier: {
      id: number;
      name: string;
      level: number;
      min_points: number;
    } | null;
    points_to_next_tier: number | null;
    progress_percent: number;
    last_earned_at: string | null;
    last_redeemed_at: string | null;
  } | null;
  loyaltyRewards?: Array<{
    id: number;
    name: string;
    description: string;
    type: string;
    points_required: number;
    value: number;
    unit: string;
    quantity_available: number | null;
    quantity_redeemed: number;
    is_limited: boolean;
    requires_approval: boolean;
    is_active: boolean;
    remaining_quantity: number | null;
    can_redeem: boolean;
  }>;
  clientContract?: ClientContractSummary | null;
}

// ── Format date for display ──────────────────────────────────────────
function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Whether the dashboard should open the contract modal by itself on load,
 * asking the client to review and sign.
 *
 * A first-login client is prompted after the onboarding tour instead, so the
 * modal never opens on top of the walkthrough.
 */
function contractNeedsDecisionOnLoad(contract: ClientContractSummary | null, isFirstLogin: boolean): boolean {
  if (isFirstLogin || !contract?.signature_required) return false;
  return contract.decision === null || contract.decision === 'remind_later';
}

/**
 * Live system clock. Isolated in its own component so the 1-second tick
 * only re-renders this clock instead of the whole dashboard (which would
 * otherwise re-run child effects and reset the onboarding tour).
 */
function SystemClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return <>{now.toLocaleTimeString('en-US', { hour12: false })}</>;
}

// ── Component ────────────────────────────────────────────────────────
export default function ClientDashboard({
  auth,
  client,
  stats,
  sites,
  recentIncidents,
  invoices,
  contractStatus,
  paymentSummary,
  bankDetails = null,
  recentPayments = [],
  importantContacts = [],
  isFirstLogin = false,
  welcomeMessage = null,
  clientContract = null,
  notifications = [],
  loyaltyEnabled = false,
  loyaltySummary = null,
  loyaltyRewards = [],
}: ClientDashboardProps) {
  const [showOnboarding, setShowOnboarding] = useState(isFirstLogin);
  /**
   * Which mode the contract modal is open in, or null when it is closed.
   *
   * The dashboard is the client's front door to their contract, so it opens
   * the reader in place rather than navigating to the "My Contract" page.
   */
  const [contractModalMode, setContractModalMode] = useState<ContractModalMode | null>(() =>
    contractNeedsDecisionOnLoad(clientContract, isFirstLogin) ? 'review' : null,
  );
  const [showLoyaltyRedeem, setShowLoyaltyRedeem] = useState(false);

  // Handler when the onboarding tour dismisses: show the contract modal if
  // a signature decision is still required (first login path).
  const handleTourDismiss = () => {
    setShowOnboarding(false);
    if (clientContract?.signature_required) {
      setContractModalMode('review');
    }
  };
  const emergencyContact = importantContacts.find((contact) => contact.type === 'hotline' && contact.phone);
  const nextInvoice = invoices.find((invoice) => !['paid', 'cancelled'].includes(invoice.status));

  if (!client) {
    return (
      <ClientLayout title="Dashboard" user={auth?.user}>
        <Head title="Dashboard" />
        <PageContainer>
          <ClientPageHeader title="Dashboard" subtitle="Your client account is being connected" icon="Building2" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Card className="p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                  <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Your account is not linked to any client. Please contact support for assistance.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </PageContainer>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Dashboard" user={auth?.user}>
      <Head title="Client Dashboard" />
      <PageContainer>
        <ClientPageHeader
          title="Dashboard"
          subtitle={`${client.name} · Your security services and account at a glance`}
          icon="Building2"
        />
        <div className="client-page-content max-w-7xl mx-auto px-4 py-4 space-y-3.5 sm:px-6 sm:py-6 sm:space-y-6 lg:px-8">
          {/* 5.1 — First-login Immersive Walkthrough */}
          {showOnboarding && (
            <ClientTour clientName={client.name} welcomeMessage={welcomeMessage} onDismiss={handleTourDismiss} />
          )}

          {/* 5.2 — Contract modal. Opens itself when a decision is owed (after
            the tour, or on a remind-later login), and from the dashboard actions. */}
          {contractModalMode && clientContract && (
            <ContractReviewModal
              contract={clientContract}
              clientName={client.name}
              mode={contractModalMode}
              onClose={() => setContractModalMode(null)}
            />
          )}

          <div className="space-y-3.5 lg:hidden">
            <Card className="flex items-center justify-between gap-3 rounded-2xl border-gray-200/80 p-4 dark:border-gray-800">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-red-800 dark:text-red-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-700 dark:bg-red-300" />
                  Client overview
                </p>
                <p className="mt-1 text-lg font-bold leading-snug tracking-tight text-gray-950 dark:text-white">
                  Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
                  {auth.user.name.split(/\s+/)[0]}
                </p>
                <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-300">{client.name}</p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-900 ring-1 ring-inset ring-red-100 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900/50">
                <IconMapper name="Building2" size={22} />
              </span>
            </Card>

            {clientContract && contractNeedsReview(clientContract) && (
              <button
                type="button"
                onClick={() => setContractModalMode('review')}
                className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-white p-3.5 text-left shadow-sm transition hover:shadow-md dark:border-amber-700 dark:from-amber-950/40 dark:to-gray-900"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] font-bold text-red-950 dark:text-white">
                    Contract waiting for your signature
                  </span>
                  <span className="text-[13px] text-amber-900 dark:text-amber-200">Review and sign your agreement</span>
                </span>
                <span className="shrink-0 text-sm font-bold text-red-900 dark:text-red-200">Sign</span>
              </button>
            )}

            <Link
              href={safeRoute('client.guards')}
              className="group flex items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-800 dark:hover:border-red-900"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-50 to-amber-50 text-red-900 ring-1 ring-rose-100 dark:from-red-950/50 dark:to-gray-900 dark:text-red-200 dark:ring-red-900/50">
                <IconMapper name="ShieldCheck" size={23} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">YOUR SECURITY TEAM</span>
                <span className="text-base font-bold text-red-950 dark:text-white">{stats.totalGuards} guards</span>
                <span className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Protecting {stats.activeSites} active sites
                </span>
              </span>
              <IconMapper
                name="ChevronRight"
                size={18}
                className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-red-700 dark:group-hover:text-red-300"
              />
            </Link>

            {recentIncidents[0] && (
              <Link
                href={safeRoute('client.reports')}
                className="flex flex-col gap-1 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm transition hover:border-rose-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-800 dark:hover:border-red-900"
              >
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">LATEST SECURITY REPORT</span>
                <span className="text-[15px] font-bold text-red-950 dark:text-white">{recentIncidents[0].title}</span>
                <span className="text-[13px] text-gray-600 dark:text-gray-300">
                  {recentIncidents[0].site_name ?? 'Your site'} · {formatDistanceToNow(recentIncidents[0].created_at)}
                </span>
              </Link>
            )}

            <div className={`grid gap-3 ${loyaltyEnabled && loyaltySummary ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <Link
                href={safeRoute('client.invoices')}
                className="flex min-h-[100px] flex-col justify-center gap-1 rounded-2xl border border-gray-200/80 bg-white p-3.5 shadow-sm transition hover:border-rose-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-800 dark:hover:border-red-900"
              >
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">NEXT INVOICE</span>
                <span className="text-[17px] font-bold text-red-950 dark:text-white">
                  {formatCurrencyMWK(
                    nextInvoice?.total_amount ?? paymentSummary?.expected_amount ?? client.monthly_rate,
                  )}
                </span>
                <span className="text-[13px] font-semibold text-red-700 dark:text-red-300">
                  {nextInvoice?.due_date
                    ? `Due ${formatDate(nextInvoice.due_date)}`
                    : paymentSummary?.is_overdue
                      ? 'Payment overdue'
                      : 'View payment history'}
                </span>
              </Link>
              {loyaltyEnabled && loyaltySummary && (
                <button
                  type="button"
                  onClick={() => setShowLoyaltyRedeem(true)}
                  className="flex min-h-[100px] flex-col justify-center gap-1 rounded-2xl bg-gradient-to-br from-red-800 via-red-950 to-rose-950 p-3.5 text-left shadow-md shadow-red-950/20 transition hover:shadow-lg dark:from-red-950 dark:via-gray-950 dark:to-gray-900"
                >
                  <span className="text-xs font-semibold text-amber-300">COIN POINTS</span>
                  <span className="text-[17px] font-bold text-white">
                    {Math.floor(loyaltySummary.available_points).toLocaleString()}
                  </span>
                  <span className="text-[13px] text-red-100">View rewards</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Call our team', icon: 'Phone', href: safeRoute('client.contacts') },
                { label: 'View reports', icon: 'FileText', href: safeRoute('client.reports') },
                { label: 'My contract', icon: 'FileCheck', href: safeRoute('client.contracts.index') },
                { label: 'Get support', icon: 'Headphones', href: safeRoute('client.support') },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex min-h-14 items-center gap-2.5 rounded-xl border border-gray-200/80 bg-white px-3 text-sm font-semibold text-red-950 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-800 dark:text-white dark:hover:border-red-900"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-red-800 dark:bg-red-950/50 dark:text-red-200">
                    <IconMapper name={item.icon} size={16} />
                  </span>
                  {item.label}
                </Link>
              ))}
            </div>

            {importantContacts.length > 0 && (
              <section
                id="contacts"
                className="scroll-mt-24 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-800"
              >
                <div className="mb-3">
                  <h2 className="font-semibold text-red-950 dark:text-white">Important contacts</h2>
                  <p className="mt-1 text-[13px] text-gray-600 dark:text-gray-300">Tap a number to call our team.</p>
                </div>
                <div className="space-y-2">
                  {importantContacts.map((contact, index) => {
                    const initials = contact.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2);
                    const content = (
                      <>
                        <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-900 dark:bg-red-950/50 dark:text-red-200">
                          {initials}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-[15px] font-bold text-red-950 dark:text-white">{contact.role}</span>
                          <span className="truncate text-[13px] text-gray-600 dark:text-gray-300">{contact.name}</span>
                          {contact.phone && contact.name !== contact.phone && (
                            <span className="text-[13px] text-gray-600 dark:text-gray-300">{contact.phone}</span>
                          )}
                        </span>
                        <IconMapper name={contact.phone ? 'Phone' : 'ChevronRight'} size={18} />
                      </>
                    );

                    return contact.phone ? (
                      <a
                        key={`${contact.role}-${index}`}
                        href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                        className="flex min-h-[72px] items-center gap-3.5 rounded-[14px] bg-gray-50 px-3.5 py-2.5 dark:bg-gray-900"
                      >
                        {content}
                      </a>
                    ) : (
                      <div
                        key={`${contact.role}-${index}`}
                        className="flex min-h-[72px] items-center gap-3.5 rounded-[14px] bg-gray-50 px-3.5 py-2.5 dark:bg-gray-900"
                      >
                        {content}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {emergencyContact?.phone && (
              <a
                href={`tel:${emergencyContact.phone.replace(/[^\d+]/g, '')}`}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-800 to-red-700 text-base font-bold text-white shadow-sm shadow-red-950/15 transition hover:from-red-900 hover:to-red-800"
              >
                <IconMapper name="Phone" size={18} />
                Emergency: call control room
              </a>
            )}
          </div>

          <div className="hidden lg:block">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-100/80 bg-white/85 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900/80">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-red-800 dark:bg-red-950/50 dark:text-red-200">
                  <IconMapper name="Clock3" size={19} />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
                    System time
                  </p>
                  <p className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <SystemClock />
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {contractStatus && (
                  <div
                    className={`max-w-full rounded-xl px-3 py-2 ${
                      contractStatus.status === 'expired'
                        ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200'
                        : contractStatus.status === 'expiring'
                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wide opacity-75">Contract status</p>
                    <p className="text-xs font-semibold">{contractStatus.message}</p>
                  </div>
                )}

                {clientContract && (
                  <>
                    <ContractStatusPill status={clientContract.status} />
                    {contractNeedsReview(clientContract) && (
                      <button
                        type="button"
                        onClick={() => setContractModalMode('review')}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-red-800 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-red-900"
                      >
                        <IconMapper name="Pen" size={14} />
                        Review & Sign
                      </button>
                    )}
                    {clientContract.has_signed_pdf && (
                      <a
                        href={safeRoute('client.contracts.download', clientContract.id)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:border-rose-200 hover:bg-rose-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-red-900 dark:hover:bg-red-950/30"
                      >
                        <IconMapper name="Download" size={14} />
                        Download signed copy
                      </a>
                    )}
                    {clientContract.status === 'signed' && clientContract.days_remaining !== null && (
                      <span className="px-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                        {clientContract.days_remaining} days remaining
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setContractModalMode('view')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:border-rose-200 hover:bg-rose-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-red-900 dark:hover:bg-red-950/30"
                    >
                      <IconMapper name="Eye" size={14} />
                      View contract
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Notifications Banner */}
            {notifications.length > 0 && (
              <div className="space-y-2">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 rounded-lg border flex items-start gap-3 ${
                      notification.type === 'error'
                        ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800'
                        : notification.type === 'warning'
                          ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                          : 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                    }`}
                  >
                    <IconMapper
                      name={notification.icon}
                      size={20}
                      className={
                        notification.type === 'error'
                          ? 'text-red-600 dark:text-red-400'
                          : notification.type === 'warning'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-blue-600 dark:text-blue-400'
                      }
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-gray-100 text-sm">{notification.title}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{notification.message}</p>
                    </div>
                    {notification.action_url && (
                      <Link
                        href={notification.action_url}
                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
                      >
                        View
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Stats Overview */}
            <div data-tour="stats" className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <StatCard
                icon={<IconMapper name="Building" size={20} />}
                title="Active Sites"
                value={stats.activeSites}
                subtitle="Your sites"
                color="blue"
              />
              <StatCard
                icon={<IconMapper name="Shield" size={20} />}
                title="Total Guards"
                value={stats.totalGuards}
                subtitle="Assigned"
                color="green"
              />
              <StatCard
                icon={<IconMapper name="FileText" size={20} />}
                title="Reports"
                value={stats.monthlyReports}
                subtitle="This month"
                color="purple"
              />
              <StatCard
                icon={<IconMapper name="AlertCircle" size={20} />}
                title="Alerts"
                value={stats.activeAlerts}
                subtitle="Active"
                color={stats.activeAlerts > 0 ? 'red' : 'amber'}
              />
            </div>

            {/* Payment Summary Card */}
            {paymentSummary && (
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <IconMapper name="CreditCard" size={20} />
                    Payment Summary ({new Date().getFullYear()})
                  </h3>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={paymentSummary.is_overdue ? 'overdue' : 'active'} />
                    <Link
                      href={safeRoute('client.invoices')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      <IconMapper name="CreditCard" size={16} />
                      Pay Now
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Due</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(paymentSummary.total_due)}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Outstanding</p>
                    <p
                      className={`text-xl font-bold ${paymentSummary.outstanding_amount > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-gray-100'}`}
                    >
                      {formatCurrencyMWK(paymentSummary.outstanding_amount)}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Monthly Rate</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(client.monthly_rate)}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* 1.1 - Loyalty Points Summary */}
            {loyaltyEnabled && loyaltySummary && (
              <Card className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                      <IconMapper name="Gift" size={22} className="text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Loyalty Points
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Earn points from payments and redeem them for rewards
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLoyaltyRedeem(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors shrink-0"
                  >
                    <IconMapper name="Gift" size={14} />
                    Redeem Points
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Available</p>
                    <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
                      {Math.floor(loyaltySummary.available_points)}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Total Earned</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {Math.floor(loyaltySummary.total_points)}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Redeemed</p>
                    <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                      {Math.floor(loyaltySummary.redeemed_points)}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sites Section */}
              <Card className="p-4 sm:p-6" id="sites" data-tour="sites">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <IconMapper name="Building" size={20} />
                    My Sites
                  </h3>
                  <span className="text-sm text-gray-500 dark:text-gray-400">{sites.length} total</span>
                </div>
                {sites.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-4">No sites assigned</p>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {sites.map((site) => (
                      <div key={site.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">{site.name}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{site.address}</p>
                          </div>
                          <StatusBadge status={site.status} />
                        </div>
                        <div className="mt-2 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                          <span className="flex items-center gap-1">
                            <IconMapper name="Shield" size={14} />
                            {site.required_guards} guards
                          </span>
                          <span className="flex items-center gap-1">
                            <IconMapper name="MapPin" size={14} />
                            {site.site_type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Recent Incidents */}
              <Card className="p-4 sm:p-6" id="incidents" data-tour="incidents">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <IconMapper name="AlertTriangle" size={20} />
                    Recent Incidents
                  </h3>
                  <span className="text-sm text-gray-500 dark:text-gray-400">{recentIncidents.length} recent</span>
                </div>
                {recentIncidents.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-4">No recent incidents</p>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {recentIncidents.map((incident) => (
                      <div key={incident.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 dark:text-gray-100">{incident.title}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {incident.site_name} {incident.guard_name && `• ${incident.guard_name}`}
                            </p>
                          </div>
                          <SeverityBadge severity={incident.severity} />
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <StatusBadge status={incident.status} />
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            {formatDistanceToNow(incident.created_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Invoices Section */}
            <Card className="p-6" id="invoices" data-tour="invoices">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <IconMapper name="FileText" size={20} />
                  Recent Invoices
                </h3>
                <span className="text-sm text-gray-500 dark:text-gray-400">{invoices.length} recent</span>
              </div>
              {invoices.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">No invoices available</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-2 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Invoice #
                        </th>
                        <th className="text-left py-2 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Period
                        </th>
                        <th className="text-left py-2 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Amount
                        </th>
                        <th className="text-left py-2 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Due Date
                        </th>
                        <th className="text-left py-2 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        >
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-gray-100">
                            {invoice.invoice_number}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                            {invoice.billing_period || 'N/A'}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(invoice.total_amount)}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(invoice.due_date)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={invoice.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Important Contacts - Inline */}
            {importantContacts.length > 0 && (
              <Card className="p-4 sm:p-6" data-tour="contacts">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                  <IconMapper name="Phone" size={20} className="text-red-600 dark:text-red-400" />
                  Important Contacts
                </h3>
                <div className="flex flex-wrap gap-3">
                  {importantContacts.map((contact, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg ${
                        contact.type === 'hotline'
                          ? 'bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800'
                          : contact.type === 'placeholder'
                            ? 'bg-gray-50 dark:bg-gray-800 opacity-60'
                            : 'bg-gray-50 dark:bg-gray-800'
                      }`}
                    >
                      <IconMapper
                        name={contact.icon}
                        size={14}
                        className={
                          contact.type === 'hotline'
                            ? 'text-red-600 dark:text-red-400 shrink-0'
                            : 'text-gray-400 dark:text-gray-500 shrink-0'
                        }
                      />
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {contact.role}:
                      </span>
                      <span
                        className={`text-sm font-medium whitespace-nowrap ${
                          contact.type === 'placeholder'
                            ? 'text-gray-400 dark:text-gray-500 italic'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {contact.name}
                        {contact.type === 'placeholder' && ' — Contact support'}
                      </span>
                      {contact.phone && contact.type !== 'placeholder' && (
                        <a
                          href={`tel:${contact.phone}`}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                        >
                          {contact.phone}
                        </a>
                      )}
                      {contact.email && contact.type !== 'placeholder' && (
                        <a
                          href={`mailto:${contact.email}`}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap hidden sm:inline"
                        >
                          {contact.email}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Bank Details & Payment History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 5.4 - Bank Details */}
              {bankDetails && (
                <Card className="p-4 sm:p-6">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                    <IconMapper name="Landmark" size={20} className="text-blue-600 dark:text-blue-400" />
                    Bank Details
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Bank Name</p>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{bankDetails.bank_name}</p>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Account Number</p>
                      <p className="font-mono font-medium text-gray-900 dark:text-gray-100">
                        {bankDetails.account_number}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Branch</p>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{bankDetails.branch}</p>
                    </div>
                    {bankDetails.swift_code && (
                      <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                        <p className="text-xs text-gray-500 dark:text-gray-400">SWIFT Code</p>
                        <p className="font-mono font-medium text-gray-900 dark:text-gray-100">
                          {bankDetails.swift_code}
                        </p>
                      </div>
                    )}
                  </div>
                  <Link
                    href={safeRoute('client.invoices')}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <IconMapper name="CreditCard" size={16} />
                    Pay Now
                  </Link>
                </Card>
              )}

              {/* 5.4 - Recent Payment History */}
              {recentPayments.length > 0 && (
                <Card className="p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <IconMapper name="Receipt" size={20} className="text-emerald-600 dark:text-emerald-400" />
                      Payment History
                    </h3>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recentPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{payment.period}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {payment.paid_at
                              ? new Date(payment.paid_at).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : 'N/A'}
                          </p>
                        </div>
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrencyMWK(payment.amount_paid)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <Link
                    href={safeRoute('client.invoices')}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View all invoices
                    <IconMapper name="ChevronRight" size={12} />
                  </Link>
                </Card>
              )}
            </div>

            {/* Client Info Footer */}
            <Card className="p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Contact Information</h4>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-900 dark:text-gray-100">{client.contact_person || 'N/A'}</p>
                    <p className="text-gray-500 dark:text-gray-400">{client.email || 'N/A'}</p>
                    <p className="text-gray-500 dark:text-gray-400">{client.phone || 'N/A'}</p>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Billing</h4>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-500 dark:text-gray-400">
                      Monthly Rate: {formatCurrencyMWK(client.monthly_rate)}
                    </p>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Assigned Personnel</h4>
                  <div className="space-y-1 text-sm">
                    {client.supervisor_name && (
                      <p className="text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <IconMapper name="User" size={14} className="text-blue-500" />
                        Supervisor: {client.supervisor_name}
                      </p>
                    )}
                    {!client.supervisor_name && (
                      <p className="text-gray-500 dark:text-gray-400">No personnel assigned</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end">
                  <div className="text-right">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Client ID</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">#{client.id}</p>
                    <StatusBadge status={client.status} />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* 1.1 - Loyalty redeem modal (replaces the removed /loyalty page) */}
          <LoyaltyRedeemModal
            show={showLoyaltyRedeem}
            availablePoints={loyaltySummary?.available_points ?? 0}
            rewards={loyaltyRewards}
            onClose={() => setShowLoyaltyRedeem(false)}
            onRedeemed={() => {
              router.reload();
            }}
          />
        </div>
      </PageContainer>
    </ClientLayout>
  );
}
