import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getBusinessDevSections(ctx: LayoutContext): NavSection[] {
  const sections: NavSection[] = [
    {
      title: 'Business',
      items: [
        { name: 'Overview', href: safeRoute('admin.business-dev'), icon: <IconMapper name="Handshake" size={20} /> },
        {
          name: 'Contracts',
          href: safeRoute('admin.business-dev.contracts.index'),
          icon: <IconMapper name="FileText" size={20} />,
        },
        {
          name: 'Commissions',
          href: safeRoute('admin.business-dev.commissions.index'),
          icon: <IconMapper name="BadgeDollarSign" size={20} />,
        },
        {
          name: 'Incentives',
          href: safeRoute('admin.business-dev.incentives.index'),
          icon: <IconMapper name="Award" size={20} />,
        },
        {
          name: 'Reports',
          href: safeRoute('admin.reports.index'),
          icon: <IconMapper name="FileBarChart" size={20} />,
        },
        {
          name: 'Settings',
          href: safeRoute('admin.business-dev.settings'),
          icon: <IconMapper name="Settings" size={20} />,
        },
      ],
    },
    {
      title: 'K9 Unit',
      items: [
        {
          name: 'K9 Dashboard',
          href: safeRoute('admin.business-dev.k9.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        { name: 'K9 Dogs', href: safeRoute('admin.business-dev.k9.dogs'), icon: <IconMapper name="Dog" size={20} /> },
        {
          name: 'K9 Handlers',
          href: safeRoute('admin.business-dev.k9.handlers'),
          icon: <IconMapper name="User" size={20} />,
        },
        {
          name: 'K9 Deployments',
          href: safeRoute('admin.business-dev.k9.deployments'),
          icon: <IconMapper name="MapPin" size={20} />,
        },
      ],
    },
  ];

  if (!ctx.isAdminUser) {
    sections.push({
      title: 'Requisitions',
      items: [
        {
          name: 'My Requisitions',
          href: safeRoute('requisitions.index'),
          icon: <IconMapper name="ClipboardList" size={20} />,
        },
      ],
    });
  }

  return sections;
}
