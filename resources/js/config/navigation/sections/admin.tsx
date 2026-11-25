import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getAdminSections(ctx: LayoutContext): NavSection[] {
  const { counters, isClientUser, isAdminUser } = ctx;

  if (isClientUser) {
    return [
      {
        title: 'Client Portal',
        items: [
          {
            name: 'Dashboard',
            href: safeRoute('client.dashboard'),
            icon: <IconMapper name="LayoutDashboard" size={20} />,
          },
          { name: 'My Sites', href: safeRoute('client.sites'), icon: <IconMapper name="Building" size={20} /> },
          { name: 'Reports', href: safeRoute('client.reports'), icon: <IconMapper name="FileText" size={20} /> },
          { name: 'Invoices', href: safeRoute('client.invoices'), icon: <IconMapper name="CreditCard" size={20} /> },
          { name: 'Support', href: 'mailto:support@coinsec.com', icon: <IconMapper name="Headphones" size={20} /> },
        ],
      },
    ];
  }

  const isAssetManager = ctx.roles.includes('asset_manager') || ctx.isSuperAdmin;

  const sections: NavSection[] = [
    {
      title: 'Workspace',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('admin.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        { name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> },
      ],
    },
    {
      title: 'Operations',
      collapsible: true,
      items: [
        { name: 'Operations Overview', href: safeRoute('admin.dashboard.operations'), icon: <IconMapper name="Activity" size={20} /> },
        { name: 'Control Room', href: safeRoute('admin.control-room.dashboard'), icon: <IconMapper name="Monitor" size={20} /> },
        { name: 'Guard Coverage', href: safeRoute('admin.guards.dashboard'), icon: <IconMapper name="ShieldCheck" size={20} /> },
        { name: 'Guards', href: safeRoute('admin.guards.index'), icon: <IconMapper name="ShieldCheck" size={20} /> },
        {
          name: 'Client Dashboard',
          href: safeRoute('admin.clients.dashboard'),
          icon: <IconMapper name="BarChart3" size={20} />,
        },
        { name: 'Clients', href: safeRoute('admin.clients.index'), icon: <IconMapper name="Building2" size={20} /> },
        { name: 'Services', href: safeRoute('admin.services.index'), icon: <IconMapper name="Package" size={20} /> },
        {
          name: 'Downs',
          href: safeRoute('admin.downs.index'),
          icon: <IconMapper name="AlertTriangle" size={20} />,
          badge: numericBadge(counters, 'control_downs_active'),
        },
        { name: 'QR Codes', href: safeRoute('admin.qr-codes.index'), icon: <IconMapper name="QrCode" size={20} /> },
        ...(isAssetManager
          ? [
              {
                name: 'Assets',
                href: safeRoute('assets.index'),
                icon: <IconMapper name="Boxes" size={20} />,
                badge: numericBadge(counters, 'assets_handovers_outstanding'),
              } satisfies NavItem,
            ]
          : []),
      ],
    },
    {
      title: 'Finance',
      collapsible: true,
      items: [
        { name: 'Finance Overview', href: safeRoute('admin.dashboard.finance-snapshot'), icon: <IconMapper name="Wallet" size={20} /> },
        { name: 'Finance Workspace', href: safeRoute('finance.dashboard'), icon: <IconMapper name="ChartNoAxesCombined" size={20} /> },
        { name: 'Payments', href: safeRoute('admin.payments.index'), icon: <IconMapper name="Wallet" size={20} /> },
        {
          name: 'Approvals',
          href: safeRoute('admin.approvals.index'),
          icon: <IconMapper name="CheckCircle" size={20} />,
          badge: (() => {
            const n =
              Number(counters?.requisitions_pending_admin || 0) + Number(counters?.finance_approvals_pending || 0);
            return n > 0 ? n : undefined;
          })(),
        },
        ...(!isAdminUser
          ? [
              {
                name: 'Requisitions',
                href: safeRoute('requisitions.index'),
                icon: (<IconMapper name="ClipboardList" size={20} />) as React.ReactNode,
                badge: numericBadge(counters, 'requisitions_my_open'),
              },
            ]
          : []),
        { name: 'Budget Requests', href: safeRoute('budgets.index'), icon: <IconMapper name="PieChart" size={20} /> },
      ],
    },
    {
      title: 'Front Desk',
      collapsible: true,
      items: [
        { name: 'Front Desk', href: safeRoute('admin.front-desk'), icon: <IconMapper name="ContactRound" size={20} /> },
        { name: 'Visitors', href: safeRoute('admin.front-desk.visitors.index'), icon: <IconMapper name="UserRoundSearch" size={20} /> },
        { name: 'Tickets', href: safeRoute('admin.front-desk.tickets.index'), icon: <IconMapper name="TicketCheck" size={20} /> },
        { name: 'Front Desk Settings', href: safeRoute('admin.front-desk.settings'), icon: <IconMapper name="Settings2" size={20} /> },
      ],
    },
    {
      title: 'Marketing',
      collapsible: true,
      items: [
        { name: 'Marketing', href: safeRoute('admin.marketing'), icon: <IconMapper name="Megaphone" size={20} /> },
        { name: 'Campaigns', href: safeRoute('admin.marketing.campaigns.index'), icon: <IconMapper name="Send" size={20} /> },
        { name: 'Leads', href: safeRoute('admin.marketing.leads.index'), icon: <IconMapper name="UserRoundPlus" size={20} /> },
        { name: 'Marketing Analytics', href: safeRoute('admin.marketing.analytics'), icon: <IconMapper name="ChartNoAxesCombined" size={20} /> },
        { name: 'Marketing Settings', href: safeRoute('admin.marketing.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      title: 'Business Development',
      collapsible: true,
      items: [
        { name: 'Business Development', href: safeRoute('admin.business-dev'), icon: <IconMapper name="BriefcaseBusiness" size={20} /> },
        { name: 'Business Operations', href: safeRoute('admin.business-dev.ops'), icon: <IconMapper name="Activity" size={20} /> },
        { name: 'Events', href: safeRoute('admin.business-dev.events.index'), icon: <IconMapper name="CalendarDays" size={20} /> },
        { name: 'Contracts', href: safeRoute('admin.business-dev.contracts.index'), icon: <IconMapper name="FileSignature" size={20} /> },
        { name: 'Commissions', href: safeRoute('admin.business-dev.commissions.index'), icon: <IconMapper name="BadgeDollarSign" size={20} /> },
        { name: 'Incentive Management', href: safeRoute('admin.business-dev.incentives.index'), icon: <IconMapper name="Award" size={20} /> },
        { name: 'Business Development Settings', href: safeRoute('admin.business-dev.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      title: 'Loyalty',
      collapsible: true,
      items: [
        { name: 'Dashboard', href: safeRoute('admin.loyalty.dashboard'), icon: <IconMapper name="Gift" size={20} /> },
        { name: 'Rules', href: safeRoute('admin.loyalty.rules'), icon: <IconMapper name="Settings2" size={20} /> },
        { name: 'Tiers', href: safeRoute('admin.loyalty.tiers'), icon: <IconMapper name="Award" size={20} /> },
        { name: 'Rewards', href: safeRoute('admin.loyalty.rewards'), icon: <IconMapper name="Ticket" size={20} /> },
        { name: 'Loyalty Settings', href: safeRoute('admin.loyalty.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      title: 'People & Management',
      collapsible: true,
      items: [
        { name: 'HR Overview', href: safeRoute('admin.dashboard.hr-metrics'), icon: <IconMapper name="Users" size={20} /> },
        { name: 'Analytics', href: safeRoute('admin.dashboard.analytics'), icon: <IconMapper name="ChartNoAxesCombined" size={20} /> },
        { name: 'Incentives', href: safeRoute('admin.dashboard.incentives'), icon: <IconMapper name="Award" size={20} /> },
        { name: 'Users', href: safeRoute('admin.users.index'), icon: <IconMapper name="Users" size={20} /> },
        { name: 'Modules', href: safeRoute('admin.modules.index'), icon: <IconMapper name="Blocks" size={20} /> },
        ...(ctx.isSuperAdmin
          ? [{ name: 'Client Users', href: safeRoute('admin.client-users.index'), icon: <IconMapper name="UserRoundCog" size={20} /> } satisfies NavItem]
          : []),
        { name: 'Reports', href: safeRoute('admin.reports.index'), icon: <IconMapper name="BarChart3" size={20} /> },
        {
          name: 'Contract Archive',
          href: safeRoute('admin.contracts.archive'),
          icon: <IconMapper name="Archive" size={20} />,
        },
        { name: 'Settings', href: safeRoute('admin.settings.index'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      title: 'Tools',
      items: [
        {
          name: 'Messaging',
          href: safeRoute('messages.conversations.index'),
          icon: <IconMapper name="MessageSquareText" size={20} />,
          badge: numericBadge(counters, 'notifications_unread'),
        },
      ],
    },
  ];

  return sections;
}
