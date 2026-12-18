import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { CONSENT_CATEGORIES, type CookieConsentState } from '@/Components/Public/consentStorage';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The current decision, used to seed the toggles. */
  value: CookieConsentState;
  /** Persist the chosen categories. */
  onSave: (state: CookieConsentState) => void;
}

/**
 * The cookie settings dialog: a per-category chooser (essential, analytics,
 * marketing). Essential is always on and cannot be switched off.
 */
export default function CookieSettingsModal({ open, onOpenChange, value, onSave }: Props) {
  const [analytics, setAnalytics] = useState(value.analytics);
  const [marketing, setMarketing] = useState(value.marketing);

  // Re-seed the toggles each time the dialog opens, so it always reflects the
  // stored decision rather than a stale draft.
  useEffect(() => {
    if (open) {
      setAnalytics(value.analytics);
      setMarketing(value.marketing);
    }
  }, [open, value.analytics, value.marketing]);

  const toggleState = (category: 'analytics' | 'marketing', next: boolean) => {
    if (category === 'analytics') {
      setAnalytics(next);
    } else {
      setMarketing(next);
    }
  };

  const handleSave = () => {
    onSave({
      essential: true,
      analytics,
      marketing,
      decidedAt: new Date().toISOString(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="Cookie" size={20} className="text-coin-600 dark:text-coin-400" />
            Cookie settings
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="max-h-[60vh] space-y-3 overflow-y-auto">
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Choose which cookies we may set. Strictly necessary cookies are required for the site to work and cannot be
            switched off.
          </p>

          {CONSENT_CATEGORIES.map((category) => {
            const isOn = category.id === 'essential' ? true : category.id === 'analytics' ? analytics : marketing;

            return (
              <div
                key={category.id}
                className="rounded-md border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-950 dark:text-gray-100">{category.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                      {category.description}
                    </p>
                  </div>

                  {category.required ? (
                    <span className="shrink-0 bg-coin-100 px-3 py-1 text-xs font-medium text-coin-900 dark:bg-coin-900 dark:text-coin-100">
                      Always on
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={`${category.title} cookies`}
                      onClick={() => toggleState(category.id as 'analytics' | 'marketing', !isOn)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        isOn ? 'bg-coin-600 dark:bg-coin-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform bg-white shadow transition-transform ${
                          isOn ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </DialogBody>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="touch-target-min inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="touch-target-min inline-flex items-center justify-center rounded-md bg-coin-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
          >
            Save preferences
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
