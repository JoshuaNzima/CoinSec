import React from 'react';
import IconMapper from '@/Components/IconMapper';

interface ClientPageHeaderProps {
  title: string;
  subtitle: string;
  icon: string;
  actions?: React.ReactNode;
  /** Optional back-link rendered above the title (e.g. detail pages). */
  backLink?: React.ReactNode;
  /** Restrict the inner content width (e.g. detail pages use max-w-4xl). */
  containerClassName?: string;
}

/**
 * Shared page header banner for the Client Portal.
 *
 * Canonical style (applied consistently across every client page):
 * full-width, sharp-edged banner with the dark red gradient
 * `from-red-900 via-red-800 to-rose-900` + subtle dot pattern.
 */
export default function ClientPageHeader({
  title,
  subtitle,
  icon,
  actions,
  backLink,
  containerClassName = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
}: ClientPageHeaderProps) {
  return (
    <div className="bg-gradient-to-br from-red-900 via-red-800 to-rose-900 text-white">
      <div className={containerClassName}>
        <div className="py-6">
          {backLink && <div className="mb-3">{backLink}</div>}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 rounded-lg backdrop-blur-sm">
                <IconMapper name={icon} size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
                <p className="text-red-100 text-sm mt-0.5">{subtitle}</p>
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
