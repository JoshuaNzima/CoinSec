import React, { useCallback, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import CookieConsentBanner from '@/Components/Public/CookieConsentBanner';
import CookieSettingsModal from '@/Components/Public/CookieSettingsModal';
import TermsConsentPopup from '@/Components/Public/TermsConsentPopup';
import {
  OPEN_COOKIE_SETTINGS_EVENT,
  defaultCookieConsent,
  readCookieConsent,
  readTermsConsent,
  writeCookieConsent,
  writeTermsConsent,
  type CookieConsentState,
} from '@/Components/Public/consentStorage';

type ConsentPageProps = PageProps & { termsVersion?: string };

/** Remembers a "Not now" on the terms popup for the rest of the browser session. */
const TERMS_DISMISS_SESSION_KEY = 'coinsec:terms-consent-dismissed';

/**
 * Owns the first-visit consent experience on the public website: the Terms of
 * Use agreement popup and the cookie consent banner + settings, plus the
 * listener that re-opens the settings from a footer link.
 *
 * Mounted once by `PublicLayout`, so it stays across Inertia navigations within
 * the public site.
 */
export default function CookieConsent() {
  const { termsVersion } = usePage<ConsentPageProps>().props;
  const version = termsVersion || '1.0';

  const [hydrated, setHydrated] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [consent, setConsent] = useState<CookieConsentState>(defaultCookieConsent);

  const maybeShowBanner = useCallback(() => {
    setBannerOpen(readCookieConsent() === null);
  }, []);

  // Decide, once on mount, which surface to show. The terms popup takes
  // precedence; the cookie banner follows once the terms step is resolved.
  useEffect(() => {
    setHydrated(true);

    const storedConsent = readCookieConsent();
    if (storedConsent) {
      setConsent(storedConsent);
    }

    const terms = readTermsConsent();
    const dismissedThisSession =
      typeof window !== 'undefined' && window.sessionStorage.getItem(TERMS_DISMISS_SESSION_KEY) === version;

    if (terms?.version !== version && !dismissedThisSession) {
      setTermsOpen(true);
      setBannerOpen(false);
    } else {
      setBannerOpen(!storedConsent);
    }

    const onOpenSettings = () => {
      setBannerOpen(false);
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpenSettings);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpenSettings);
  }, [version]);

  const persist = useCallback((next: CookieConsentState) => {
    setConsent(writeCookieConsent(next));
    setBannerOpen(false);
  }, []);

  const handleAgreeTerms = () => {
    writeTermsConsent(version);
    setTermsOpen(false);
    maybeShowBanner();
  };

  const handleDismissTerms = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(TERMS_DISMISS_SESSION_KEY, version);
    }
    setTermsOpen(false);
    maybeShowBanner();
  };

  // Don't render anything until the client has read storage, so the markup
  // matches between the server render and the first client render.
  if (!hydrated) {
    return null;
  }

  return (
    <>
      <TermsConsentPopup open={termsOpen} version={version} onAgree={handleAgreeTerms} onDismiss={handleDismissTerms} />

      {bannerOpen && (
        <CookieConsentBanner
          onAcceptAll={() =>
            persist({ essential: true, analytics: true, marketing: true, decidedAt: new Date().toISOString() })
          }
          onRejectNonEssential={() =>
            persist({ essential: true, analytics: false, marketing: false, decidedAt: new Date().toISOString() })
          }
          onOpenSettings={() => {
            setBannerOpen(false);
            setSettingsOpen(true);
          }}
        />
      )}

      <CookieSettingsModal
        open={settingsOpen}
        onOpenChange={(next) => {
          setSettingsOpen(next);
          // If the visitor backs out without ever choosing, re-offer the banner.
          if (!next) {
            maybeShowBanner();
          }
        }}
        value={consent}
        onSave={persist}
      />
    </>
  );
}
