import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import IconMapper from '@/Components/IconMapper';
import SpotlightOverlay, { Rect } from './SpotlightOverlay';
import { useTourStep } from './useTourStep';

// ── Types ────────────────────────────────────────────────────────────

interface TourStep {
  /** CSS selector of the element to highlight; null = centered step */
  selector: string | null;
  title: string;
  body: string;
  icon: string;
  /** Skip this step on < 1024px (e.g. hidden sidebar) */
  desktopOnly?: boolean;
}

interface ClientTourProps {
  clientName: string;
  welcomeMessage?: string | null;
  onDismiss: () => void;
}

// ── Step definitions (anchored to real dashboard elements) ───────────

const ALL_STEPS: TourStep[] = [
  {
    selector: null,
    title: 'Welcome to your Client Dashboard',
    body: 'We’ll walk you through the essentials of your security dashboard. It takes less than a minute.',
    icon: 'PartyPopper',
  },
  {
    selector: 'button[aria-label="Notifications"]',
    title: 'Stay in the loop',
    body: 'Get instant alerts about incidents, reports and invoices. The bell shows a red badge whenever something needs your attention.',
    icon: 'Bell',
  },
  {
    selector: 'nav a[href*="/client/sites"]',
    title: 'Find your way around',
    body: 'Use the top menu to move around anywhere: My Sites, Reports, My Guards, Invoices and Support. Everything is one click away.',
    icon: 'LayoutDashboard',
    desktopOnly: true,
  },
  {
    selector: 'nav a[href*="/client/guards"]',
    title: 'Meet your guards',
    body: 'Open My Guards to see the team protecting each of your sites — who is assigned, who relieves them, and the standby guards ready to step in. You can call any of them directly.',
    icon: 'ShieldCheck',
    desktopOnly: true,
  },
  {
    selector: '[data-tour="stats"]',
    title: 'Your security at a glance',
    body: 'Your key numbers: active sites, assigned guards, reports this month, and open alerts.',
    icon: 'BarChart3',
  },
  {
    selector: '[data-tour="sites"]',
    title: 'My sites',
    body: 'Every site we protect for you, with location, guard count and live status.',
    icon: 'Building',
  },
  {
    selector: '[data-tour="incidents"]',
    title: 'Recent incidents',
    body: 'Any incidents at your sites, with severity and resolution status.',
    icon: 'AlertTriangle',
  },
  {
    selector: '[data-tour="invoices"]',
    title: 'Invoices & payments',
    body: 'Your billing history, payment status and amounts — all in one place.',
    icon: 'FileText',
  },
  {
    selector: '[data-tour="contacts"]',
    title: 'Important contacts',
    body: 'Your 24/7 emergency hotline and assigned CoinSec personnel. Call the hotline any time.',
    icon: 'Phone',
  },
  {
    selector: null,
    title: 'You’re all set!',
    body: 'That’s it — you’re ready to use your dashboard. Explore everything at your own pace.',
    icon: 'CheckCircle',
  },
];

// ── Animation ────────────────────────────────────────────────────────

const TOUR_ANIMATIONS = `
@keyframes tour-tooltip-in {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to   { opacity: 1; transform: none; }
}
.tour-tooltip { animation: tour-tooltip-in 0.25s ease-out; }
`;

// ── Placement helpers ────────────────────────────────────────────────

const TOOLTIP_WIDTH = 320;
const TOOLTIP_HEIGHT = 240; // estimated max height, used for clamping
const GAP = 18;

interface Placement {
  style: React.CSSProperties;
  isSheet: boolean;
}

function getPlacement(rect: Rect, isMobile: boolean): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rectRight = rect.left + rect.width;
  const rectBottom = rect.top + rect.height;

  // Mobile: always use the bottom-sheet so the target stays visible above it
  if (isMobile) {
    return { style: { position: 'absolute', left: 12, right: 12, bottom: 12 }, isSheet: true };
  }

  // Wide screen + tall target → place beside it
  if (vw >= 900 && rect.height > 260) {
    const rightSpace = vw - rectRight;
    const leftSpace = rect.left;
    if (rightSpace >= TOOLTIP_WIDTH + GAP && rightSpace >= leftSpace) {
      const top = Math.max(12, Math.min(rect.top + rect.height / 2 - TOOLTIP_HEIGHT / 2, vh - TOOLTIP_HEIGHT - 12));
      return { style: { position: 'absolute', top, left: rectRight + GAP, width: TOOLTIP_WIDTH }, isSheet: false };
    }
    if (leftSpace >= TOOLTIP_WIDTH + GAP) {
      const top = Math.max(12, Math.min(rect.top + rect.height / 2 - TOOLTIP_HEIGHT / 2, vh - TOOLTIP_HEIGHT - 12));
      return {
        style: { position: 'absolute', top, right: vw - rect.left + GAP, width: TOOLTIP_WIDTH },
        isSheet: false,
      };
    }
  }

  const below = vh - rectBottom;
  const above = rect.top;

  if (below >= 200 && below >= above) {
    const left = Math.max(12, Math.min(rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2, vw - TOOLTIP_WIDTH - 12));
    return { style: { position: 'absolute', top: rectBottom + GAP, left, width: TOOLTIP_WIDTH }, isSheet: false };
  }

  if (above >= 200) {
    const left = Math.max(12, Math.min(rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2, vw - TOOLTIP_WIDTH - 12));
    return { style: { position: 'absolute', bottom: vh - rect.top + GAP, left, width: TOOLTIP_WIDTH }, isSheet: false };
  }

  // Bottom-sheet fallback (mobile or no room in any quadrant)
  return { style: { position: 'absolute', left: 12, right: 12, bottom: 12 }, isSheet: true };
}

// ── Controls bar (shared by centered + tooltip cards) ────────────────

interface TourControlsProps {
  stepIdx: number;
  total: number;
  isLast: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
}

function TourControls({ stepIdx, total, isLast, onPrev, onNext, onSkip }: TourControlsProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
      <button
        type="button"
        onClick={onSkip}
        className="text-xs font-medium text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors px-2 py-1.5"
      >
        Skip tour
      </button>

      <div className="flex items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === stepIdx
                ? 'w-5 bg-coin-600'
                : i < stepIdx
                  ? 'w-1.5 bg-coin-300 dark:bg-coin-800'
                  : 'w-1.5 bg-gray-300 dark:bg-gray-700'
            }`}
          />
        ))}
      </div>

      <div className="flex items-center gap-2">
        {stepIdx > 0 && (
          <button
            type="button"
            onClick={onPrev}
            className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            aria-label="Previous step"
          >
            <IconMapper name="ChevronLeft" size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors shadow-md bg-coin-700 hover:bg-coin-600"
        >
          {isLast ? (
            <>
              <IconMapper name="CheckCircle" size={16} />
              Let’s go
            </>
          ) : (
            <>
              Next
              <IconMapper name="ChevronRight" size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ── Component ────────────────────────────────────────────────────────

export default function ClientTour({ clientName, welcomeMessage, onDismiss }: ClientTourProps) {
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const transitioning = useRef(false);
  const dismissed = useRef(false);
  const touchStartX = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const active = steps[stepIdx];
  const isCentered = !active?.selector;
  const rect = useTourStep(active?.selector ?? null, Boolean(active?.selector));
  const isLast = steps.length > 0 && stepIdx === steps.length - 1;

  // ── Mobile detection ────────────────────────────────────────────────
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ── Build the filtered step list once the DOM is ready ──────────────
  // The list is built exactly once on mount. Re-running it later (e.g. on
  // re-renders from a parent clock tick) would reset stepIdx back to 0 and
  // snap the tour to the first slide.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const dismissOnce = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    onDismissRef.current();
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const visible = ALL_STEPS.filter((s) => {
        if (s.desktopOnly && window.innerWidth < 1024) return false;
        if (s.selector && !document.querySelector(s.selector)) return false;
        return true;
      });
      if (visible.length === 0) {
        dismissOnce();
        return;
      }
      setSteps(visible);
      setStepIdx(0);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Navigation ──────────────────────────────────────────────────────
  const goNext = useCallback(() => {
    if (transitioning.current) return;
    transitioning.current = true;
    window.setTimeout(() => {
      transitioning.current = false;
    }, 300);

    if (dismissed.current) return;
    setStepIdx((i) => {
      if (i >= steps.length - 1) {
        // Last step → finish (defer so the button press isn't swallowed)
        window.setTimeout(dismissOnce, 50);
        return i;
      }
      return i + 1;
    });
  }, [steps.length, dismissOnce]);

  const goPrev = useCallback(() => {
    if (transitioning.current) return;
    transitioning.current = true;
    window.setTimeout(() => {
      transitioning.current = false;
    }, 300);
    setStepIdx((i) => Math.max(i - 1, 0));
  }, []);

  // ── Auto-scroll target into view on step change ─────────────────────
  useEffect(() => {
    if (!active?.selector) return;
    const el = document.querySelector(active.selector) as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const fullyVisible = r.top >= 0 && r.bottom <= window.innerHeight;
    if (!fullyVisible) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [stepIdx, active?.selector]);

  // ── Lock body scroll while the tour is active ───────────────────────
  useEffect(() => {
    if (steps.length === 0) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [steps.length]);

  // ── Move focus into the tour dialog once it is visible ──────────────
  useEffect(() => {
    if (steps.length === 0) return;
    containerRef.current?.focus();
  }, [steps.length]);

  // ── Keyboard navigation ─────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dismissed.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissOnce();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dismissOnce, goNext, goPrev]);

  // ── Swipe navigation ────────────────────────────────────────────────
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null) return;
    const dx = e.changedTouches[0].clientX - start;
    if (dx < -50) goNext();
    else if (dx > 50) goPrev();
  };

  const placement = useMemo<Placement | null>(() => {
    if (isCentered || !rect) return null;
    return getPlacement(rect, isMobile);
  }, [isCentered, rect, isMobile]);

  if (steps.length === 0) return null;

  const controlsProps = {
    stepIdx,
    total: steps.length,
    isLast,
    onPrev: goPrev,
    onNext: goNext,
    onSkip: dismissOnce,
  };

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={isCentered ? 'client-tour-title' : 'client-tour-step-title'}
      className="fixed inset-0 z-[100] outline-none"
    >
      <style>{TOUR_ANIMATIONS}</style>

      <SpotlightOverlay rect={isCentered ? null : rect} />

      {isCentered && active && (
        <div
          className="absolute inset-0 flex items-center justify-center p-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            key={`center-${stepIdx}`}
            className="tour-tooltip w-full max-w-lg bg-white dark:bg-gray-900 shadow-2xl rounded-3xl overflow-hidden"
          >
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-coin-600 text-white shadow-lg shrink-0">
                  <IconMapper name={active.icon} size={28} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-400">
                    {stepIdx === 0 ? 'Quick tour' : `Almost there`} · Step {stepIdx + 1} of {steps.length}
                  </p>
                  <h2
                    id="client-tour-title"
                    className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 leading-tight"
                  >
                    {active.title}
                  </h2>
                </div>
              </div>

              <div className="mt-5" aria-live="polite">
                {stepIdx === 0 ? (
                  <>
                    <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">
                      Welcome, <span className="text-coin-600 dark:text-coin-400">{clientName}</span>!
                    </h3>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                      {welcomeMessage || active.body}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {[
                        'Real-time security monitoring',
                        'See the guards protecting every site',
                        'Instant alerts & notifications',
                        'Invoices, reports & support in one place',
                      ].map((item) => (
                        <li key={item} className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-200">
                          <IconMapper name="CheckCircle" size={16} className="text-emerald-500 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{active.body}</p>
                )}
              </div>

              <div className="mt-6">
                <TourControls {...controlsProps} />
              </div>
            </div>
          </div>
        </div>
      )}

      {!isCentered && active && placement && rect && (
        <div
          key={`tooltip-${stepIdx}`}
          className={`tour-tooltip bg-white dark:bg-gray-900 shadow-2xl overflow-hidden ${
            placement.isSheet ? 'rounded-t-2xl' : 'rounded-2xl border border-gray-100 dark:border-gray-800'
          }`}
          style={{ ...placement.style, zIndex: 30 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="p-5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-coin-600 text-white rounded-xl shadow-md shrink-0">
                <IconMapper name={active.icon} size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-400">
                  Step {stepIdx + 1} of {steps.length}
                </p>
                <h3 id="client-tour-step-title" className="font-semibold text-gray-900 dark:text-gray-100 leading-snug">
                  {active.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={dismissOnce}
                className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-200 dark:hover:bg-gray-800 rounded-lg transition-colors shrink-0"
                aria-label="Skip tour"
              >
                <IconMapper name="X" size={16} />
              </button>
            </div>

            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 leading-relaxed" aria-live="polite">
              {active.body}
            </p>

            <div className="mt-4">
              <TourControls {...controlsProps} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
