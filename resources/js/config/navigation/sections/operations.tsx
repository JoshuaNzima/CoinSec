import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getOperationsSections(ctx: LayoutContext): NavSection[] {
  const { isClientUser } = ctx;

  return [
    {
      title: 'Field Operations',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('operations.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        ...(!isClientUser
          ? [{ name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> }]
          : []),
        {
          name: 'Site Coverage',
          href: safeRoute('operations.coverage.index'),
          icon: <IconMapper name="Building" size={20} />,
        },
        {
          name: 'Deployments',
          href: safeRoute('operations.coverage.sites'),
          icon: <IconMapper name="MapPin" size={20} />,
        },
        {
          name: 'Guard Roster',
          href: safeRoute('operations.guards.index'),
          icon: <IconMapper name="Shield" size={20} />,
        },
        {
          name: 'Shift Roster',
          href: safeRoute('operations.shifts.index'),
          icon: <IconMapper name="Calendar" size={20} />,
        },
        // One reporting surface. Operations renders the unified `Reports/Index`
        // in `operations` mode - the same consolidation Control Room and Zone
        // Commander use - so there is a single Reports entry rather than one
        // per legacy page. The incidents and downs tables live on that page.
        {
          name: 'Reports',
          href: safeRoute('operations.reports.index'),
          icon: <IconMapper name="FileText" size={20} />,
        },
        {
          name: 'Requisitions',
          href: safeRoute('requisitions.index'),
          icon: <IconMapper name="ClipboardList" size={20} />,
        },
      ],
    },
  ];
}
