import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getTrainingSections(ctx: LayoutContext): NavSection[] {
  return [
    {
      title: 'Training',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('training.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        {
          name: 'Trainees',
          href: safeRoute('training.trainees.index'),
          icon: <IconMapper name="GraduationCap" size={20} />,
        },
        {
          name: 'Attendance',
          href: safeRoute('training.attendance.index'),
          icon: <IconMapper name="CalendarCheck" size={20} />,
        },
      ],
    },
    {
      title: 'Programs',
      items: [
        {
          name: 'Crash Courses',
          href: safeRoute('training.crash-courses.index'),
          icon: <IconMapper name="Zap" size={20} />,
        },
        {
          name: 'Refreshers',
          href: safeRoute('training.refreshers.index'),
          icon: <IconMapper name="RefreshCw" size={20} />,
        },
        {
          name: 'Regimens',
          href: safeRoute('training.regimens.index'),
          icon: <IconMapper name="ClipboardList" size={20} />,
        },
        {
          name: 'Refresher Guards',
          href: safeRoute('training.trainer-guards.index'),
          icon: <IconMapper name="UserCheck" size={20} />,
        },
        {
          name: 'Guards Directory',
          href: safeRoute('training.guards.index'),
          icon: <IconMapper name="Shield" size={20} />,
        },
      ],
    },
    {
      title: 'Tools',
      items: [
        ...(!ctx.isAdminUser
          ? [
              {
                name: 'My Requisitions',
                href: safeRoute('requisitions.index'),
                icon: <IconMapper name="ClipboardList" size={20} />,
              } satisfies NavItem,
            ]
          : []),
        { name: 'Budget Requests', href: safeRoute('budgets.index'), icon: <IconMapper name="PieChart" size={20} /> },
      ],
    },
  ];
}
