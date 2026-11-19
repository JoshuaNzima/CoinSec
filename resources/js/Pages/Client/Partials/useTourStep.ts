import { useEffect, useRef, useState } from 'react';
import type { Rect } from './SpotlightOverlay';

/**
 * Measures a target element's bounding rect in viewport coordinates.
 *
 * - Returns `null` when there is no selector, the element does not exist,
 *   or the element is currently outside the viewport.
 * - Re-measures on window scroll + resize so the spotlight follows the
 *   target while the tour auto-scrolls the page.
 * - Settles for a short delay before the first measurement so the layout
 *   (fonts/images) has a chance to stabilise.
 */
export function useTourStep(selector: string | null, enabled: boolean): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      setRect(null);
      return;
    }

    setRect(null);

    const measure = () => {
      if (!selector) {
        setRect(null);
        return;
      }
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const onScreen = r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;

      if (!onScreen) {
        setRect(null);
        return;
      }

      setRect({
        top: r.top,
        left: r.left,
        width: Math.max(r.width, 1),
        height: Math.max(r.height, 1),
      });
    };

    timerRef.current = window.setTimeout(measure, 300);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [enabled, selector]);

  return rect;
}
