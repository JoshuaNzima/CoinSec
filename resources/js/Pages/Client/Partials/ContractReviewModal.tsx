import React, { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import SignaturePad from './SignaturePad';
import type { ContractModalMode } from './contractStatus';
import { safeRoute } from '@/utils/route';

interface ContractReviewModalProps {
  contract: {
    id: number;
    title: string | null;
    file_path?: string | null;
    term_years?: number;
  };
  clientName: string;
  onClose: () => void;
  /** Defaults to `review`, so existing callers keep the full signing flow. */
  mode?: ContractModalMode;
}

type ViewTab = 'view' | 'sign';

interface ContractContent {
  pages: string[];
}

/**
 * Formats a single extracted page into display paragraphs. The extractor
 * often drops inter-word spaces, so we split on blank lines first, then
 * fall back to line-by-line paragraphs.
 */
function formatPage(text: string): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  if (paragraphs.length > 0) {
    return paragraphs;
  }

  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Full-screen contract modal. Two modes, one document:
 *
 *   review (default) - shown after the onboarding tutorial and from every
 *                      "Review & Sign" affordance. Read, sign, record a hard
 *                      copy, or defer.
 *   view             - read-only, opened from the dashboard ribbon and the
 *                      "My Contract" page. Same inline reader and downloads,
 *                      but no sign tab and no decision footer, so opening the
 *                      contract to read it can never resolve it by accident.
 *
 * The "View contract" tab renders the extracted contract text inline so the
 * user never has to download a PDF just to read it. Downloading the PDF is
 * available as an explicit, optional action for offline reading. If the PDF
 * has no extractable text layer (e.g. a scanned document) the viewer falls
 * back to the embedded PDF iframe.
 */
export default function ContractReviewModal({
  contract,
  clientName,
  onClose,
  mode = 'review',
}: ContractReviewModalProps) {
  /** Read-only: the modal was opened to look at the contract, not resolve it. */
  const isViewOnly = mode === 'view';

  const [tab, setTab] = useState<ViewTab>('view');
  const [signedByName, setSignedByName] = useState('');
  const [signature, setSignature] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [processing, setProcessing] = useState<'sign' | 'remind' | 'hardcopy' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmedHardCopy, setConfirmedHardCopy] = useState(false);
  const [hardCopyDate, setHardCopyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [signedSuccess, setSignedSuccess] = useState(false);

  // ── Inline contract content ────────────────────────────────────────
  const [content, setContent] = useState<ContractContent | null>(null);
  const [contentError, setContentError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch(safeRoute('client.contracts.content', contract.id), {
      headers: { Accept: 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: ContractContent) => {
        if (cancelled) return;
        setContent(data);
        setContentError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setContent(null);
        setContentError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [contract.id]);

  // ── Accessibility: focus the dialog on open, close on Escape ───────
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const viewUrl = safeRoute('client.contracts.view', contract.id);
  const downloadUrl = safeRoute('client.contracts.download', contract.id);

  const termYears = contract.term_years || 1;

  const canSign = tab === 'sign' && signedByName.trim().length > 0 && signature !== null && agreed;

  const handleSign = () => {
    if (!canSign || processing) return;
    setProcessing('sign');
    setError(null);

    router.post(
      safeRoute('client.contracts.sign', contract.id),
      { signed_by_name: signedByName.trim(), signature_data: signature },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSignedSuccess(true);
          setProcessing(null);
        },
        onError: (errs) => {
          setProcessing(null);
          setError(Object.values(errs)[0] || 'Something went wrong while signing. Please try again.');
        },
      },
    );
  };

  const handleRemindLater = () => {
    if (processing) return;
    setProcessing('remind');
    setError(null);

    router.post(
      safeRoute('client.contracts.remind-later', contract.id),
      {},
      {
        preserveScroll: true,
        onSuccess: () => onClose(),
        onError: (errs) => {
          setProcessing(null);
          setError(Object.values(errs)[0] || 'Could not defer the contract. Please try again.');
        },
      },
    );
  };

  const handleHardCopy = () => {
    if (!confirmedHardCopy || processing) return;
    setProcessing('hardcopy');
    setError(null);

    router.post(
      safeRoute('client.contracts.hard-copy', contract.id),
      { signed_by_name: signedByName.trim() || undefined, signed_at: hardCopyDate },
      {
        preserveScroll: true,
        onSuccess: () => onClose(),
        onError: (errs) => {
          setProcessing(null);
          setError(Object.values(errs)[0] || 'Could not record your hard copy. Please try again.');
        },
      },
    );
  };

  const hasInlineContent = content !== null && content.pages.length > 0;

  const contractTitle = contract.title || 'Security Services Agreement';

  /** Header copy: in read-only mode this is a reader, not a signing prompt. */
  const heading = signedSuccess ? 'Contract Signed' : isViewOnly ? contractTitle : 'Please review & sign your contract';
  const subheading = isViewOnly ? clientName : `${clientName} · ${contractTitle}`;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-review-title"
      className="fixed inset-0 z-[110] flex flex-col bg-gray-950/90 backdrop-blur-sm outline-none"
    >
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-coin-600 text-white rounded-xl shadow-md shrink-0">
            <IconMapper name="FileCheck" size={22} />
          </div>
          <div className="min-w-0">
            <h2
              id="contract-review-title"
              className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100 truncate"
            >
              {heading}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{subheading}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isViewOnly ? 'Close' : 'Close and finish later'}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-200 dark:hover:bg-gray-800 rounded-lg transition-colors shrink-0"
        >
          <IconMapper name="X" size={18} />
        </button>
      </div>

      {/* ── Body ───────────────────────────────────────────────────── */}
      {signedSuccess ? (
        /* ── Success state ────────────────────────────────────────── */
        <div className="flex-1 overflow-y-auto flex items-start justify-center p-6">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-4">
              <IconMapper name="CheckCircle" size={36} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Contract signed successfully!</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Thank you, <strong>{signedByName.trim()}</strong>. Your signed copy has been archived and sent to Coin
              Security. Your copy is also available on the dashboard.
            </p>
            <div className="mt-6 space-y-3">
              <a
                href={downloadUrl}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-coin-700 hover:bg-coin-600 text-white text-sm font-medium rounded-lg transition-colors"
              >
                <IconMapper name="Download" size={16} />
                Download signed copy
              </a>
              <button
                onClick={onClose}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors"
              >
                Back to dashboard
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {/* ── Section bar ────────────────────────────────────────── */}
          <div
            /* A one-tab strip is furniture, so the section list only exists
               when there is actually a choice to make. */
            role={isViewOnly ? undefined : 'tablist'}
            aria-label={isViewOnly ? undefined : 'Contract review sections'}
            className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 flex items-center gap-1"
          >
            {isViewOnly ? (
              <span className="inline-flex items-center gap-1.5 px-1 py-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                <IconMapper name="Eye" size={15} />
                Contract
              </span>
            ) : (
              <>
                {[
                  { key: 'view' as ViewTab, label: 'View contract', icon: 'Eye' },
                  { key: 'sign' as ViewTab, label: 'Sign', icon: 'Pen' },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                      tab === t.key
                        ? 'border-coin-600 text-coin-600 dark:text-coin-400'
                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                    }`}
                  >
                    <IconMapper name={t.icon} size={15} />
                    {t.label}
                  </button>
                ))}
              </>
            )}
            <a
              href={viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-3 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              <IconMapper name="ExternalLink" size={14} />
              Open PDF in new tab
            </a>
          </div>

          <div className="p-4 sm:p-6">
            {tab === 'view' ? (
              /* ── Contract viewer ─────────────────────────────────── */
              <div
                /* No tablist to belong to when the modal is read-only. */
                role={isViewOnly ? undefined : 'tabpanel'}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{contractTitle}</p>
                  <a
                    href={downloadUrl}
                    className="inline-flex items-center gap-1 text-xs font-medium text-coin-600 dark:text-coin-400 hover:underline shrink-0 ml-3"
                  >
                    <IconMapper name="Download" size={13} />
                    Download PDF
                  </a>
                </div>

                {hasInlineContent ? (
                  /* Inline text rendering — no download needed to read */
                  <div className="p-5 sm:p-8 h-[65vh] overflow-y-auto bg-white dark:bg-gray-900">
                    <div className="max-w-3xl mx-auto">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                        {contractTitle}
                      </h3>
                      <div className="mt-2 h-px bg-gray-200 dark:bg-gray-700" />

                      {content!.pages.map((page, pageIdx) => (
                        <div key={pageIdx} className="mt-6">
                          <p className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 mb-2 uppercase tracking-wider">
                            Page {pageIdx + 1} of {content!.pages.length}
                          </p>
                          {formatPage(page).map((paragraph, paraIdx) => (
                            <p
                              key={paraIdx}
                              className="text-sm leading-relaxed text-gray-800 dark:text-gray-200 mb-3 whitespace-pre-wrap"
                            >
                              {paragraph}
                            </p>
                          ))}
                        </div>
                      ))}

                      <p className="mt-8 text-[11px] text-gray-400 dark:text-gray-500">
                        This is a plain-text rendering of your contract for easy reading on screen. Use the download
                        button above if you would like a copy for offline reading.
                      </p>
                    </div>
                  </div>
                ) : contentError ? (
                  /* Content failed to load → soft fallback to iframe */
                  <>
                    <iframe
                      src={`${viewUrl}#view=FitH`}
                      title="Contract PDF"
                      className="w-full h-[65vh] bg-gray-100 dark:bg-gray-900"
                    />
                    <p className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                      If the document does not display above, use “Open PDF in new tab” or download it.
                    </p>
                  </>
                ) : (
                  /* ── Loading state ────────────────────────────────── */
                  <div className="w-full h-[65vh] bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3 text-gray-500 dark:text-gray-400">
                      <span className="animate-spin w-7 h-7 border-2 border-gray-300 dark:border-gray-600 border-t-coin-600 rounded-full" />
                      <p className="text-sm">Loading contract…</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ── Sign ────────────────────────────────────────────── */
              <div role="tabpanel" className="max-w-2xl mx-auto space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Your full name
                  </label>
                  <input
                    type="text"
                    value={signedByName}
                    onChange={(e) => setSignedByName(e.target.value)}
                    placeholder="Enter your full legal name"
                    className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-coin-500 focus:border-coin-500 outline-none"
                    disabled={processing !== null}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Your signature
                  </label>
                  <SignaturePad value={signature} onChange={setSignature} disabled={processing !== null} />
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-1.5">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <IconMapper name="CalendarClock" size={16} className="text-blue-600 dark:text-blue-400" />
                    Your contract term
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    This contract runs for{' '}
                    <strong>
                      {termYears} {termYears === 1 ? 'year' : 'years'} from the date of signing
                    </strong>
                    . Unless terminated with 30 days' written notice by either party, it{' '}
                    <strong>renews automatically</strong> for a further {termYears}-year term on expiry.
                  </p>
                </div>

                <label className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-coin-600 rounded border-gray-300 dark:border-gray-600 focus:ring-coin-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    I have read and agree to the terms and conditions of this contract, including the {termYears}-year
                    term and automatic renewal, and I understand this is a legally binding digital signature.
                  </span>
                </label>

                <button
                  onClick={handleSign}
                  disabled={!canSign || processing !== null}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-coin-700 hover:bg-coin-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {processing === 'sign' ? (
                    <>
                      <span className="animate-spin w-4 h-4 border-2 border-white/40 border-t-white rounded-full" />
                      Signing…
                    </>
                  ) : (
                    <>
                      <IconMapper name="Pen" size={16} />
                      Sign contract
                    </>
                  )}
                </button>
                {!canSign && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                    Enter your name, add your signature, and tick the agreement to continue.
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
                <IconMapper name="AlertCircle" size={16} className="text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Footer actions: absent after success, and absent in read-only mode,
          where there is no decision to make. ───────────────────────── */}
      {!signedSuccess && !isViewOnly && (
        <div className="px-4 sm:px-6 py-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shrink-0">
          {confirmedHardCopy ? (
            /* Hard-copy confirmation prompt */
            <div className="max-w-3xl mx-auto flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
                <p className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                  <IconMapper name="CircleHelp" size={17} className="text-amber-500 shrink-0" />
                  You selected “already signed a hard copy”. Please enter the date the paper copy was signed.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="hard-copy-date"
                    className="text-sm font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap"
                  >
                    Date signed
                  </label>
                  <input
                    id="hard-copy-date"
                    type="date"
                    value={hardCopyDate}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setHardCopyDate(e.target.value)}
                    disabled={processing !== null}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setConfirmedHardCopy(false)}
                    disabled={processing !== null}
                    className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleHardCopy}
                    disabled={processing !== null}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    {processing === 'hardcopy' ? 'Saving…' : 'Confirm hard copy'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Three decision options */
            <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => setConfirmedHardCopy(true)}
                disabled={processing !== null}
                className="px-4 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <IconMapper name="FileText" size={15} />
                I've already signed a hard copy
              </button>
              <button
                onClick={handleRemindLater}
                disabled={processing !== null}
                className="px-4 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {processing === 'remind' ? (
                  <>
                    <span className="animate-spin w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full" />
                    Saving…
                  </>
                ) : (
                  <>
                    <IconMapper name="Clock" size={15} />
                    Remind me later
                  </>
                )}
              </button>
              <button
                onClick={handleSign}
                disabled={!canSign || processing !== null}
                className="px-4 py-2.5 bg-coin-700 hover:bg-coin-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {processing === 'sign' ? (
                  <>
                    <span className="animate-spin w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full" />
                    Signing…
                  </>
                ) : (
                  <>
                    <IconMapper name="Pen" size={15} />
                    Sign now
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
