import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getSupervisorSections(ctx: LayoutContext): NavSection[] {
  const { counters } = ctx;

  return [
    {
      title: 'Navigation',
      items: [
        {
          name: 'Overview',
          href: safeRoute('supervisor.overview'),
          icon: <IconMapper name="LayoutDashboard" size={20} />,
        },
        { name: 'Guards', href: safeRoute('supervisor.guards'), icon: <IconMapper name="Users" size={20} /> },
        {
          name: 'Analytics',
          href: safeRoute('supervisor.analytics'),
          // `ChartColumn` is the name lucide-react 0.544 exports; the old
          // `BarChart3` alias was dropped, so `IconMapper` could only fall back
          // to a generic grid glyph here.
          icon: <IconMapper name="ChartColumn" size={20} />,
        },
        {
          name: 'Attendance',
          href: safeRoute('supervisor.attendance'),
          icon: <IconMapper name="ClipboardList" size={20} />,
        },
        { name: 'Reports', href: safeRoute('supervisor.reports'), icon: <IconMapper name="FileText" size={20} /> },
        { name: 'Settings', href: safeRoute('supervisor.settings'), icon: <IconMapper name="Settings" size={20} /> },
      ],
    },
    {
      // The surfaces Phases 2-5 added (Supervisor Improvement Plan, section 6.1).
      title: 'Operations',
      items: [
        {
          name: 'Incidents',
          href: safeRoute('supervisor.incidents.index'),
          icon: <IconMapper name="ShieldAlert" size={20} />,
          badge: numericBadge(counters, 'supervisor_open_incidents'),
        },
        {
          name: 'Patrols',
          href: safeRoute('supervisor.patrols.index'),
          icon: <IconMapper name="ScanLine" size={20} />,
          badge: numericBadge(counters, 'supervisor_scans_today'),
        },
        {
          name: 'Shifts',
          href: safeRoute('supervisor.shifts.index'),
          icon: <IconMapper name="CalendarClock" size={20} />,
        },
      ],
    },
  ];
}
