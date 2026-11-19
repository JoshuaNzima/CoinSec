import React, { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { useNotification } from '@/Providers/NotificationProvider';
import type { NotificationType } from '@/Providers/NotificationProvider';
import type { Page } from '@inertiajs/core';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNotificationType(value: unknown): value is NotificationType {
  return value === 'info' || value === 'success' || value === 'error' || value === 'warning';
}

function isFlashResolver(value: unknown): value is () => unknown {
  return typeof value === 'function';
}

export default function FlashBridge({ initialPage }: { initialPage: Page }) {
  const { push } = useNotification();
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    const processPageProps = (pageProps: Record<string, unknown>) => {
      const flash = isRecord(pageProps.flash) ? pageProps.flash : {};
      const toasts = Array.isArray(pageProps.toasts) ? pageProps.toasts : [];
      const legacy: Array<{ message: string; type: NotificationType }> = [];
      const success = isFlashResolver(flash.success) ? flash.success() : flash.success;
      const error = isFlashResolver(flash.error) ? flash.error() : flash.error;
      const info = isFlashResolver(flash.info) ? flash.info() : flash.info;
      const warning = isFlashResolver(flash.warning) ? flash.warning() : flash.warning;
      if (success) legacy.push({ message: String(success), type: 'success' });
      if (error) legacy.push({ message: String(error), type: 'error' });
      if (info) legacy.push({ message: String(info), type: 'info' });
      if (warning) legacy.push({ message: String(warning), type: 'warning' });

      const list: unknown[] = [...toasts, ...legacy];
      if (list.length === 0) return;

      for (const toast of list) {
        if (!isRecord(toast)) continue;
        const { message, type } = toast;
        const key = JSON.stringify({ m: message, t: type });
        if (!message || seen.current.has(key)) continue;
        seen.current.add(key);
        push(String(message), isNotificationType(type) ? type : 'info');
      }
    };

    processPageProps(initialPage.props);
    return router.on('navigate', (event) => processPageProps(event.detail.page.props));
  }, [initialPage, push]);

  return null;
}
