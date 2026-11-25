import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getFinanceSections(ctx: LayoutContext): NavSection[] {
  const { counters, isClientUser, isAdminUser } = ctx;
  const isFinanceUser = ctx.roles.some((role) =>
    ['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'].includes(role),
  );

  return [
    {
      title: 'Finance',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('finance.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        ...(!isClientUser
          ? [{ name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> }]
          : []),
        { name: 'Invoices', href: safeRoute('finance.invoices.index'), icon: <IconMapper name="FileText" size={20} /> },
        {
          name: 'Expenses',
          href: safeRoute('finance.expenses.index'),
          icon: <IconMapper name="CreditCard" size={20} />,
        },
        { name: 'Payroll', href: safeRoute('finance.payroll.index'), icon: <IconMapper name="Banknote" size={20} /> },
        { name: 'Analytics', href: safeRoute('finance.analytics'), icon: <IconMapper name="BarChart3" size={20} /> },
        { name: 'Reports', href: safeRoute('finance.reports'), icon: <IconMapper name="FileBarChart" size={20} /> },
        ...(isFinanceUser
          ? [
              {
                name: 'Attendance',
                href: safeRoute('finance.attendance.index'),
                icon: <IconMapper name="CalendarDays" size={20} />,
              } satisfies NavItem,
              {
                name: 'Guards',
                href: safeRoute('guards.index'),
                icon: <IconMapper name="Users" size={20} />,
              } satisfies NavItem,
            ]
          : []),
        {
          name: 'Petty Cash',
          href: safeRoute('finance.petty-cash.index'),
          icon: <IconMapper name="Wallet" size={20} />,
        },
        ...(!isClientUser
          ? [
              {
                name: 'Settings',
                href: safeRoute('finance.settings'),
                icon: <IconMapper name="Settings" size={20} />,
              } satisfies NavItem,
            ]
          : []),
      ],
    },
    {
      title: 'Management',
      items: [
        ...(isFinanceUser
          ? [
              {
                name: 'Requisitions',
                href: safeRoute('finance.requisitions.index'),
                icon: <IconMapper name="ClipboardList" size={20} />,
              } satisfies NavItem,
            ]
          : []),
        { name: 'Budgets', href: safeRoute('finance.budgets.index'), icon: <IconMapper name="PieChart" size={20} /> },
        { name: 'Budget Requests', href: safeRoute('budgets.index'), icon: <IconMapper name="ClipboardList" size={20} /> },
        { name: 'Loyalty', href: safeRoute('finance.loyalty.dashboard'), icon: <IconMapper name="Gift" size={20} /> },
      ],
    },
    {
      title: 'Tools',
      items: [
        ...(!isAdminUser && !isFinanceUser
          ? [
              {
                name: 'My Requisitions',
                href: safeRoute('requisitions.index'),
                icon: <IconMapper name="ClipboardList" size={20} />,
                badge: numericBadge(counters, 'requisitions_my_open'),
              } satisfies NavItem,
            ]
          : []),
        {
          name: 'Client Payments',
          href: safeRoute('finance.payments.index'),
          icon: <IconMapper name="CreditCard" size={20} />,
        },
        ...(!isClientUser
          ? [
              {
                name: 'Reconciliation',
                href: safeRoute('finance.reconciliation.index'),
                icon: <IconMapper name="Scale" size={20} />,
              } satisfies NavItem,
            ]
          : []),
      ],
    },
  ];
}
