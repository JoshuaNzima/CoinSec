import React from 'react';
import { Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import IconMapper from '@/Components/IconMapper';
import { safeRoute } from '@/utils/route';

interface Props {
  /** Grant every optional category. */
  onAcceptAll: () => void;
  /** Keep only the strictly necessary cookies. */
  onRejectNonEssential: () => void;
  /** Open the granular category chooser. */
  onOpenSettings: () => void;
}

/**
 * The first-visit cookie banner on the public website. Presentational only -
 * the controller owns the decision logic and storage.
 */
export default function CookieConsentBanner({ onAcceptAll, onRejectNonEssential, onOpenSettings }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-3 sm:px-6 sm:pb-6"
      role="region"
      aria-label="Cookie consent"
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-coin-border bg-coin-card shadow-card-hover">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
          <div className="flex items-start gap-3 sm:flex-1">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-coin-100 text-coin-700">
              <IconMapper name="Cookie" size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-coin-text">We use cookies</p>
              <p className="mt-1 text-sm leading-relaxed text-coin-muted">
                We use strictly necessary cookies to run this site and keep sign-in secure. With your permission we
                would also like to use analytics and marketing cookies. See our{' '}
                <Link
                  href={safeRoute('public.terms')}
                  className="font-medium text-coin-accent underline decoration-coin-accent/40 underline-offset-2 hover:text-coin-accent-light"
                >
                  Terms of Use
                </Link>{' '}
                for details.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 xs:flex-row xs:flex-wrap xs:items-center sm:shrink-0 sm:justify-end">
            <button
              type="button"
              onClick={onOpenSettings}
              className="touch-target-min inline-flex items-center justify-center gap-1.5 rounded-lg border border-coin-border px-4 py-2.5 text-sm font-medium text-coin-text transition-colors hover:bg-coin-card-hover"
            >
              <IconMapper name="Settings2" size={16} />
              Customize
            </button>
            <button
              type="button"
              onClick={onRejectNonEssential}
              className="touch-target-min inline-flex items-center justify-center rounded-lg border border-coin-border px-4 py-2.5 text-sm font-medium text-coin-text transition-colors hover:bg-coin-card-hover"
            >
              Reject optional
            </button>
            <button
              type="button"
              onClick={onAcceptAll}
              className="touch-target-min inline-flex items-center justify-center gap-1.5 rounded-lg bg-coin-700 px-4 py-2.5 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-coin-600"
            >
              <IconMapper name="Check" size={16} />
              Accept all
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
