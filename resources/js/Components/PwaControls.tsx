import React, { useEffect, useRef, useState } from 'react';
import { applyUpdate } from '@/pwa';

type BeforeInstallPromptEvent = Event & {
  prompt: () => void | Promise<void>;
  userChoice: Promise<unknown>;
};

const INSTALL_DISMISS_SESSION_KEY = 'coinsec:pwa-install-dismissed';

function isBeforeInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return (
    'prompt' in event &&
    typeof event.prompt === 'function' &&
    'userChoice' in event &&
    typeof event.userChoice === 'object' &&
    event.userChoice !== null &&
    'then' in event.userChoice &&
    typeof event.userChoice.then === 'function'
  );
}

export default function PwaControls() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    function onUpdateAvailable() {
      setUpdateAvailable(true);
    }
    function onOffline() {
      setIsOffline(true);
    }
    function onOnline() {
      setIsOffline(false);
    }

    function onBeforeInstallPrompt(event: Event) {
      if (!isBeforeInstallPromptEvent(event)) return;
      event.preventDefault();
      deferredPrompt.current = event;
      setCanInstall(window.sessionStorage.getItem(INSTALL_DISMISS_SESSION_KEY) !== '1');
    }
    function onAppInstalled() {
      setCanInstall(false);
      deferredPrompt.current = null;
      window.sessionStorage.removeItem(INSTALL_DISMISS_SESSION_KEY);
    }

    window.addEventListener('pwa:update-available', onUpdateAvailable);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('pwa:update-available', onUpdateAvailable);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const doInstall = async () => {
    const promptEvent = deferredPrompt.current;
    if (!promptEvent) return;
    await promptEvent.prompt();
    try {
      await promptEvent.userChoice;
    } finally {
      deferredPrompt.current = null;
      setCanInstall(false);
    }
  };

  const doUpdate = async () => {
    await applyUpdate();
  };

  const doReload = () => window.location.reload();
  const dismissInstall = () => {
    window.sessionStorage.setItem(INSTALL_DISMISS_SESSION_KEY, '1');
    deferredPrompt.current = null;
    setCanInstall(false);
  };

  const showBar = updateAvailable || isOffline || canInstall;
  if (!showBar) return null;

  return (
    <div className="fixed left-4 right-4 top-4 z-50 max-w-[calc(100vw-2rem)] lg:bottom-4 lg:left-auto lg:right-4 lg:top-auto">
      <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-red-200 bg-white p-3 text-gray-800 shadow-lg">
        {isOffline && <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">Offline</span>}
        {updateAvailable && (
          <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">Update available</span>
        )}
        {canInstall && (
          <span className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-800">Installable</span>
        )}
        <div className="h-5 w-px bg-red-200 mx-1" />
        <button onClick={doReload} className="min-h-11 rounded bg-gray-100 px-2 py-1 text-xs hover:bg-gray-200">
          Reload
        </button>
        {canInstall && (
          <button
            onClick={doInstall}
            className="min-h-11 rounded bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-700"
          >
            Install
          </button>
        )}
        {canInstall && (
          <button
            type="button"
            onClick={dismissInstall}
            className="min-h-11 rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          >
            Not now
          </button>
        )}
        {updateAvailable && (
          <button
            onClick={doUpdate}
            className="min-h-11 rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
          >
            Update
          </button>
        )}
      </div>
    </div>
  );
}
