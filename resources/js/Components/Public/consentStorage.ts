/**
 * Cookie + Terms consent storage and helpers for the public website.
 *
 * The public site asks a first-time visitor to agree to the Terms of Use and
 * to choose which optional cookie categories may be set. Both decisions live in
 * `localStorage` (so they survive a reload and do not re-prompt) and the cookie
 * decision is mirrored into a first-party cookie so the server could read it.
 *
 * This module is deliberately free of React so the read/write/decide logic can
 * be unit tested and reused by any surface.
 *
 * NOTE: the file name is deliberately `consentStorage`, not `cookieConsent` -
 * a module named `cookieConsent.ts` would sit beside `CookieConsent.tsx` and
 * collide on Windows' case-insensitive filesystem.
 */

export type ConsentCategory = 'essential' | 'analytics' | 'marketing';

export interface CookieConsentState {
  /** Always granted - the site cannot function without these. */
  essential: true;
  analytics: boolean;
  marketing: boolean;
  /** ISO timestamp of when the visitor made (or last changed) the choice. */
  decidedAt: string;
}

export interface TermsConsentRecord {
  /** The Terms version the visitor agreed to. */
  version: string;
  /** ISO timestamp of the agreement. */
  agreedAt: string;
}

export interface ConsentCategoryMeta {
  id: ConsentCategory;
  title: string;
  description: string;
  /** A required category cannot be switched off. */
  required: boolean;
}

export const COOKIE_CONSENT_STORAGE_KEY = 'coinsec:cookie-consent';
export const TERMS_CONSENT_STORAGE_KEY = 'coinsec:terms-consent';

/** First-party cookie name that mirrors the cookie-consent decision. */
export const COOKIE_CONSENT_COOKIE = 'coinsec_cookie_consent';

/** Window event dispatched to open the cookie settings modal from anywhere. */
export const OPEN_COOKIE_SETTINGS_EVENT = 'coinsec:open-cookie-settings';

/** One year, in seconds - the lifetime of the consent cookie. */
export const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const CONSENT_CATEGORIES: ConsentCategoryMeta[] = [
  {
    id: 'essential',
    title: 'Strictly necessary',
    description:
      'Required for the site to work and to keep your session secure, including sign-in and form protection. These cannot be switched off.',
    required: true,
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description:
      'Help us understand how visitors use the site so we can improve it. These are only set if you allow them.',
    required: false,
  },
  {
    id: 'marketing',
    title: 'Marketing',
    description: 'Used to measure the reach of our campaigns. These are only set if you allow them.',
    required: false,
  },
];

/** The state used before a visitor has made a choice for the optional categories. */
export function defaultCookieConsent(): CookieConsentState {
  return {
    essential: true,
    analytics: false,
    marketing: false,
    decidedAt: new Date().toISOString(),
  };
}

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as T) : null;
  } catch {
    // Private browsing, storage disabled, or corrupt JSON - treat as absent.
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable - the visitor is re-prompted next visit. Acceptable.
  }
}

/** Read the stored cookie-consent decision, or null when none exists yet. */
export function readCookieConsent(): CookieConsentState | null {
  const stored = readJson<Partial<CookieConsentState>>(COOKIE_CONSENT_STORAGE_KEY);
  if (!stored || typeof stored.decidedAt !== 'string') {
    return null;
  }

  return {
    essential: true,
    analytics: Boolean(stored.analytics),
    marketing: Boolean(stored.marketing),
    decidedAt: stored.decidedAt,
  };
}

/**
 * Persist the cookie-consent decision, mirror it into the first-party cookie,
 * and return the normalised state.
 */
export function writeCookieConsent(state: CookieConsentState): CookieConsentState {
  const normalised: CookieConsentState = {
    essential: true,
    analytics: Boolean(state.analytics),
    marketing: Boolean(state.marketing),
    decidedAt: state.decidedAt || new Date().toISOString(),
  };

  writeJson(COOKIE_CONSENT_STORAGE_KEY, normalised);
  syncConsentCookie(normalised);

  return normalised;
}

/**
 * Mirror the optional-category decision into a readable first-party cookie so
 * a server surface can gate non-essential scripts. It deliberately records the
 * categories, never any personal data.
 */
export function syncConsentCookie(state: CookieConsentState): void {
  if (typeof document === 'undefined') {
    return;
  }

  try {
    const granted = (['analytics', 'marketing'] as const).filter((category) => state[category]);
    const value = encodeURIComponent(['essential', ...granted].join(','));
    document.cookie = `${COOKIE_CONSENT_COOKIE}=${value}; Max-Age=${CONSENT_COOKIE_MAX_AGE}; Path=/; SameSite=Lax`;
  } catch {
    // A blocked cookie write must not break the UI.
  }
}

/** True when the visitor has allowed the given optional category. */
export function hasConsentFor(category: ConsentCategory): boolean {
  if (category === 'essential') {
    return true;
  }

  const state = readCookieConsent();
  return state ? state[category] : false;
}

/** Read the stored Terms-of-Use agreement, or null when none exists yet. */
export function readTermsConsent(): TermsConsentRecord | null {
  const stored = readJson<Partial<TermsConsentRecord>>(TERMS_CONSENT_STORAGE_KEY);
  if (!stored || typeof stored.version !== 'string' || typeof stored.agreedAt !== 'string') {
    return null;
  }

  return { version: stored.version, agreedAt: stored.agreedAt };
}

/** Record that the visitor agreed to a specific Terms version. */
export function writeTermsConsent(version: string): TermsConsentRecord {
  const record: TermsConsentRecord = { version, agreedAt: new Date().toISOString() };
  writeJson(TERMS_CONSENT_STORAGE_KEY, record);
  return record;
}

/** Open the cookie settings modal from any surface. */
export function openCookieSettings(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}
