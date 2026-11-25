import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getAssetsSections(ctx: LayoutContext): NavSection[] {
  const { counters, isClientUser, isAdminUser } = ctx;

  return [
    {
      title: 'Main',
      items: [
        {
          name: 'Overview',
          href: safeRoute('assets.index'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
          badge: numericBadge(counters, 'assets_handovers_outstanding'),
        },
        ...(!isClientUser
          ? [{ name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> }]
          : []),
      ],
    },
    {
      title: 'Assets',
      items: [
        { name: 'Vehicles', href: safeRoute('assets.vehicles.index'), icon: <IconMapper name="Truck" size={20} /> },
        { name: 'Equipment', href: safeRoute('assets.equipment.index'), icon: <IconMapper name="Wrench" size={20} /> },
        {
          name: 'Handovers',
          href: safeRoute('assets.handovers.index'),
          icon: <IconMapper name="Hand" size={20} />,
          badge: numericBadge(counters, 'assets_handovers_outstanding'),
        },
        {
          name: 'Uniforms',
          href: safeRoute('assets.equipment.index', { category: 'uniform' }),
          icon: <IconMapper name="Shirt" size={20} />,
        },
        {
          name: 'Weapons',
          href: safeRoute('assets.equipment.index', { category: 'weapon' }),
          icon: <IconMapper name="Target" size={20} />,
        },
        {
          name: 'Utilization',
          href: safeRoute('assets.utilization.index'),
          icon: <IconMapper name="Activity" size={20} />,
        },
        { name: 'Fuel', href: safeRoute('assets.fuel.index'), icon: <IconMapper name="Flame" size={20} /> },
        {
          name: 'Maintenance',
          href: safeRoute('assets.maintenance.index'),
          icon: <IconMapper name="Wrench" size={20} />,
        },
        {
          name: 'Dispatches',
          href: safeRoute('assets.dispatches.index'),
          icon: <IconMapper name="Navigation" size={20} />,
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
        { name: 'Settings', href: safeRoute('assets.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
  ];
}
