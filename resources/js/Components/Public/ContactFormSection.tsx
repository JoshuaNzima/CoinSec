import React, { useState, useEffect, useCallback } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import AnimatedSection from '@/Components/Public/AnimatedSection';
import SectionHeading from '@/Components/Public/SectionHeading';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, ChevronDown, Send, Loader2, MapPin } from 'lucide-react';

type IntakeType = 'issue' | 'quote';

interface IssueSubtype {
  value: string;
  label: string;
  /** Which contextual field to show */
  context: 'none' | 'down_type' | 'category';
}

const ISSUE_TYPES: IssueSubtype[] = [
  { value: 'ticket', label: 'Service Request', context: 'none' },
  { value: 'down', label: 'Site Uncovered', context: 'down_type' },
  { value: 'incident', label: 'Incident / Emergency', context: 'category' },
];

const TABS: { key: IntakeType; label: string }[] = [
  { key: 'issue', label: 'Report an Issue' },
  { key: 'quote', label: 'General Inquiry / Quote' },
];

const fieldClass =
  'w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-600/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500';
const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';

const FAQ_DATA = [
  {
    q: 'How quickly can you deploy security services?',
    a: 'We can deploy security guards within 24-48 hours for standard requests. Emergency deployments can be arranged within hours.',
  },
  {
    q: 'Are your security guards licensed and insured?',
    a: 'Yes, all our security guards are fully licensed, bonded, and insured. They undergo extensive background checks and continuous training.',
  },
  {
    q: 'Do you offer customized security solutions?',
    a: 'Absolutely! We provide tailored security solutions based on your specific needs, property type, and risk assessment.',
  },
  {
    q: 'What areas do you service?',
    a: 'We provide security services throughout Malawi and surrounding regions including Blantyre, Lilongwe, Mzuzu, Zomba, Mangochi, and Salima.',
  },
  {
    q: 'How do I get a quote?',
    a: 'Simply fill out the General Inquiry form above or call us directly. Our team will assess your needs and provide a detailed quote within 24 hours.',
  },
];

export default function ContactFormSection() {
  const [activeIntake, setActiveIntake] = useState<IntakeType>('issue');
  const [issueSubtype, setIssueSubtype] = useState<string>('ticket');
  const [attachOpen, setAttachOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const { flash } = usePage<any>().props;

  // ── Issue form (merged: ticket / down / incident) ──
  const intake = useForm({
    type: 'ticket' as string,
    name: '',
    email: '',
    phone: '',
    location: '',
    title: '',
    category: 'complaint',
    description: '',
    down_type: 'guard_absent',
    attachments: [] as File[],
    website: '',
  });

  // ── Quote form ──
  const quote = useForm({
    name: '',
    email: '',
    phone: '',
    company: '',
    location: '',
    subject: '',
    message: '',
    service_interest: 'general',
    timeline: '',
    website: '',
  });

  // Sync intake type with issueSubtype
  useEffect(() => {
    intake.setData('type', issueSubtype);
  }, [issueSubtype]);

  const isQuoteMode = activeIntake === 'quote';

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (isQuoteMode) {
        quote.post(route('public.contact.store'), {
          onSuccess: () => {
            quote.reset('subject', 'message', 'location');
          },
        });
      } else {
        intake.post(route('public.intake.store'), {
          forceFormData: true,
          onSuccess: () => intake.reset('title', 'description', 'attachments', 'location'),
        });
      }
    },
    [isQuoteMode, intake, quote],
  );

  const activeProcessing = isQuoteMode ? quote.processing : intake.processing;
  const activeSuccess = flash?.success;
  const locationValue = isQuoteMode ? quote.data.location : intake.data.location;

  /** Which issue context dropdown to show */
  const activeContext = ISSUE_TYPES.find((it) => it.value === issueSubtype)?.context ?? 'none';

  const requestDeviceLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Location access is not available in this browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = `GPS coordinates: ${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
        if (isQuoteMode) {
          quote.setData('location', coordinates);
        } else {
          intake.setData('location', coordinates);
        }
        setIsLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. You can enter a location manually instead.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Your current location could not be determined. You can enter it manually instead.'
              : 'Location lookup timed out. Please try again or enter a location manually.',
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  };

  return (
    <section id="intake" className="bg-gray-50 py-16 dark:bg-gray-900 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <AnimatePresence>
          {activeSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              role="status"
              className="mb-6 flex items-center gap-3 rounded-lg border-l-4 border-emerald-600 bg-emerald-50 px-5 py-4 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
            >
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm font-medium">{flash.success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatedSection>
          <SectionHeading
            label="Contact Us"
            title="Let's Talk About Your Security Needs"
            description="Whether you need a quote, consultation, or immediate assistance — our team is ready 24/7."
            align="left"
          />
        </AnimatedSection>

        {/* ── Emergency banner ── */}
        <AnimatedSection delay={0.1}>
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-lg border-l-4 border-coin-600 bg-white p-5 dark:bg-gray-950 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-coin-100 text-coin-700 dark:bg-coin-900 dark:text-coin-100">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-950 dark:text-gray-100">Emergency? We're here 24/7</div>
                <div className="text-xs text-gray-600 dark:text-gray-300">
                  Call our dispatch center for immediate assistance
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="tel:+265999611711"
                className="inline-flex shrink-0 items-center gap-2 rounded-md bg-coin-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
              >
                <Phone className="w-4 h-4" /> +265 99 961 1711
              </a>
              <a
                href="https://wa.me/265999611711?text=Hi%20Coin%20Security%2C%20I%20need%20assistance."
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                WhatsApp
              </a>
            </div>
          </div>
        </AnimatedSection>

        {/* ── Intake type selector ── */}
        <div className="mb-6 mt-10">
          <div className="mb-4 text-sm text-gray-600 dark:text-gray-300">Tell us what you need help with:</div>
          <div className="grid max-w-md grid-cols-2 overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
            {TABS.map((tab) => (
              <motion.button
                key={tab.key}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setActiveIntake(tab.key)}
                className={`w-full px-3 py-3 text-sm font-semibold transition-colors ${
                  activeIntake === tab.key
                    ? 'bg-coin-700 text-white dark:bg-coin-600'
                    : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-900'
                }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-5 lg:gap-10">
          <AnimatedSection direction="left" className="lg:col-span-3">
            <form
              onSubmit={handleSubmit}
              {...{
                toolname: isQuoteMode ? 'coin_security_general_enquiry' : 'coin_security_report_issue',
                tooldescription: isQuoteMode
                  ? 'Send a general enquiry or request a security services quote from Coin Security.'
                  : 'Report a security service request, uncovered site, or incident to Coin Security.',
              }}
              className="space-y-5 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950 sm:p-8"
            >
              {/* Honeypot */}
              <input
                type="text"
                name="website"
                value={isQuoteMode ? quote.data.website : intake.data.website}
                onChange={(e) => {
                  if (isQuoteMode) quote.setData('website', e.target.value);
                  else intake.setData('website', e.target.value);
                }}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
              />

              {/* Issue subtype selector (only when in issue mode) */}
              {!isQuoteMode && (
                <div>
                  <label className={labelClass}>Issue Type *</label>
                  <select value={issueSubtype} onChange={(e) => setIssueSubtype(e.target.value)} className={fieldClass}>
                    {ISSUE_TYPES.map((it) => (
                      <option key={it.value} value={it.value}>
                        {it.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Name + Email */}
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={isQuoteMode ? quote.data.name : intake.data.name}
                    onChange={(e) => {
                      if (isQuoteMode) quote.setData('name', e.target.value);
                      else intake.setData('name', e.target.value);
                    }}
                    className={fieldClass}
                    placeholder="Your name"
                  />
                  {isQuoteMode && quote.errors.name && (
                    <div className="mt-1 text-sm text-red-700 dark:text-red-300">{quote.errors.name}</div>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={isQuoteMode ? quote.data.email : intake.data.email}
                    onChange={(e) => {
                      if (isQuoteMode) quote.setData('email', e.target.value);
                      else intake.setData('email', e.target.value);
                    }}
                    className={fieldClass}
                    placeholder="you@example.com"
                  />
                  {isQuoteMode && quote.errors.email && (
                    <div className="mt-1 text-sm text-red-700 dark:text-red-300">{quote.errors.email}</div>
                  )}
                </div>
              </div>

              {/* Phone + Company (quote) / Phone only (issue) */}
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input
                    type="tel"
                    value={isQuoteMode ? quote.data.phone : intake.data.phone}
                    onChange={(e) => {
                      if (isQuoteMode) quote.setData('phone', e.target.value);
                      else intake.setData('phone', e.target.value);
                    }}
                    className={fieldClass}
                    placeholder="+265 99 123 4567"
                  />
                </div>
                {isQuoteMode && (
                  <div>
                    <label className={labelClass}>Company Name</label>
                    <input
                      type="text"
                      value={quote.data.company}
                      onChange={(e) => quote.setData('company', e.target.value)}
                      className={fieldClass}
                      placeholder="Your company"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass} htmlFor="contact-location">
                  Location (optional)
                </label>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input
                    id="contact-location"
                    type="text"
                    maxLength={255}
                    value={locationValue}
                    onChange={(e) => {
                      setLocationError(null);
                      if (isQuoteMode) quote.setData('location', e.target.value);
                      else intake.setData('location', e.target.value);
                    }}
                    className={fieldClass}
                    placeholder="Town, area, address or GPS coordinates"
                  />
                  <button
                    type="button"
                    onClick={requestDeviceLocation}
                    disabled={isLocating}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 disabled:cursor-wait disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    {isLocating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                    {isLocating ? 'Getting location' : 'Use phone GPS'}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                  Optional. Your browser only requests GPS permission after you select “Use phone GPS”.
                </p>
                {locationError && (
                  <p className="mt-1 text-sm text-red-700 dark:text-red-300" role="status">
                    {locationError}
                  </p>
                )}
              </div>

              {/* Quote-specific fields */}
              <AnimatePresence>
                {isQuoteMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-5 overflow-hidden"
                  >
                    <div>
                      <label className={labelClass}>Service Interested In</label>
                      <select
                        value={quote.data.service_interest}
                        onChange={(e) => quote.setData('service_interest', e.target.value)}
                        className={fieldClass}
                      >
                        <option value="general">General Inquiry</option>
                        <option value="security_guards">Security Guards (Man Guarding)</option>
                        <option value="cctv_surveillance">CCTV / Surveillance</option>
                        <option value="mobile_patrol">Mobile Patrol / Rapid Response</option>
                        <option value="event_security">Event Security</option>
                        <option value="consultation">Security Consultation</option>
                        <option value="integrated_systems">Integrated Security Systems</option>
                      </select>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className={labelClass}>Timeline</label>
                        <select
                          value={quote.data.timeline}
                          onChange={(e) => quote.setData('timeline', e.target.value)}
                          className={fieldClass}
                        >
                          <option value="">Select timeline</option>
                          <option value="asap">ASAP / Emergency</option>
                          <option value="1_month">Within 1 month</option>
                          <option value="3_months">Within 3 months</option>
                          <option value="6_months">Within 6 months</option>
                          <option value="planning">Just planning</option>
                        </select>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Subject / Title */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div className={isQuoteMode || activeContext === 'none' ? 'sm:col-span-3' : 'sm:col-span-2'}>
                  <label className={labelClass}>{isQuoteMode ? 'Subject *' : 'What happened? *'}</label>
                  <input
                    value={isQuoteMode ? quote.data.subject : intake.data.title}
                    onChange={(e) => {
                      if (isQuoteMode) quote.setData('subject', e.target.value);
                      else intake.setData('title', e.target.value);
                    }}
                    placeholder={isQuoteMode ? 'e.g. Security quote for retail store' : 'Briefly describe the issue'}
                    className={fieldClass}
                    required
                  />
                  {isQuoteMode && quote.errors.subject && (
                    <div className="mt-1 text-sm text-red-700 dark:text-red-300">{quote.errors.subject}</div>
                  )}
                </div>
                {/* Contextual dropdown for issue mode */}
                {!isQuoteMode && activeContext !== 'none' && (
                  <div>
                    {activeContext === 'down_type' && (
                      <>
                        <label className={labelClass}>Issue Type</label>
                        <select
                          value={intake.data.down_type}
                          onChange={(e) => intake.setData('down_type', e.target.value)}
                          className={fieldClass}
                        >
                          <option value="guard_absent">Guard Absent</option>
                          <option value="site_unmanned">Site Unmanned</option>
                          <option value="other">Other</option>
                        </select>
                      </>
                    )}
                    {activeContext === 'category' && (
                      <>
                        <label className={labelClass}>Category</label>
                        <select
                          value={intake.data.category}
                          onChange={(e) => intake.setData('category', e.target.value)}
                          className={fieldClass}
                        >
                          <option value="incident">Incident</option>
                          <option value="emergency">Emergency</option>
                          <option value="complaint">Complaint</option>
                        </select>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Description / Message */}
              <div>
                <label className={labelClass}>{isQuoteMode ? 'Message *' : 'Tell us more *'}</label>
                <textarea
                  value={isQuoteMode ? quote.data.message : intake.data.description}
                  onChange={(e) => {
                    if (isQuoteMode) quote.setData('message', e.target.value);
                    else intake.setData('description', e.target.value);
                  }}
                  placeholder={
                    isQuoteMode ? 'Describe your security needs...' : 'Add details to help us respond quickly'
                  }
                  className={`${fieldClass} min-h-[120px] resize-y`}
                  required
                />
                {isQuoteMode && quote.errors.message && (
                  <div className="mt-1 text-sm text-red-700 dark:text-red-300">{quote.errors.message}</div>
                )}
              </div>

              {/* Attachments (issue mode only) */}
              {!isQuoteMode && (
                <details
                  open={attachOpen}
                  onToggle={(e) => setAttachOpen((e.target as HTMLDetailsElement).open)}
                  className="group overflow-hidden rounded-md border border-gray-200 dark:border-gray-800"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:text-coin-700 dark:text-gray-300 dark:hover:text-coin-300">
                    <span>Attachments (optional)</span>
                    <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform" />
                  </summary>
                  <div className="px-4 pb-4 space-y-2">
                    <input
                      type="file"
                      multiple
                      onChange={(e) => intake.setData('attachments', Array.from(e.target.files || []))}
                      className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-coin-100 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-coin-800 hover:file:bg-coin-200 dark:text-gray-300 dark:file:bg-coin-900 dark:file:text-coin-100 dark:hover:file:bg-coin-800"
                    />
                    {intake.progress && (
                      <div className="text-sm text-gray-600 dark:text-gray-300">
                        Uploading {intake.progress.percentage}%
                      </div>
                    )}
                  </div>
                </details>
              )}

              {/* Submit */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={activeProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-coin-700 px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-coin-600 dark:hover:bg-coin-500"
              >
                {activeProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> {isQuoteMode ? 'Send Inquiry' : 'Send Message'}
                  </>
                )}
              </motion.button>
            </form>
          </AnimatedSection>

          {/* ── Right: Contact Info ── */}
          <AnimatedSection direction="right" delay={0.2} className="lg:col-span-2">
            <div className="space-y-8">
              <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950 sm:p-8">
                <h3 className="mb-6 text-lg font-semibold text-gray-950 dark:text-gray-100">Contact information</h3>
                <div className="space-y-5">
                  {[
                    { icon: 'MapPin', label: 'Head Office', value: 'Area 47/4, Viphya street, Lilongwe, Malawi' },
                    { icon: 'Phone', label: 'Phone', value: '+265 99 961 1711' },
                    { icon: 'Mail', label: 'Email', value: 'info@coinsecurity.mw' },
                    { icon: 'Clock', label: 'Hours', value: '24/7 — We never close' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start gap-4 border-t border-gray-200 pt-4 first:border-0 first:pt-0 dark:border-gray-800"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-coin-100 text-coin-700 dark:bg-coin-900 dark:text-coin-100">
                        <IconMapper name={item.icon} className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{item.label}</div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{item.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border-l-4 border-coin-600 bg-white p-6 dark:bg-gray-950 sm:p-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-coin-100 text-coin-700 dark:bg-coin-900 dark:text-coin-100">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="mb-1 text-sm font-semibold text-gray-950 dark:text-gray-100">Emergency response</h3>
                    <p className="mb-3 text-xs leading-5 text-gray-600 dark:text-gray-300">
                      Active security emergency? Call our dispatch center immediately.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href="tel:+265999611711"
                        className="inline-flex items-center gap-2 rounded-md bg-coin-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
                      >
                        <Phone className="w-4 h-4" /> +265 99 961 1711
                      </a>
                      <a
                        href="https://wa.me/265999611711?text=Hi%20Coin%20Security%2C%20I%20have%20an%20emergency."
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                        </svg>
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-y border-gray-200 py-5 dark:border-gray-800">
                <h4 className="mb-3 text-sm font-semibold text-gray-950 dark:text-gray-100">Operating regions</h4>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {['Blantyre', 'Lilongwe', 'Mzuzu', 'Zomba', 'Mangochi', 'Salima'].map((region) => (
                    <span key={region} className="text-sm text-gray-600 dark:text-gray-300">
                      {region}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>

        {/* ── FAQ ── */}
        <AnimatedSection delay={0.3}>
          <div className="mt-16 border-t border-gray-200 pt-12 dark:border-gray-800 sm:mt-20 sm:pt-16">
            <div className="mb-9">
              <SectionHeading
                label="FAQ"
                title="Frequently asked questions"
                description="Common questions about our security services."
                align="left"
              />
            </div>
            <div className="mx-auto max-w-4xl divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
              {FAQ_DATA.map((faq, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                >
                  <button
                    type="button"
                    onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                    className="w-full bg-white px-4 py-5 text-left transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coin-600 dark:bg-gray-950 dark:hover:bg-gray-900 sm:px-6"
                    aria-expanded={faqOpen === i}
                    aria-controls={`faq-answer-${i}`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="font-semibold text-gray-950 dark:text-gray-100">{faq.q}</h3>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-gray-500 transition-transform duration-300 dark:text-gray-400 ${faqOpen === i ? 'rotate-180' : ''}`}
                      />
                    </div>
                    <AnimatePresence>
                      {faqOpen === i && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          id={`faq-answer-${i}`}
                          className="mt-3 overflow-hidden text-sm leading-6 text-gray-600 dark:text-gray-300"
                        >
                          {faq.a}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
