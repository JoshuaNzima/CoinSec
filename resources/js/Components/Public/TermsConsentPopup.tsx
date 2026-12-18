import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { safeRoute } from '@/utils/route';

interface Props {
  open: boolean;
  /** The current Terms version the visitor is being asked to agree to. */
  version: string;
  /** Record agreement to the current version. */
  onAgree: () => void;
  /** Dismiss without agreeing, for this visit only. */
  onDismiss: () => void;
}

/**
 * The first-visit Terms-of-Use agreement popup on the public website. Shown
 * once per browser (and again after the terms materially change). Agreement is
 * recorded against the current version.
 */
export default function TermsConsentPopup({ open, version, onAgree, onDismiss }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onDismiss())}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="FileText" size={20} className="text-coin-600 dark:text-coin-400" />
            Before you continue
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-3">
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Welcome to Coin Security. Please take a moment to review our Terms of Use, which govern your use of this
            website and our client portal.
          </p>
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            By selecting <span className="font-medium text-gray-900 dark:text-gray-100">I agree</span>, you confirm that
            you have read and accept these Terms. You can read the full document at any time on our{' '}
            <Link
              href={safeRoute('public.terms')}
              className="font-medium text-coin-700 underline decoration-coin-600/40 underline-offset-2 hover:text-coin-600 dark:text-coin-300 dark:hover:text-coin-100"
            >
              Terms of Use
            </Link>{' '}
            page.
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Terms version {version}.</p>
        </DialogBody>

        <DialogFooter>
          <button
            type="button"
            onClick={onDismiss}
            className="touch-target-min inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={onAgree}
            className="touch-target-min inline-flex items-center justify-center gap-1.5 rounded-md bg-coin-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
          >
            <IconMapper name="Check" size={16} />I agree
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
