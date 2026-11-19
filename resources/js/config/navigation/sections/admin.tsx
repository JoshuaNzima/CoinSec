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
      title: 'Main',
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
      items: [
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
      items: [
        { name: 'Payments', href: safeRoute('admin.payments.index'), icon: <IconMapper name="Wallet" size={20} /> },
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
        { name: 'Budgets', href: safeRoute('budgets.index'), icon: <IconMapper name="PieChart" size={20} /> },
      ],
    },
    {
      title: 'Loyalty',
      items: [
        { name: 'Dashboard', href: safeRoute('admin.loyalty.dashboard'), icon: <IconMapper name="Gift" size={20} /> },
        { name: 'Rules', href: safeRoute('admin.loyalty.rules'), icon: <IconMapper name="Settings2" size={20} /> },
        { name: 'Tiers', href: safeRoute('admin.loyalty.tiers'), icon: <IconMapper name="Award" size={20} /> },
        { name: 'Rewards', href: safeRoute('admin.loyalty.rewards'), icon: <IconMapper name="Ticket" size={20} /> },
      ],
    },
    {
      title: 'Management',
      items: [
        { name: 'Users', href: safeRoute('admin.users.index'), icon: <IconMapper name="Users" size={20} /> },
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
        { name: 'QR Codes', href: safeRoute('admin.qr-codes.index'), icon: <IconMapper name="QrCode" size={20} /> },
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
