import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';

type Hotspot = {
  id: string;
  label: string;
  x: number;
  y: number;
  color?: string;
  icon?: string;
  slug?: string;
};

type ParallaxLayer = { src: string; depth: number; alt?: string; className?: string };

export default function InteractiveHotspotImage({
  imageUrl,
  hotspots: inputHotspots,
  onSelect,
  showModal = true,
  layers,
}: {
  imageUrl: string;
  hotspots?: Hotspot[];
  onSelect?: (h: Hotspot | null) => void;
  showModal?: boolean;
  layers?: ParallaxLayer[];
}) {
  const hotspots = useMemo<Hotspot[]>(
    () =>
      inputHotspots || [
        {
          id: 'cctv',
          label: 'CCTV Surveillance',
          x: 10.8,
          y: 33.2,
          color: 'indigo',
          icon: 'Camera',
          slug: 'cctv-surveillance',
        },
        { id: 'guards', label: 'Manned Guards', x: 33.5, y: 63.0, color: 'red', icon: 'Shield', slug: 'manned-guards' },
        { id: 'k9', label: 'K9 Patrols', x: 51.5, y: 83.0, color: 'emerald', icon: 'Dog', slug: 'k9-patrols' },
        {
          id: 'rapid',
          label: 'Rapid Response Vehicle',
          x: 71.5,
          y: 61.0,
          color: 'rose',
          icon: 'Car',
          slug: 'rapid-response',
        },
        {
          id: 'perimeter',
          label: 'Perimeter Protection',
          x: 56.0,
          y: 54.0,
          color: 'amber',
          icon: 'ShieldCheck',
          slug: 'perimeter-protection',
        },
        {
          id: 'signage',
          label: 'Brand Signage',
          x: 90.0,
          y: 37.0,
          color: 'purple',
          icon: 'BadgeCheck',
          slug: 'branding',
        },
      ],
    [inputHotspots],
  );

  const [active, setActive] = useState<Hotspot | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const closeActive = () => {
    setActive(null);
    onSelect?.(null);
  };

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950"
        onMouseMove={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..1
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1..1
          setHover({ x: nx * 16, y: ny * 16 });
        }}
        onMouseLeave={() => setHover({ x: 0, y: 0 })}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect || !touch) return;
          const nx = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((touch.clientY - rect.top) / rect.height) * 2 - 1;
          setHover({ x: nx * 12, y: ny * 12 });
        }}
        onTouchEnd={() => setHover({ x: 0, y: 0 })}
      >
        <img
          src={imageUrl}
          alt="Compound Overview"
          className="w-full h-auto select-none will-change-transform"
          style={{ transform: `translate3d(${hover.x * 0.2}px, ${hover.y * 0.2}px, 0)` }}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.opacity = '0.6';
          }}
        />
        {layers && layers.length > 0 && (
          <div className="pointer-events-none absolute inset-0">
            {layers.map((layer, idx) => (
              <motion.img
                key={idx}
                src={layer.src}
                alt={layer.alt || 'Layer'}
                className={`absolute inset-0 w-full h-full object-cover ${layer.className || ''}`}
                style={{ transform: `translate3d(${hover.x * layer.depth}px, ${hover.y * layer.depth}px, 0)` }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.04 * idx }}
              />
            ))}
          </div>
        )}
        <div className="absolute inset-0">
          {hotspots.map((h) => {
            return (
              <div
                key={h.id}
                className="absolute"
                style={{ left: `${h.x}%`, top: `${h.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <motion.button
                  type="button"
                  aria-label={h.label}
                  onClick={() => {
                    setActive(h);
                    onSelect?.(h);
                  }}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  className="relative flex h-[clamp(28px,3.2vw,36px)] w-[clamp(28px,3.2vw,36px)] items-center justify-center rounded-full border-2 border-white bg-coin-700 shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-white/70 dark:bg-coin-600"
                >
                  <span className="h-[clamp(8px,1vw,10px)] w-[clamp(8px,1vw,10px)] rounded-full bg-white" />
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-coin-100"
                    initial={{ opacity: 0.4, scale: 1 }}
                    animate={{ opacity: 0, scale: 2 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-coin-100"
                    initial={{ opacity: 0.35, scale: 1 }}
                    animate={{ opacity: 0, scale: 2.6 }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut', delay: 0.4 }}
                  />
                </motion.button>
                <div className="hidden md:block">
                  <AnimatePresence>
                    <motion.div
                      key={`tip-${h.id}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.2 }}
                      className="mt-2 rounded-md border-l-2 border-coin-600 bg-white px-2 py-1 text-xs font-medium text-gray-900 shadow-sm dark:bg-gray-950 dark:text-gray-100"
                      style={{
                        transform: 'translate(-50%, 0)',
                        left: '50%',
                        position: 'relative',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h.label}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {active && showModal && (
          <Dialog open={!!active && showModal} onOpenChange={(open) => !open && closeActive()}>
            <DialogContent size="xl">
              <DialogHeader>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coin-700 dark:text-coin-300">
                  Service
                </p>
                <DialogTitle className="mt-1 text-2xl">{active.label}</DialogTitle>
              </DialogHeader>
              <DialogBody className="leading-relaxed text-gray-700 dark:text-gray-300">
                {active.id === 'cctv' && (
                  <p>
                    Advanced CCTV solutions with 24/7 live monitoring, cloud recording, and intelligent analytics for
                    proactive security.
                  </p>
                )}
                {active.id === 'guards' && (
                  <p>
                    Professional manned guarding services with trained, vetted personnel and clear SLAs for every site.
                  </p>
                )}
                {active.id === 'k9' && (
                  <p>Specialized K9 patrol units for high‑risk areas, deterrence, and rapid response support.</p>
                )}
                {active.id === 'access' && (
                  <p>
                    Modern access control systems integrating cards, PINs, and biometrics with detailed audit trails.
                  </p>
                )}
                {active.id === 'alarm' && (
                  <p>
                    Intrusion and panic alarm systems with immediate notifications and escalation to response teams.
                  </p>
                )}
              </DialogBody>
              <DialogFooter>
                <button
                  type="button"
                  onClick={closeActive}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
                >
                  Close
                </button>
                {active.slug && (
                  <a
                    href={route('public.services.show', active.slug)}
                    className="rounded-md bg-coin-700 px-5 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
                  >
                    View Service
                  </a>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
