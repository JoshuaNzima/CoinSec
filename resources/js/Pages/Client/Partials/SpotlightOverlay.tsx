import React from 'react';

// ── Types ────────────────────────────────────────────────────────────

export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SpotlightOverlayProps {
  rect: Rect | null;
}

const KEYFRAMES = `
@keyframes tour-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 106, 95, 0.55); }
  50%      { box-shadow: 0 0 0 14px rgba(255, 106, 95, 0); }
}
`;

/**
 * Full-screen dim layer with a "hole" cut out around the highlighted
 * element, plus a pulsing red accent ring.
 *
 * When `rect` is null, the whole screen is dimmed (centered steps).
 * The hole is positioned with viewport coordinates via getBoundingClientRect
 * so it tracks the target even while the page scrolls (re-measured by the
 * tour driver on scroll/resize).
 */
export default function SpotlightOverlay({ rect }: SpotlightOverlayProps) {
  return (
    <>
      <style>{KEYFRAMES}</style>

      {/* Base dim */}
      <div aria-hidden="true" className="fixed inset-0 bg-slate-950/80" />

      {/* Hole: dims everything except the target */}
      {rect && (
        <div
          aria-hidden="true"
          className="absolute rounded-[16px] border-2 border-white/90"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.84)',
            transition: 'top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease',
          }}
        />
      )}

      {/* Pulsing accent ring */}
      {rect && (
        <div
          aria-hidden="true"
          className="absolute rounded-[18px] border-[3px] border-coin-500"
          style={{
            top: rect.top - 9,
            left: rect.left - 9,
            width: rect.width + 18,
            height: rect.height + 18,
            animation: 'tour-pulse 1.6s ease-in-out infinite',
            transition: 'top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease',
          }}
        />
      )}
    </>
  );
}
