import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { AnimatedNumber, Reveal } from '../MotionPrimitives.tsx';

type FeatureKey = 'studio' | 'campaigns' | 'intelligence' | 'analytics';

const TONE_SAMPLES: Record<'Editorial' | 'Direct' | 'Conversational', { hook: string; body: string }> = {
  Editorial: {
    hook: 'Three drops before your morning coffee—zero residue, lasting calm.',
    body: 'Cold air strips lipid balance faster than heavy creams can replace it. Our Santal & Neroli Barrier Serum pairs cold-pressed olive squalane with wild neroli inside a refillable cobalt vessel.',
  },
  Direct: {
    hook: 'Restore winter skin barrier balance in 14 days without heavy oils.',
    body: 'Formulated with cold-pressed squalane and zero synthetic fragrance. Buy the 30ml cobalt vessel once and swap glass refill cartridges in seconds.',
  },
  Conversational: {
    hook: 'If your winter moisturizer disappears by noon, read this.',
    body: 'We built Santal & Neroli Barrier Serum for dry studio days and cold commutes. Light enough under sunscreen, rich enough to skip a three-step routine.',
  },
};

export function InteractiveShowcaseSection({ onLaunchDemo }: { onLaunchDemo: () => void }) {
  const prefersReduced = useReducedMotion();
  const [activeFeature, setActiveFeature] = useState<FeatureKey>('studio');
  const [sampleTone, setSampleTone] = useState<'Editorial' | 'Direct' | 'Conversational'>('Editorial');

  const tabs: Array<{ id: FeatureKey; label: string; summary: string }> = [
    {
      id: 'studio',
      label: 'AI Content Studio',
      summary: 'Generate and edit channel-ready copy anchored in product margins and brand voice.',
    },
    {
      id: 'campaigns',
      label: 'Campaign Planning',
      summary: 'Turn product priorities into multi-week schedules with deliverables and budgets.',
    },
    {
      id: 'intelligence',
      label: 'Customer Intelligence',
      summary: 'Segment buyers by repeat behavior and attach margin-safe offers.',
    },
    {
      id: 'analytics',
      label: 'Analytics Experience',
      summary: 'See attributed revenue, channel efficiency, and conversion drop-off clearly.',
    },
  ];

  return (
    <section id="platform" className="bg-[#FFFFFF] text-[#171717] py-20 lg:py-28 border-t border-[#E5E0D8]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="text-xs font-medium text-[#315BDB] mb-3">Interactive Feature Showcase</p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.05]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
              >
                Every discipline of a modern growth team, engineered into one surface.
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <Reveal delay={0.1}>
              <button
                type="button"
                onClick={onLaunchDemo}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#171717] hover:text-[#315BDB] transition-colors cursor-pointer"
              >
                <span>Inspect the live workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </Reveal>
          </div>
        </div>

        {/* Interactive Feature Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-4 flex flex-col justify-between divide-y divide-[#E5E0D8] border-y border-[#E5E0D8]">
            {tabs.map((tab) => {
              const active = activeFeature === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeature(tab.id)}
                  className={`relative text-left py-5 px-4 transition-colors cursor-pointer ${
                    active ? 'bg-[#FAF8F4]' : 'hover:bg-[#FAF8F4]/60'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="showcaseActiveBar"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-y-2 right-2 w-1 rounded-full bg-[#315BDB]"
                    />
                  )}
                  <p
                    className={`font-display text-lg font-semibold ${
                      active ? 'text-[#315BDB]' : 'text-[#171717]'
                    }`}
                  >
                    {tab.label}
                  </p>
                  <p className="text-xs leading-relaxed text-[#66625B] mt-1 pr-4">{tab.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#FAF8F4] border border-[#E5E0D8] rounded-2xl p-6 lg:p-8 min-h-[420px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {activeFeature === 'studio' && (
                <motion.div
                  key="studio"
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8]">
                    <div>
                      <p className="text-xs text-[#66625B]">Interactive Tone Switcher</p>
                      <h3 className="font-display text-xl font-semibold">
                        Watch copy adapt to your voice rules
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-[#EAE5DA] rounded-lg">
                      {(['Editorial', 'Direct', 'Conversational'] as const).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => setSampleTone(tone)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            sampleTone === tone
                              ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                              : 'text-[#66625B] hover:text-[#171717]'
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#66625B]">
                      <span>Channel · Instagram Carousel</span>
                      <span className="font-mono text-[#315BDB]">{sampleTone} Voice</span>
                    </div>
                    <p className="font-display text-2xl font-semibold text-[#171717] leading-snug">
                      {TONE_SAMPLES[sampleTone].hook}
                    </p>
                    <p className="text-sm leading-relaxed text-[#292929]">
                      {TONE_SAMPLES[sampleTone].body}
                    </p>
                  </div>
                </motion.div>
              )}

              {activeFeature === 'campaigns' && (
                <motion.div
                  key="campaigns"
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8]">
                    <div>
                      <p className="text-xs text-[#66625B]">Campaign Ledger &amp; Deliverables</p>
                      <h3 className="font-display text-xl font-semibold">
                        Holiday Studio Gifting Edit
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#315BDB]">
                      Active · Dec 01 – Dec 28
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 py-3 border-b border-[#E5E0D8]">
                    <div>
                      <p className="text-xs text-[#66625B]">Allocated Budget</p>
                      <p className="font-mono text-xl font-semibold tabular-nums mt-0.5">$3,500</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#66625B]">Attributed Revenue</p>
                      <p className="font-mono text-xl font-semibold tabular-nums mt-0.5">$9,840</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#66625B]">Conversions</p>
                      <p className="font-mono text-xl font-semibold tabular-nums mt-0.5">89 orders</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { task: 'Corporate studio gifting outreach (LinkedIn)', done: true, date: 'Dec 05' },
                      { task: 'Discovery Set unboxing reel & editorial email', done: true, date: 'Dec 10' },
                      { task: 'Shipping cutoff reminder sequence', done: false, date: 'Dec 16' },
                    ].map((item) => (
                      <div
                        key={item.task}
                        className="flex items-center justify-between py-2.5 px-4 bg-[#FFFFFF] border border-[#E5E0D8] rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center ${
                              item.done ? 'bg-[#315BDB] text-white' : 'border border-[#A7A29A]'
                            }`}
                          >
                            {item.done && <Check className="w-3 h-3" />}
                          </span>
                          <span className="text-sm font-medium text-[#171717]">{item.task}</span>
                        </div>
                        <span className="font-mono text-xs text-[#66625B] tabular-nums">
                          {item.date}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeFeature === 'intelligence' && (
                <motion.div
                  key="intelligence"
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8]">
                    <div>
                      <p className="text-xs text-[#66625B]">CRM + Margin-Safe Offers</p>
                      <h3 className="font-display text-xl font-semibold">
                        Segment-Matched Promotions
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-[#E78B58] font-semibold">
                      Zero Margin Erosion
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                      <p className="text-xs font-medium text-[#315BDB]">Cohort · Dormant VIPs</p>
                      <p className="font-display text-lg font-semibold">
                        65-Day Serum Refill Window
                      </p>
                      <p className="text-xs text-[#66625B] leading-relaxed">
                        48 high-LTV buyers past typical cartridge depletion window. Target via direct email with mini mist gift.
                      </p>
                    </div>
                    <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-5 space-y-2">
                      <p className="text-xs font-medium text-[#E78B58]">Offer · Counter Duo Bundle</p>
                      <p className="font-display text-lg font-semibold">
                        +$18 Net Contribution / Order
                      </p>
                      <p className="text-xs text-[#66625B] leading-relaxed">
                        Pairs 74%-margin Hinoki Room Mist with Barrier Serum instead of cutting storewide prices.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeFeature === 'analytics' && (
                <motion.div
                  key="analytics"
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-3 gap-4 pb-4 border-b border-[#E5E0D8]">
                    <div>
                      <p className="text-xs text-[#66625B]">30D Revenue</p>
                      <p className="font-mono text-2xl font-semibold mt-0.5">
                        <AnimatedNumber value={24700} prefix="$" />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#66625B]">Blended ROAS</p>
                      <p className="font-mono text-2xl font-semibold text-[#315BDB] mt-0.5">
                        <AnimatedNumber value={4.82} suffix="×" decimals={2} />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#66625B]">Conversion Rate</p>
                      <p className="font-mono text-2xl font-semibold mt-0.5">
                        <AnimatedNumber value={3.4} suffix="%" decimals={1} />
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-5">
                    <div className="flex items-center justify-between text-xs text-[#66625B] mb-4">
                      <span>Attributed Revenue vs. Spend Trajectory</span>
                      <span className="font-mono">Cobalt = Revenue · Stone = Spend</span>
                    </div>
                    <svg viewBox="0 0 560 150" className="w-full h-36 overflow-visible">
                      <motion.path
                        d="M 16 125 C 85 118, 125 95, 195 88 C 265 81, 325 48, 395 44 C 460 40, 505 20, 544 14"
                        fill="none"
                        stroke="#315BDB"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        initial={prefersReduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                      />
                      <motion.path
                        d="M 16 136 C 95 132, 165 126, 240 122 C 325 117, 420 112, 544 104"
                        fill="none"
                        stroke="#A7A29A"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                        initial={prefersReduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-6 pt-4 border-t border-[#E5E0D8] flex items-center justify-between text-xs text-[#66625B]">
              <span>Every view above runs against real workspace data inside the app.</span>
              <button
                type="button"
                onClick={onLaunchDemo}
                className="font-semibold text-[#315BDB] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open Full Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
