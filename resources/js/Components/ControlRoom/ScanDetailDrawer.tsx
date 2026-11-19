import React, { useCallback, useEffect, useRef, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import ScanDetailBody from '@/Components/ControlRoom/ScanDetailBody';
import { fetchScanTagDetail } from '@/utils/scanTagApi';
import type { ScanTagDetail } from '@/types/scanTags';

interface ScanDetailDrawerProps {
  /** The scan to open, or null when the drawer is closed. */
  scanTagId: number | null;
  onClose: () => void;
}

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * The side drawer that shows one scan in full.
 *
 * It fetches on its own rather than riding on the page props, so opening a row
 * costs one request and never re-renders the list behind it. That also means it
 * owns its own loading and error states - a failed fetch must say so, not show
 * an empty panel.
 */
export function ScanDetailDrawer({ scanTagId, onClose }: ScanDetailDrawerProps) {
  const [detail, setDetail] = useState<ScanTagDetail | null>(null);
  const [status, setStatus] = useState<LoadStatus>('idle');
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const isOpen = scanTagId !== null;

  useEffect(() => {
    if (scanTagId === null) {
      setDetail(null);
      setStatus('idle');

      return;
    }

    let cancelled = false;

    setStatus('loading');

    fetchScanTagDetail(scanTagId)
      .then((payload) => {
        if (cancelled) {
          return;
        }

        setDetail(payload);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setDetail(null);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [scanTagId]);

  // Escape closes, and the page behind the drawer must not scroll away with it.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const retry = useCallback(() => {
    if (scanTagId === null) {
      return;
    }

    setStatus('loading');

    fetchScanTagDetail(scanTagId)
      .then((payload) => {
        setDetail(payload);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [scanTagId]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Scan detail">
      <button
        type="button"
        aria-label="Close scan detail"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-gray-900/40 backdrop-blur-sm dark:bg-black/60"
      />

      <div className="relative flex h-full w-full max-w-lg flex-col border-l border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-950">
        <header className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-gray-900 dark:text-gray-50">Scan detail</h2>
            <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
              {detail?.site?.name ?? 'Loading scan…'}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            title="Close"
            aria-label="Close scan detail"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-gray-600 transition hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <IconMapper name="X" size={16} />
            <span>Close</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {status === 'loading' ? (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2, 3, 4].map((key) => (
                <div key={key} className="h-12 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
              ))}
            </div>
          ) : null}

          {status === 'error' ? (
            <div className="flex flex-col items-center gap-3 px-2 py-10 text-center">
              <IconMapper name="AlertTriangle" size={24} className="text-red-600 dark:text-red-400" />
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">This scan could not be loaded.</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                The request failed. Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                <IconMapper name="RotateCcw" size={16} />
                <span>Try again</span>
              </button>
            </div>
          ) : null}

          {status === 'ready' && detail ? <ScanDetailBody detail={detail} /> : null}
        </div>
      </div>
    </div>
  );
}

export default ScanDetailDrawer;
