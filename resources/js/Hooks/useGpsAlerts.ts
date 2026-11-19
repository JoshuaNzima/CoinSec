import { useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';

interface GPSMismatchEvent {
  user_id: number;
  site_id: number;
  site_name: string;
  distance_meters?: number | null;
  mismatch_count?: number;
  threshold?: number;
  window_minutes?: number;
  escalated?: boolean;
  message?: string;
  timestamp?: string;
}

/**
 * Hook to listen for GPS mismatch alerts broadcast via Echo.
 * Only subscribes when the user is on a control-room or operations page.
 *
 * Uses the global Echo instance initialised in bootstrap.ts — does NOT
 * create its own instance (which previously caused duplicate connections).
 */
export default function useGpsAlerts(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const subscribed = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const echo = (window as any).Echo;

    // If Echo is not properly configured (just a stub), skip
    if (!echo || typeof echo.private !== 'function') {
      return;
    }

    // Prevent duplicate subscriptions (React strict mode / re-renders)
    if (subscribed.current) return;

    let channel: any;
    try {
      channel = echo.private('gps-alerts');
      channel.listen('.gps.mismatch', (e: GPSMismatchEvent) => {
        const distance = typeof e.distance_meters === 'number' ? Math.round(e.distance_meters) : null;
        const count = typeof e.mismatch_count === 'number' ? e.mismatch_count : null;
        const threshold = typeof e.threshold === 'number' ? e.threshold : null;

        if (e.escalated) {
          toast.error(
            `${e.message || 'Repeated GPS mismatches detected'}\n${e.site_name}${distance !== null ? ` (${distance}m)` : ''}${count !== null && threshold !== null ? `\nAttempts: ${count}/${threshold}` : ''}`,
            { duration: 8000 },
          );
        } else {
          toast(`${e.message || 'GPS mismatch'}\n${e.site_name}${distance !== null ? ` (${distance}m)` : ''}`, {
            duration: 4000,
          });
        }
      });
      subscribed.current = true;
    } catch (err) {
      console.warn('useGpsAlerts: failed to subscribe', err);
      return;
    }

    return () => {
      try {
        channel?.stopListening('.gps.mismatch');
      } catch {}
      subscribed.current = false;
    };
  }, [enabled]);
}
