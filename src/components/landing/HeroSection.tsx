import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, ArrowUpRight, Check, Layers, Sparkles } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { MagneticButton } from '../MotionPrimitives.tsx';

interface HeroSectionProps {
  onLaunchDemo: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  demoLoading: boolean;
}

type PreviewTab = 'studio' | 'campaigns' | 'customers';

export function HeroSection({ onLaunchDemo, onOpenAuth, demoLoading }: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTab] = useState<PreviewTab>('studio');

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const photoParallax = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const uiParallax = useTransform(scrollYProgress, [0, 1], [0, -34]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 20 });

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx * 14);
    pointerY.set(ny * 10);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const headlineWords = ['Marketing,', 'without', 'the', 'marketing', 'team.'];

  return (
    <section
      ref={sectionRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="relative bg-[#F5F2EB] text-[#171717] pt-14 pb-20 lg:pt-20 lg:pb-28 overflow-hidden"
    >
      {/* Subtle architectural hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(23,23,23,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,23,23,0.05) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-10">
        {/* Editorial Intro Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end mb-14 lg:mb-16">
          <div className="lg:col-span-8">
            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs font-medium tracking-wide text-[#66625B] mb-5"
            >
              Brand Strategy · AI Content Studio · Campaign Planning · Customer Intelligence
            </motion.p>

            <h1
              className="font-display font-semibold tracking-[-0.035em] text-[#171717] leading-[0.98]"
              style={{
                fontSize: 'clamp(2.65rem, 5.4vw, 4.75rem)',
                textWrap: 'balance',
              }}
            >
              {headlineWords.map((word, idx) => (
                <span key={idx} className="inline-block overflow-hidden mr-[0.22em] align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={prefersReduced ? false : { y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.06 * idx,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>
          </div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-4 space-y-6"
          >
            <p className="text-base lg:text-[17px] leading-relaxed text-[#292929]">
              Everything your business needs to attract customers, create better campaigns, and grow with confidence.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton
                type="button"
                onClick={onLaunchDemo}
                disabled={demoLoading}
                className="px-5 py-3 bg-[#315BDB] hover:bg-[#2549B8] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>{demoLoading ? 'Opening Workspace...' : 'Enter Live Workspace'}</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-5 py-3 bg-transparent border border-[#171717]/25 hover:border-[#171717] text-[#171717] text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Create Account</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>

        {/* Layered Architectural Composition: Editorial Photography + Live Interactive Interface Preview */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Background Editorial Studio Photograph with Scroll Parallax */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#171717]/10 min-h-[280px] lg:min-h-[470px] bg-[#EAE5DA]"
          >
            <motion.img
              style={prefersReduced ? undefined : { y: photoParallax }}
              src="/src/assets/images/hero_studio_workspace_1796639887362.jpg"
              alt="Minimalist product studio table with packaging prototypes and linen lookbooks"
              referrerPolicy="no-referrer"
              className="w-full h-[112%] -mt-[6%] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/75 via-[#171717]/15 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-[#F5F2EB]">
              <p className="text-xs font-mono text-[#DCD7F5] mb-1">Workspace Context · Atelier Solis</p>
              <p className="font-display text-lg font-medium leading-snug">
                Your product catalog, brand voice, and buyer data connected in one workspace.
              </p>
            </div>
          </motion.div>

          {/* Foreground Custom Product Interface Preview */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={
              prefersReduced
                ? undefined
                : {
                    x: smoothX,
                    y: uiParallax,
                  }
            }
            className="lg:col-span-7 bg-[#FFFFFF] border border-[#171717]/12 rounded-2xl shadow-[0_24px_60px_-20px_rgba(23,23,23,0.14)] overflow-hidden flex flex-col justify-between"
          >
            {/* Preview Window Header */}
            <div className="px-6 py-4 border-b border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4 bg-[#FAF8F4]">
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-semibold text-[#171717]">
                  MarketMate Command
                </span>
                <span className="text-xs text-[#A7A29A]" aria-hidden="true">
                  /
                </span>
                <span className="text-xs font-medium text-[#66625B]">Interactive Preview</span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#EAE5DA]/75 rounded-lg">
                {(
                  [
                    { id: 'studio', label: 'Content Studio' },
                    { id: 'campaigns', label: 'Campaign Plan' },
                    { id: 'customers', label: 'Segments' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === tab.id ? 'text-[#171717]' : 'text-[#66625B] hover:text-[#171717]'
                    }`}
                  >
                    {activeTab === tab.id && (
                      <motion.span
                        layoutId="heroPreviewTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[#FFFFFF] rounded-md shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Preview Body */}
            <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between min-h-[340px]">
              <AnimatePresence mode="wait">
                {activeTab === 'studio' && (
                  <motion.div
                    key="studio"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E0D8]">
                      <div>
                        <p className="text-xs text-[#66625B]">
                          Product · Santal &amp; Neroli Barrier Serum ($78)
                        </p>
                        <h3 className="font-display text-lg font-semibold mt-0.5">
                          Instagram Launch Draft
                        </h3>
                      </div>
                      <span className="text-xs font-mono font-medium text-[#315BDB]">
                        Editorial Tone
                      </span>
                    </div>

                    <div className="bg-[#FAF8F4] border border-[#E5E0D8] rounded-xl p-5 space-y-3">
                      <p className="text-xs font-medium text-[#66625B]">Opening Hook</p>
                      <p className="font-display text-xl font-medium text-[#171717] leading-snug">
                        “Three drops before your morning coffee—zero residue, lasting calm.”
                      </p>
                      <p className="text-sm text-[#292929] leading-relaxed">
                        Cold air strips lipid balance faster than heavy creams can replace it. Our Santal &amp; Neroli Barrier Serum pairs cold-pressed olive squalane with wild neroli inside a refillable cobalt vessel.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-1">
                      <div>
                        <p className="text-xs text-[#66625B]">Voice Match</p>
                        <p className="font-mono text-sm font-semibold text-[#171717] mt-0.5">
                          Grounded · Tactile
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#66625B]">Channel Fit</p>
                        <p className="font-mono text-sm font-semibold text-[#171717] mt-0.5">
                          Carousel + Caption
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#66625B]">Primary CTA</p>
                        <p className="font-mono text-sm font-semibold text-[#315BDB] mt-0.5">
                          Explore Refill Vessel
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'campaigns' && (
                  <motion.div
                    key="campaigns"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8]">
                      <div>
                        <p className="text-xs text-[#66625B]">Campaign Timeline · 4 Weeks</p>
                        <h3 className="font-display text-lg font-semibold mt-0.5">
                          Winter Barrier Revival
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#171717] tabular-nums">
                        Budget $4,200
                      </span>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          title: 'Studio carousel + packaging detail sequence',
                          channel: 'Instagram',
                          window: 'Nov 18 – Nov 24',
                          done: true,
                        },
                        {
                          title: 'Founder formulation letter to repeat buyers',
                          channel: 'Email Newsletter',
                          window: 'Nov 25 – Dec 04',
                          done: true,
                        },
                        {
                          title: 'High-intent search terms for barrier serum',
                          channel: 'Paid Search',
                          window: 'Dec 05 – Dec 20',
                          done: false,
                        },
                      ].map((row) => (
                        <div
                          key={row.title}
                          className="flex items-center justify-between gap-4 py-3 px-4 bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                row.done
                                  ? 'bg-[#315BDB] text-white'
                                  : 'border border-[#A7A29A] text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#171717] truncate">
                                {row.title}
                              </p>
                              <p className="text-xs text-[#66625B]">{row.channel}</p>
                            </div>
                          </div>
                          <span className="font-mono text-xs text-[#66625B] shrink-0 tabular-nums">
                            {row.window}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'customers' && (
                  <motion.div
                    key="customers"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8]">
                      <div>
                        <p className="text-xs text-[#66625B]">Customer Intelligence</p>
                        <h3 className="font-display text-lg font-semibold mt-0.5">
                          Actionable Buyer Segments
                        </h3>
                      </div>
                      <span className="text-xs font-medium text-[#E78B58]">
                        3 Priority Cohorts
                      </span>
                    </div>

                    <div className="divide-y divide-[#E5E0D8]">
                      {[
                        {
                          name: 'High-Intent Repeat Buyers',
                          detail: '3+ orders in last 90 days · Email Newsletter',
                          ltv: '$564 avg LTV',
                          count: '142 buyers',
                        },
                        {
                          name: 'Dormant VIPs (65-day window)',
                          detail: 'Due for barrier serum cartridge refill',
                          ltv: '$428 avg LTV',
                          count: '48 buyers',
                        },
                        {
                          name: 'First-Order Explorers',
                          detail: 'Purchased Discovery Set · Ready for full-size credit',
                          ltv: '$118 avg LTV',
                          count: '215 buyers',
                        },
                      ].map((seg) => (
                        <div key={seg.name} className="py-3.5 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-[#171717]">{seg.name}</p>
                            <p className="text-xs text-[#66625B] mt-0.5">{seg.detail}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono text-xs font-semibold text-[#171717] tabular-nums">
                              {seg.ltv}
                            </p>
                            <p className="font-mono text-xs text-[#66625B] tabular-nums">
                              {seg.count}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Subtle Interactive Footer Strip */}
              <div className="mt-6 pt-4 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#66625B]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#315BDB]" />
                    Gemini-backed generation
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#E78B58]" />
                    Catalog-synced briefs
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onLaunchDemo}
                  className="font-semibold text-[#315BDB] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Try this live in Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
