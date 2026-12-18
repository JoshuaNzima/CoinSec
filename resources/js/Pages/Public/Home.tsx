import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import IconMapper from '@/Components/IconMapper';
import AnimatedSection from '@/Components/Public/AnimatedSection';
import SectionHeading from '@/Components/Public/SectionHeading';
import QuoteModal from '@/Components/Public/QuoteModal';
import { motion } from 'framer-motion';
import ContactFormSection from '@/Components/Public/ContactFormSection';
import AnimatedCounter from '@/Components/ui/AnimatedCounter';
import PageHero from '@/Components/ui/page-hero';
import { Shield, Zap, Users, ChevronRight, CheckCircle, Quote } from 'lucide-react';
import type { PageProps } from '@/types';
import { assetUrl } from '@/utils/assetUrl';
import { PageContainer } from '@/Components/ui/page-container';

/* ─── Stats ─── */
/* ─── Services ─── */
const services = [
  {
    title: 'Man Guarding',
    description:
      'Professional, vetted security guards deployed 24/7 for access control, patrol, and incident response.',
    features: [
      '24/7 on-site presence',
      'Access control & visitor management',
      'Patrol & incident reporting',
      'Armed & unarmed options',
    ],
    icon: 'Shield',
  },
  {
    title: 'Event Security',
    description: 'Crowd management and security for concerts, corporate events, and private functions.',
    features: [
      'Crowd control & screening',
      'VIP protection details',
      'Bag search & metal detection',
      'Emergency evacuation protocols',
    ],
    icon: 'Calendar',
  },
  {
    title: 'Rapid Response',
    description: 'GPS-dispatched units on standby 24/7, reaching your location in minutes.',
    features: [
      'GPS-tracked response units',
      '< 10 minute average arrival',
      'Direct police liaison',
      'Live status tracking',
    ],
    icon: 'Zap',
  },
  {
    title: 'Off-Site CCTV Monitoring',
    description: '24/7 remote surveillance with AI motion detection and instant breach alerts.',
    features: [
      'Real-time remote monitoring',
      'AI-powered motion detection',
      'Cloud video storage (30 days)',
      'Instant breach alerts & dispatch',
    ],
    icon: 'Camera',
  },
];

/* ─── Values ─── */
const values = [
  { title: 'Integrity', description: 'Honesty and transparency in every engagement.' },
  {
    title: 'Excellence',
    description: 'Continuous training and technology investment for the highest service standard.',
  },
  { title: 'Community', description: 'Deeply invested in the safety and prosperity of Malawian communities.' },
  { title: 'Innovation', description: 'AI monitoring, GPS tracking — staying ahead of threats.' },
];

/* ─── Timeline ─── */
const timeline = [
  { year: '2012', event: 'Coin Security founded in Lilongwe' },
  { year: '2015', event: 'Expanded to Blantyre & Mzuzu' },
  { year: '2019', event: 'Launched off-site CCTV monitoring center' },
  { year: '2023', event: '1,200+ personnel, 500+ clients served' },
];

/* ─── Testimonials ─── */
const testimonials = [
  {
    quote:
      'Coin Security transformed our approach to workplace safety. Their guards are professional, well-trained, and the management team is incredibly responsive. We have been with them for 5 years and have never felt safer.',
    name: 'Grace Banda',
    role: 'Operations Director, Malawi Retail Group',
  },
  {
    quote:
      'We hired Coin Security for our annual music festival — over 15,000 attendees. Their crowd management and rapid response plan were flawless. No incidents, no complaints. Exceptional work.',
    name: 'Michael Kamwendo',
    role: 'Event Organizer, Lake of Stars Festival',
  },
  {
    quote:
      'The off-site CCTV monitoring service is a game-changer. We get instant alerts when something happens, and their operators spotted a break-in attempt before our own on-site guard did. Highly recommend.',
    name: 'Chifundo Nkhoma',
    role: 'CEO, Nkhoma Properties',
  },
  {
    quote:
      'As a small business owner, I was worried about the cost of professional security. Coin Security offered a package that fit our budget without cutting corners. Their team is always courteous and professional.',
    name: 'Esther Phiri',
    role: 'Owner, Phiri & Sons Hardware',
  },
  {
    quote:
      'Their rapid response team arrived at our premises within 8 minutes of an alarm activation. The thieves were apprehended before they could even load their vehicle. Worth every kwacha.',
    name: 'John Mwale',
    role: 'Manager, Mwale Logistics',
  },
];

const features = [
  {
    icon: 'Shield',
    title: 'Professional Security Guards',
    description: 'Licensed personnel with extensive background checks and ongoing training.',
  },
  {
    icon: 'Camera',
    title: '24/7 Live Monitoring',
    description: 'Advanced surveillance with real-time monitoring and instant incident response.',
  },
  {
    icon: 'MapPin',
    title: 'Multi-Site Coverage',
    description: 'Centralized security management across multiple locations.',
  },
  {
    icon: 'Smartphone',
    title: 'Mobile Command Center',
    description: 'Real-time security status and incident management from your phone.',
  },
  {
    icon: 'BarChart3',
    title: 'Analytics & Reporting',
    description: 'Detailed insights to optimize security operations and reduce risks.',
  },
  {
    icon: 'Headphones',
    title: '24/7 Support',
    description: 'Round-the-clock customer support and emergency response.',
  },
];

/* ─── MagneticButton helper ─── */
function MagneticButton({
  children,
  className,
  href,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
}) {
  const ref = useRef<HTMLElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMouse = useCallback((e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setPos({ x: x * 0.3, y: y * 0.3 });
  }, []);

  const reset = useCallback(() => setPos({ x: 0, y: 0 }), []);

  const style = {
    transform: `translate(${pos.x}px, ${pos.y}px)`,
    transition: pos.x === 0 ? 'transform 0.4s ease' : 'transform 0.05s ease',
  };

  if (href) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
        onMouseMove={handleMouse as React.MouseEventHandler<HTMLAnchorElement>}
        onMouseLeave={reset}
        className={className}
        style={style}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      onClick={onClick as React.MouseEventHandler<HTMLButtonElement> | undefined}
      onMouseMove={handleMouse as React.MouseEventHandler<HTMLButtonElement>}
      onMouseLeave={reset}
      className={className}
      style={style}
    >
      {children}
    </button>
  );
}

interface HomeMetrics {
  guards_total?: number;
  sites_total?: number;
  clients_total?: number;
  uptime_pct?: number;
}

interface HomePageProps extends PageProps {
  metrics?: HomeMetrics;
  team?: string[];
}

export default function Home() {
  const [showQuote, setShowQuote] = useState(false);
  const { metrics } = usePage<HomePageProps>().props;

  useEffect(() => {
    const modelContext = (
      navigator as Navigator & {
        modelContext?: {
          registerTool: (tool: {
            name: string;
            description: string;
            inputSchema: Record<string, unknown>;
            execute: (input: Record<string, unknown>) => Promise<unknown>;
          }) => unknown;
        };
      }
    ).modelContext;

    if (!modelContext) return;

    modelContext.registerTool({
      name: 'coin_security_get_quote',
      description: 'Get Coin Security contact and service information for a security quote.',
      inputSchema: {
        type: 'object',
        properties: {
          service: {
            type: 'string',
            description: 'Security service of interest',
          },
        },
        additionalProperties: false,
      },
      execute: async (input) => ({
        business: 'Coin Security',
        service: typeof input.service === 'string' ? input.service : 'Security services',
        phone: '+265999611711',
        email: 'info@coinsecuritymw.com',
        contactPage: 'https://coinsecuritymw.com/#intake',
      }),
    });
  }, []);

  const metricStats = [
    { number: metrics?.guards_total ?? '—', label: 'Active Guards', icon: 'Shield' },
    { number: metrics?.sites_total ?? '—', label: 'Active Sites', icon: 'MapPin' },
    {
      number: typeof metrics?.uptime_pct === 'number' ? `${metrics.uptime_pct}%` : (metrics?.uptime_pct ?? '99.8%'),
      label: 'Uptime',
      icon: 'Activity',
    },
    { number: metrics?.clients_total ?? '—', label: 'Clients', icon: 'Building2' },
  ];

  /* ─── Draggable testimonial carousel ─── */
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const dragState = useRef({ isDragging: false, startX: 0, scrollLeft: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    dragState.current.isDragging = true;
    dragState.current.startX = e.pageX - el.offsetLeft;
    dragState.current.scrollLeft = el.scrollLeft;
    el.style.cursor = 'grabbing';
  }, []);

  const handleMouseUp = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    dragState.current.isDragging = false;
    el.style.cursor = '';
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!dragState.current.isDragging || !el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.5;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  }, []);

  /* ─── Infinite carousel ─── */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || paused) return;
    let id: number,
      start: number | null = null;
    const fn = (ts: number) => {
      if (!start) start = ts;
      if (!el || paused) {
        id = requestAnimationFrame(fn);
        return;
      }
      if (el.scrollLeft >= el.scrollWidth / 2) el.scrollLeft = 0;
      else el.scrollLeft += 0.3;
      id = requestAnimationFrame(fn);
    };
    id = requestAnimationFrame(fn);
    return () => cancelAnimationFrame(id);
  }, [paused]);

  return (
    <PublicLayout title="Coin Security — Malawi's Trusted Security Partner">
      <Head title="Home" />
      <PageContainer spacing="flush">
        <PageHero
          eyebrow="Coin Security | Malawi"
          title="Coin Security: security services across Malawi."
          description="Professional people, proven processes and thoughtful technology protecting businesses and communities across Malawi."
          actions={
            <>
              <a
                href="#intake"
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-coin-900 transition-colors hover:bg-coin-100"
              >
                Talk to our team <ChevronRight className="h-4 w-4" />
              </a>
              <a
                href="#services"
                className="inline-flex items-center gap-2 rounded-md border border-white/40 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Explore services <ChevronRight className="h-4 w-4" />
              </a>
            </>
          }
        />

        <section className="bg-white py-12 dark:bg-gray-950 sm:py-16">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16">
            <figure className="relative overflow-hidden rounded-lg">
              <img
                src={assetUrl('images/compound.png')}
                alt="Coin Security officer and rapid response vehicle at a secured property"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-l-4 border-coin-600 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                Local teams. National reach. One standard of care.
              </figcaption>
            </figure>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-700 dark:text-coin-300">
                Protection with purpose
              </p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold tracking-tight text-gray-950 dark:text-gray-100 sm:text-4xl">
                A safer environment starts with the right partner.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-gray-600 dark:text-gray-300">
                From on-site guarding to live monitoring and rapid response, we build practical security plans around
                your people, property and day-to-day operations.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-5 border-t border-gray-200 pt-6 dark:border-gray-800">
                {metricStats.map((metric) => (
                  <div key={metric.label}>
                    <p className="text-2xl font-semibold tracking-tight text-gray-950 dark:text-gray-100">
                      {metric.number}
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{metric.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ─── SERVICES ─── */}
        <section id="services" className="bg-gray-50 py-16 dark:bg-gray-900 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <AnimatedSection>
              <SectionHeading
                label="Our Services"
                title="Comprehensive Security Solutions"
                description="Full spectrum security services tailored to protect your business, assets, and people across Malawi."
              />
            </AnimatedSection>
            <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700 md:grid-cols-2">
              {services.map((svc, i) => (
                <AnimatedSection key={svc.title} delay={i * 0.1}>
                  <article className="h-full bg-white p-7 dark:bg-gray-950 sm:p-9">
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-md bg-coin-100 text-coin-700 dark:bg-coin-800 dark:text-coin-100">
                        <IconMapper name={svc.icon} className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-950 dark:text-gray-100">{svc.title}</h3>
                    </div>
                    <p className="mb-6 mt-5 text-sm leading-6 text-gray-600 dark:text-gray-300">{svc.description}</p>
                    <ul className="space-y-3">
                      {svc.features.map((f) => (
                        <li key={f} className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-coin-600 dark:text-coin-300" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </article>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </section>

        {/* ─── ABOUT ─── */}
        <section id="about" className="bg-white py-16 dark:bg-gray-950 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <AnimatedSection>
              <SectionHeading
                label="About Us"
                title="Malawi's Trusted Security Partner"
                description="Over a decade protecting businesses, events, and communities across Malawi."
              />
            </AnimatedSection>
            <div className="mt-10 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
              <AnimatedSection direction="left">
                <div className="space-y-5">
                  <p className="text-base leading-7 text-gray-600 dark:text-gray-300 md:text-lg">
                    Founded in <span className="font-semibold text-gray-950 dark:text-gray-100">Lilongwe, Malawi</span>{' '}
                    in 2012, Coin Security started with a simple mission: provide world-class security services that
                    local businesses could trust. What began as a small team of 20 guards has grown into one of Malawi's
                    leading security providers.
                  </p>
                  <p className="text-base leading-7 text-gray-600 dark:text-gray-300 md:text-lg">
                    Today, we deploy over{' '}
                    <span className="font-semibold text-gray-950 dark:text-gray-100">1,200 trained personnel</span>{' '}
                    across the country, protecting everything from corporate headquarters and retail chains to major
                    public events and private residences.
                  </p>
                  <div className="grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 pt-0 dark:border-gray-700 dark:bg-gray-700 sm:grid-cols-2">
                    {values.map((v) => (
                      <div key={v.title} className="bg-white p-5 dark:bg-gray-950">
                        <h4 className="mb-1 text-sm font-semibold text-gray-950 dark:text-gray-100">{v.title}</h4>
                        <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{v.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedSection>
              <AnimatedSection direction="right" delay={0.2}>
                <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-4 border-y border-gray-200 py-6 dark:border-gray-800">
                    {metricStats.map((ms) => (
                      <div key={ms.label} className="text-center">
                        <div className="text-3xl font-semibold text-coin-700 dark:text-coin-300 md:text-4xl">
                          {ms.number}
                        </div>
                        <div className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">{ms.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-0">
                    <h4 className="mb-4 text-sm font-semibold text-gray-950 dark:text-gray-100">Our Journey</h4>
                    {timeline.map((item, i) => (
                      <div key={item.year} className="flex gap-4 pb-5 last:pb-0 relative">
                        {i < timeline.length - 1 && (
                          <div className="absolute bottom-0 left-[7px] top-5 w-px bg-coin-200 dark:bg-coin-800" />
                        )}
                        <div className="relative z-10 mt-1 flex h-[15px] w-[15px] shrink-0 items-center justify-center border-2 border-coin-600 bg-white dark:bg-gray-950">
                          <div className="h-[5px] w-[5px] rounded-full bg-coin-600" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-coin-700 dark:text-coin-300">{item.year}</span>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{item.event}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedSection>
            </div>
          </div>
        </section>

        {/* ─── FEATURES ─── */}
        <section className="bg-gray-50 py-16 dark:bg-gray-900 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <AnimatedSection>
              <SectionHeading
                label="Why Choose Us"
                title="Built for Reliability"
                description="Every aspect of our operation is designed to deliver consistent, professional security."
              />
            </AnimatedSection>
            <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700 md:grid-cols-2 lg:grid-cols-3">
              {features.map((f, i) => (
                <AnimatedSection key={f.title} delay={i * 0.08}>
                  <article className="h-full bg-white p-7 dark:bg-gray-950 sm:p-8">
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-coin-700 text-white dark:bg-coin-600">
                      <IconMapper name={f.icon} className="h-5 w-5" />
                    </div>
                    <h3 className="mb-3 text-lg font-semibold text-gray-950 dark:text-gray-100">{f.title}</h3>
                    <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">{f.description}</p>
                  </article>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </section>

        {/* ─── TESTIMONIALS ─── */}
        <section id="testimonials" className="bg-white py-16 dark:bg-gray-950 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <AnimatedSection>
              <SectionHeading
                label="Testimonials"
                title="What Our Clients Say"
                description="Hear from businesses that trust Coin Security every day."
              />
            </AnimatedSection>
          </div>
          <div className="mt-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div
              ref={scrollRef}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseUp}
              className="flex select-none gap-4 overflow-x-hidden py-1"
              style={{ scrollBehavior: 'auto' }}
            >
              {[...testimonials, ...testimonials].map((t, i) => (
                <div
                  key={`${t.name}-${i}`}
                  className="min-w-[350px] max-w-[420px] shrink-0 rounded-lg border border-gray-200 bg-white p-7 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900 md:min-w-[420px]"
                >
                  <Quote className="mb-4 h-7 w-7 text-coin-300 dark:text-coin-700" />
                  <p className="mb-6 text-sm leading-6 text-gray-600 dark:text-gray-300 md:text-base">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="flex items-center gap-3 border-t border-gray-200 pt-4 dark:border-gray-800">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-coin-100 text-sm font-bold text-coin-800 dark:bg-coin-900 dark:text-coin-100">
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-950 dark:text-gray-100">{t.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{t.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CONTACT / INTAKE FORM ─── */}
        <ContactFormSection />

        {/* ─── CTA ─── */}
        <section className="bg-coin-900 py-16 text-center dark:bg-coin-900 sm:py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-md border border-white/30 px-3 py-2">
                <Zap className="h-4 w-4 text-coin-100" />
                <span className="text-sm font-medium text-coin-100">Ready when you are</span>
              </div>
              <h2 className="mb-6 text-4xl font-semibold tracking-tight text-white dark:text-white md:text-6xl">
                Secure your operations today.
              </h2>
              <p className="mx-auto mb-10 max-w-2xl text-lg text-coin-100 dark:text-coin-100">
                Join hundreds of businesses that trust Coin Security for their critical security infrastructure.
              </p>
              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                <MagneticButton
                  href="#intake"
                  className="group relative inline-flex items-center justify-center gap-3 rounded-md bg-white px-7 py-4 font-semibold text-coin-900 transition-colors hover:bg-coin-100 dark:text-coin-900"
                >
                  <Shield className="w-6 h-6" />
                  <span className="text-lg">Start Protection</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </MagneticButton>
                <MagneticButton
                  onClick={() => setShowQuote(true)}
                  className="inline-flex items-center justify-center gap-3 rounded-md border border-white/40 px-7 py-4 font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Users className="w-5 h-5" />
                  <span className="text-lg">Talk to Sales</span>
                </MagneticButton>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ─── QUOTE MODAL ─── */}
        <QuoteModal show={showQuote} onClose={() => setShowQuote(false)} />
      </PageContainer>
    </PublicLayout>
  );
}
