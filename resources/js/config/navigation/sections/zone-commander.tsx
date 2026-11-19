import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getZoneCommanderSections(ctx: LayoutContext): NavSection[] {
  return [
    {
      title: 'Zone Management',
      items: [
        { name: 'Dashboard', href: safeRoute('zone.dashboard'), icon: <IconMapper name="LayoutDashboard" size={20} /> },
        { name: 'Clients', href: safeRoute('zone.clients.index'), icon: <IconMapper name="Building2" size={20} /> },
        { name: 'Sites', href: safeRoute('zone.sites.index'), icon: <IconMapper name="MapPin" size={20} /> },
        {
          name: 'Checkpoints',
          href: safeRoute('zone.checkpoints.index'),
          icon: <IconMapper name="QrCode" size={20} />,
        },
        {
          name: 'Checkpoint QR Print',
          href: safeRoute('zone.checkpoints.bulk-print'),
          icon: <IconMapper name="Printer" size={20} />,
        },
        { name: 'Guards', href: safeRoute('zone.guards.index'), icon: <IconMapper name="Shield" size={20} /> },
        {
          name: 'Supervisors',
          href: safeRoute('zone.supervisors.index'),
          icon: <IconMapper name="UserCog" size={20} />,
        },
        { name: 'Patrols', href: safeRoute('zone.patrols.index'), icon: <IconMapper name="ScanLine" size={20} /> },
        {
          name: 'Attendance',
          href: safeRoute('zone.attendance.index'),
          icon: <IconMapper name="ClipboardList" size={20} />,
        },
        { name: 'Downs', href: safeRoute('zone.downs.index'), icon: <IconMapper name="AlertTriangle" size={20} /> },
        { name: 'Reports', href: safeRoute('zone.reports.index'), icon: <IconMapper name="BarChart3" size={20} /> },
        { name: 'Requisitions', href: safeRoute('requisitions.index'), icon: <IconMapper name="FileText" size={20} /> },
      ],
    },
  ];
}
