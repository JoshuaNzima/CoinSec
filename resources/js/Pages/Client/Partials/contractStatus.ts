import type { BadgeVariant } from '@/Components/ui/badge';

/**
 * Contract status vocabulary for the client portal.
 *
 * This module is deliberately free of JSX and React. It was split out of the
 * former `contractStatus.tsx` because ESLint's
 * `react-refresh/only-export-components` cannot treat a module that exports a
 * component *and* plain values as a refreshable boundary: the status pill now
 * lives in `ContractStatusPill.tsx`, so both files stay hot-reloadable and the
 * ratchet stops counting a new violation. (core-system plan 8.1)
 */

/**
 * A contract exactly as `ClientContractResource` serialises it. The dashboard
 * ribbon and the "My Contract" page both consume this one shape, so the type
 * lives here rather than being re-declared on each screen.
 */
export interface ClientContractSummary {
  id: number;
  title: string | null;
  status: string;
  file_path: string | null;
  sent_at: string | null;
  signed_at: string | null;
  signed_by_name: string | null;
  signed_via: string | null;
  decision: string | null;
  reminded_at: string | null;
  hard_copy_confirmed_at: string | null;
  has_signed_pdf: boolean;
  signature_required: boolean;
  expires_at: string | null;
  days_remaining: number | null;
  expiry_color: string;
  auto_renew: boolean;
  term_years: number;
  terminated_at: string | null;
  created_at: string | null;
}

/**
 * How the contract modal is being used.
 *
 * `review` - the client is being asked to resolve the agreement: read it, sign
 *            it, record a hard copy or defer it.
 * `view`   - read-only: the client just wants to read or download the copy they
 *            already have.
 *
 * The modal and every screen that opens it share this one vocabulary, so no
 * caller can invent a mode the modal does not understand.
 */
export type ContractModalMode = 'review' | 'view';

/** Human labels for each contract status. */
export const CONTRACT_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  sent: 'Pending Signature',
  reminded: 'Awaiting Signature',
  signed: 'Signed',
  hard_copy: 'Signed (Hard Copy)',
  expired: 'Expired',
  renewed: 'Renewed',
};

/** Badge treatment for each contract status. */
export const CONTRACT_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  draft: 'secondary',
  sent: 'warning',
  reminded: 'warning',
  signed: 'success',
  hard_copy: 'success',
  expired: 'destructive',
  renewed: 'success',
};

/** Statuses that still owe the client a signing decision. */
export const CONTRACT_PENDING_STATUSES = ['draft', 'sent', 'reminded'];

/** Fallback term length when a contract does not state one. */
export const CONTRACT_DEFAULT_TERM_YEARS = 1;

/** Whether the client still has to sign or otherwise resolve this contract. */
export function contractNeedsReview(contract: ClientContractSummary): boolean {
  return CONTRACT_PENDING_STATUSES.includes(contract.status) || Boolean(contract.signature_required);
}

/** Whether the contract has been resolved as signed (digital or hard copy). */
export function contractIsResolved(contract: ClientContractSummary): boolean {
  return contract.status === 'signed' || contract.status === 'hard_copy';
}

/** Format an ISO timestamp as a short, readable date (or null). */
export function formatContractDate(value: string | null): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
