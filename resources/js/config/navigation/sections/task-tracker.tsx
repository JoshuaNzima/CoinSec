import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { NavSection, LayoutContext } from '@/config/navigation/config';
import { safeRoute } from '@/utils/route';

export function getTaskTrackerSections(_ctx: LayoutContext): NavSection[] {
  return [
    {
      title: 'Tasks',
      items: [
        { name: 'Tasks', href: safeRoute('tasks.dashboard'), icon: <IconMapper name="clipboard-list" size={20} /> },
      ],
    },
  ];
}
