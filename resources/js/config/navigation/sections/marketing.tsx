import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getMarketingSections(ctx: LayoutContext): NavSection[] {
  return [
    {
      title: 'Marketing',
      items: [
        { name: 'Overview', href: safeRoute('admin.marketing'), icon: <IconMapper name="megaphone" size={20} /> },
        { name: 'Leads', href: safeRoute('admin.marketing.leads.index'), icon: <IconMapper name="users" size={20} /> },
        {
          name: 'Analytics',
          href: safeRoute('admin.marketing.analytics'),
          icon: <IconMapper name="bar-chart-2" size={20} />,
        },
        ...(!ctx.isAdminUser
          ? [
              {
                name: 'My Requisitions',
                href: safeRoute('requisitions.index'),
                icon: <IconMapper name="clipboard-list" size={20} />,
              },
            ]
          : []),
        {
          name: 'Settings',
          href: safeRoute('admin.marketing.settings'),
          icon: <IconMapper name="settings" size={20} />,
        },
      ],
    },
  ];
}
