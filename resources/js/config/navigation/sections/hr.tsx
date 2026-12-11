import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getHrSections(ctx: LayoutContext): NavSection[] {
  const { counters, isClientUser, isAdminUser } = ctx;

  return [
    {
      title: 'HR',
      items: [
        { name: 'Dashboard', href: safeRoute('hr.dashboard'), icon: <IconMapper name="LayoutDashboard" size={20} /> },
        ...(!isClientUser
          ? [{ name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> }]
          : []),
        { name: 'Employees', href: safeRoute('hr.employees.index'), icon: <IconMapper name="Users" size={20} /> },
        {
          name: 'Downs',
          href: safeRoute('hr.downs.index'),
          icon: <IconMapper name="AlertTriangle" size={20} />,
          badge: numericBadge(counters, 'control_downs_active'),
        },
        { name: 'Roster', href: safeRoute('hr.leaves'), icon: <IconMapper name="Calendar" size={20} /> },
        { name: 'Careers', href: safeRoute('hr.jobs.index'), icon: <IconMapper name="Megaphone" size={20} /> },
        {
          name: 'Recruitment',
          href: safeRoute('hr.dashboard.recruitment'),
          icon: <IconMapper name="Users" size={20} />,
        },
        {
          name: 'Compensation',
          href: safeRoute('hr.compensation.index'),
          icon: <IconMapper name="DollarSign" size={20} />,
        },
        ...(ctx.roles.some((role) => ['hr', 'hr_manager', 'human_resources'].includes(role))
          ? [
              {
                name: 'Payroll Approvals',
                href: safeRoute('hr.payroll.approvals.index'),
                icon: <IconMapper name="FileCheck2" size={20} />,
              } satisfies NavItem,
            ]
          : []),
        {
          name: 'Checklists',
          href: safeRoute('hr.checklists.index'),
          icon: <IconMapper name="ClipboardCheck" size={20} />,
        },
        { name: 'Safety', href: safeRoute('hr.safety.index'), icon: <IconMapper name="Shield" size={20} /> },
        { name: 'Archived', href: safeRoute('hr.archived'), icon: <IconMapper name="Archive" size={20} /> },
        {
          name: 'Incentive Settings',
          href: safeRoute('hr.incentive-settings.index'),
          icon: <IconMapper name="Award" size={20} />,
        },
        {
          name: 'Supervisor Incentives',
          href: safeRoute('hr.supervisor-incentives.index'),
          icon: <IconMapper name="BadgeDollarSign" size={20} />,
        },
        { name: 'Settings', href: safeRoute('hr.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      title: 'Development & Benefits',
      items: [
        { name: 'Training', href: safeRoute('hr.training'), icon: <IconMapper name="GraduationCap" size={20} /> },
        { name: 'Benefits', href: safeRoute('hr.benefits.index'), icon: <IconMapper name="Gift" size={20} /> },
        { name: 'Medical', href: safeRoute('hr.medical.index'), icon: <IconMapper name="Stethoscope" size={20} /> },
        { name: 'Pensions', href: safeRoute('hr.pensions.index'), icon: <IconMapper name="Banknote" size={20} /> },
      ],
    },
    {
      title: 'Management & Compliance',
      items: [
        { name: 'Policies', href: safeRoute('hr.policies.index'), icon: <IconMapper name="FileText" size={20} /> },
        {
          name: 'Disciplinary',
          href: safeRoute('hr.disciplinary.index'),
          icon: <IconMapper name="AlertTriangle" size={20} />,
        },
      ],
    },
    {
      title: 'Tools',
      items: [
        ...(!isAdminUser
          ? [
              {
                name: 'My Requisitions',
                href: safeRoute('requisitions.index'),
                icon: <IconMapper name="ClipboardList" size={20} />,
                badge: numericBadge(counters, 'requisitions_my_open'),
              } satisfies NavItem,
            ]
          : []),
        { name: 'Budget Requests', href: safeRoute('budgets.index'), icon: <IconMapper name="PieChart" size={20} /> },
      ],
    },
  ];
}
