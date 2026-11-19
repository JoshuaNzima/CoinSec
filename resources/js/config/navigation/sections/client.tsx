import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getClientSections(_ctx: LayoutContext): NavSection[] {
  return [
    {
      title: 'Main',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('client.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        { name: 'My Sites', href: safeRoute('client.sites'), icon: <IconMapper name="Building" size={20} /> },
        { name: 'Reports', href: safeRoute('client.reports'), icon: <IconMapper name="FileText" size={20} /> },
        { name: 'My Guards', href: safeRoute('client.guards'), icon: <IconMapper name="ShieldCheck" size={20} /> },
      ],
    },
    {
      title: 'Financial',
      items: [{ name: 'Invoices', href: safeRoute('client.invoices'), icon: <IconMapper name="Receipt" size={20} /> }],
    },
    {
      title: 'Support',
      items: [{ name: 'Support', href: safeRoute('client.support'), icon: <IconMapper name="Headphones" size={20} /> }],
    },
    {
      title: 'Account',
      items: [
        { name: 'Profile', href: safeRoute('client.profile'), icon: <IconMapper name="User" size={20} /> },
        { name: 'Settings', href: safeRoute('client.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
  ];
}
