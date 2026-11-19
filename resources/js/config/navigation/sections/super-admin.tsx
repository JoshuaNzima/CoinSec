import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getSuperAdminSections(ctx: LayoutContext): NavSection[] {
  const { counters } = ctx;

  return [
    {
      title: 'Main',
      items: [
        {
          name: 'Dashboard',
          href: safeRoute('superadmin.dashboard'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
      ],
    },
    {
      title: 'Modules',
      items: [
        { name: 'HR', href: safeRoute('superadmin.hr.index'), icon: <IconMapper name="Users2" size={20} /> },
        { name: 'Finance', href: safeRoute('superadmin.finance.index'), icon: <IconMapper name="Wallet" size={20} /> },
        {
          name: 'Clients',
          href: safeRoute('superadmin.clients.index'),
          icon: <IconMapper name="Building2" size={20} />,
        },
        {
          name: 'Control Room',
          href: safeRoute('superadmin.control-room.index'),
          icon: <IconMapper name="Monitor" size={20} />,
          badge: numericBadge(counters, 'control_downs_active'),
        },
        { name: 'Assets', href: safeRoute('superadmin.assets.index'), icon: <IconMapper name="Boxes" size={20} /> },
        {
          name: 'Reports',
          href: safeRoute('superadmin.reports.index'),
          icon: <IconMapper name="BarChart3" size={20} />,
        },
        { name: 'Modules', href: safeRoute('superadmin.modules'), icon: <IconMapper name="Puzzle" size={20} /> },
      ],
    },
    {
      title: 'Management',
      items: [
        { name: 'Users', href: safeRoute('superadmin.users'), icon: <IconMapper name="Users" size={20} /> },
        {
          name: 'Client Users',
          href: safeRoute('admin.client-users.index'),
          icon: <IconMapper name="UserCog" size={20} />,
        },
        { name: 'Security', href: safeRoute('superadmin.security'), icon: <IconMapper name="Shield" size={20} /> },
        {
          name: 'Support Chats',
          href: safeRoute('control-room.chats.index'),
          icon: <IconMapper name="Headphones" size={20} />,
          badge: numericBadge(counters, 'chat_transfers_pending'),
        },
        { name: 'AI Settings', href: safeRoute('superadmin.ai-settings'), icon: <IconMapper name="Bot" size={20} /> },
        { name: 'Settings', href: safeRoute('superadmin.settings'), icon: <IconMapper name="Settings" size={20} /> },
        { name: 'Backup', href: safeRoute('superadmin.backup'), icon: <IconMapper name="HardDrive" size={20} /> },
      ],
    },
    {
      title: 'Tools',
      items: [
        {
          name: 'System Health',
          href: safeRoute('superadmin.maintenance'),
          icon: <IconMapper name="Server" size={20} />,
        },
        { name: 'Logs', href: safeRoute('superadmin.logs'), icon: <IconMapper name="FileText" size={20} /> },
        { name: 'Audit Trail', href: safeRoute('superadmin.audit'), icon: <IconMapper name="Search" size={20} /> },
        { name: 'Cache', href: safeRoute('superadmin.cache'), icon: <IconMapper name="Trash2" size={20} /> },
      ],
    },
  ];
}
