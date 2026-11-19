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
            <IconMapper name="FileText" size={20} className="text-coin-500" />
            Before you continue
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-3">
          <p className="text-sm leading-relaxed text-coin-muted">
            Welcome to Coin Security. Please take a moment to review our Terms of Use, which govern your use of this
            website and our client portal.
          </p>
          <p className="text-sm leading-relaxed text-coin-muted">
            By selecting <span className="font-medium text-coin-text">I agree</span>, you confirm that you have read and
            accept these Terms. You can read the full document at any time on our{' '}
            <Link
              href={safeRoute('public.terms')}
              className="font-medium text-coin-accent underline decoration-coin-accent/40 underline-offset-2 hover:text-coin-accent-light"
            >
              Terms of Use
            </Link>{' '}
            page.
          </p>
          <p className="text-xs text-coin-muted">Terms version {version}.</p>
        </DialogBody>

        <DialogFooter>
          <button
            type="button"
            onClick={onDismiss}
            className="touch-target-min inline-flex items-center justify-center rounded-lg border border-coin-border px-4 py-2.5 text-sm font-medium text-coin-text transition-colors hover:bg-coin-card-hover"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={onAgree}
            className="touch-target-min inline-flex items-center justify-center gap-1.5 rounded-lg bg-coin-700 px-4 py-2.5 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-coin-600"
          >
            <IconMapper name="Check" size={16} />I agree
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
