import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { PageHero } from '@/Components/ui/page-hero';

interface SuperAdminPageHeaderProps {
  title: string;
  description: string;
  iconName: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

export default function SuperAdminPageHeader({
  title,
  description,
  iconName,
  eyebrow = 'SYSTEM ADMINISTRATION',
  actions,
}: SuperAdminPageHeaderProps) {
  return (
    <PageHero
      eyebrow={eyebrow}
      title={title}
      description={description}
      icon={<IconMapper name={iconName} size={22} />}
      actions={actions}
    />
  );
}
