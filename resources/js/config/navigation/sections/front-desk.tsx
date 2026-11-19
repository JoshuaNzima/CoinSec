import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getFrontDeskSections(ctx: LayoutContext): NavSection[] {
  const { counters, isAdminUser } = ctx;

  const badgeFromCounter = (key: string) => {
    const n = Number(counters?.[key] || 0);
    return n > 0 ? String(n) : undefined;
  };

  return [
    {
      title: 'Assistant',
      items: [
        { name: 'Overview', href: safeRoute('admin.front-desk'), icon: <IconMapper name="users-2" size={20} /> },
        {
          name: 'Visitors',
          href: safeRoute('admin.front-desk.visitors.index'),
          icon: <IconMapper name="id-card" size={20} />,
        },
        {
          name: 'Tickets',
          href: safeRoute('admin.front-desk.tickets.index'),
          icon: <IconMapper name="ticket" size={20} />,
          badge: badgeFromCounter('control_tickets_open'),
        },
        ...(!isAdminUser
          ? [
              {
                name: 'My Requisitions',
                href: safeRoute('requisitions.index'),
                icon: <IconMapper name="clipboard-list" size={20} />,
                badge: badgeFromCounter('requisitions_my_open'),
              },
            ]
          : []),
        {
          name: 'Settings',
          href: safeRoute('admin.front-desk.settings'),
          icon: <IconMapper name="settings" size={20} />,
        },
      ],
    },
  ];
}
