import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, NavItem, LayoutContext, numericBadge } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getControlRoomSections(ctx: LayoutContext): NavSection[] {
  const { counters, isClientUser, isAdminUser } = ctx;

  const overviewLinks: NavItem[] = [
    { name: 'Dashboard', href: safeRoute('control-room.dashboard'), icon: <IconMapper name="LayoutDashboard" size={20} /> },
    ...(!isClientUser ? [{ name: 'Documents', href: safeRoute('documents.index'), icon: <IconMapper name="FileText" size={20} /> }] : []),
  ];

  const operationsLinks: NavItem[] = [
    {
      name: 'Live Monitoring',
      href: safeRoute('control-room.monitoring'),
      icon: <IconMapper name="Activity" size={20} />,
    },
    {
      name: 'Scan Tags',
      href: safeRoute('control-room.scan-tags.index'),
      icon: <IconMapper name="ScanLine" size={20} />,
    },
    {
      name: 'GPS Mismatch Incidents',
      href: safeRoute('control-room.gps-mismatch-incidents.index'),
      icon: <IconMapper name="MapPin" size={20} />,
    },
    {
      name: 'Incident Management',
      href: safeRoute('control-room.incidents.index'),
      icon: <IconMapper name="AlertTriangle" size={20} />,
      badge: numericBadge(counters, 'control_incidents_open'),
    },
    {
      name: 'Tickets',
      href: safeRoute('control-room.tickets.index'),
      icon: <IconMapper name="Briefcase" size={20} />,
      badge: numericBadge(counters, 'control_tickets_open'),
    },
    {
      name: 'Flags',
      href: safeRoute('control-room.flags.index'),
      icon: <IconMapper name="Flag" size={20} />,
      badge: numericBadge(counters, 'control_flags_pending'),
    },
    {
      name: 'Downs',
      href: safeRoute('control-room.downs.index'),
      icon: <IconMapper name="Activity" size={20} />,
      badge: numericBadge(counters, 'control_downs_active'),
    },
    {
      name: 'Vehicle Dispatches',
      href: safeRoute('control-room.dispatches.index'),
      icon: <IconMapper name="Truck" size={20} />,
    },
    {
      name: 'Public Intake Triage',
      href: safeRoute('control-room.triage.intakes.index'),
      icon: <IconMapper name="Inbox" size={20} />,
    },
  ];

  const peopleLinks: NavItem[] = [
    { name: 'Guards', href: safeRoute('control-room.guards'), icon: <IconMapper name="ShieldCheck" size={20} /> },
    {
      name: 'Assignments',
      href: safeRoute('control-room.assignments.index'),
      icon: <IconMapper name="Briefcase" size={20} />,
    },
    {
      name: 'Roster Planner',
      href: safeRoute('control-room.roster.planner.index'),
      icon: <IconMapper name="CalendarCog" size={20} />,
    },
    {
      name: 'Shift Setup',
      href: safeRoute('control-room.roster.patterns.index'),
      icon: <IconMapper name="Clock" size={20} />,
    },
    {
      name: 'Attendance History',
      href: safeRoute('control-room.attendance.index'),
      icon: <IconMapper name="ClipboardList" size={20} />,
    },
    {
      name: 'Attendance Catch-up',
      href: safeRoute('control-room.attendance.catch-up'),
      icon: <IconMapper name="CalendarCheck" size={20} />,
    },
  ];

  const siteLinks: NavItem[] = [
    { name: 'Zone Management', href: safeRoute('control-room.zones.index'), icon: <IconMapper name="MapPin" size={20} /> },
    { name: 'Camera Systems', href: safeRoute('control-room.cameras.index'), icon: <IconMapper name="Camera" size={20} /> },
    { name: 'NVR Devices', href: safeRoute('control-room.cameras.nvrs.index'), icon: <IconMapper name="HardDrive" size={20} /> },
    { name: 'Clients', href: safeRoute('control-room.clients'), icon: <IconMapper name="Building2" size={20} /> },
    { name: 'Checkpoints', href: safeRoute('control-room.checkpoints.index'), icon: <IconMapper name="MapPin" size={20} /> },
    { name: 'QR Codes', href: safeRoute('control-room.qr-codes.index'), icon: <IconMapper name="QrCode" size={20} /> },
  ];

  const communicationLinks: NavItem[] = [
    {
      name: 'Messaging',
      href: safeRoute('messages.conversations.index'),
      icon: <IconMapper name="MessageSquareText" size={20} />,
    },
    {
      name: 'Emergency Alerts',
      href: safeRoute('control-room.alerts'),
      icon: <IconMapper name="AlertTriangle" size={20} />,
      badge: numericBadge(counters, 'alerts_active'),
    },
    {
      name: 'Support Chats',
      href: safeRoute('control-room.chats.index'),
      icon: <IconMapper name="Headphones" size={20} />,
      badge: numericBadge(counters, 'chat_transfers_pending'),
    },
  ];

  const managementLinks: NavItem[] = [
    { name: 'Reports', href: safeRoute('control-room.reports'), icon: <IconMapper name="BarChart2" size={20} /> },
    { name: 'Settings', href: safeRoute('control-room.settings'), icon: <IconMapper name="Settings" size={20} /> },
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
  ];

  return [
    { title: 'Overview', items: overviewLinks, collapsible: true },
    { title: 'Operations', items: operationsLinks, collapsible: true },
    { title: 'People & Scheduling', items: peopleLinks, collapsible: true },
    { title: 'Sites & Equipment', items: siteLinks, collapsible: true },
    { title: 'Communication', items: communicationLinks, collapsible: true },
    { title: 'Management', items: managementLinks, collapsible: true },
  ];
}
