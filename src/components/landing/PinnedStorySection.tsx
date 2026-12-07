import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

gsap.registerPlugin(ScrollTrigger);

interface StoryChapter {
  index: string;
  title: string;
  headline: string;
  body: string;
  visualType: 'fragmented' | 'content' | 'campaign' | 'segments' | 'analytics';
}

const CHAPTERS: StoryChapter[] = [
  {
    index: '01',
    title: 'The Fragmented Reality',
    headline: 'Small teams lose momentum jumping between blank docs and spreadsheets.',
    body: 'Product specs live in one folder, customer notes in another, and campaign timelines in scattered tabs. Every launch starts from scratch.',
    visualType: 'fragmented',
  },
  {
    index: '02',
    title: 'Product to Content',
    headline: 'One product record becomes channel-ready copy in your brand voice.',
    body: 'Select any item from your catalog and generate tailored Instagram captions, founder emails, and search headlines grounded in real margins and benefits.',
    visualType: 'content',
  },
  {
    index: '03',
    title: 'Campaign Planning',
    headline: 'Turn loose ideas into timed multi-channel launch plans.',
    body: 'Map deliverables across social, email, and paid search with realistic budgets, due dates, and clear ownership—without project-tool overhead.',
    visualType: 'campaign',
  },
  {
    index: '04',
    title: 'Customer Segmentation',
    headline: 'Know exactly who is ready for a refill, a bundle, or a first upgrade.',
    body: 'Customer order history and engagement patterns group automatically into clear segments with ready-to-use messaging hooks.',
    visualType: 'segments',
  },
  {
    index: '05',
    title: 'Compounding Analytics',
    headline: 'Every campaign teaches your next editorial decision.',
    body: 'Track attributed revenue, channel return, and margin contribution side by side so your next move builds on what actually converted.',
    visualType: 'analytics',
  },
];

export function PinnedStorySection() {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        triggerRefs.current.forEach((el, idx) => {
          if (!el) return;
          ScrollTrigger.create({
            trigger: el,
            start: 'top center',
            end: 'bottom center',
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });
        });
      }, sectionRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [prefersReduced]);

  const activeChapter = CHAPTERS[activeIndex] ?? CHAPTERS[0];

  return (
    <section
      id="workflow"
      ref={sectionRef}
      className="bg-[#F5F2EB] text-[#171717] py-20 lg:py-32 border-t border-[#171717]/10"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-14 lg:mb-20">
          <p className="text-xs font-medium text-[#315BDB] mb-3">
            Connected Marketing Architecture
          </p>
          <h2
            className="font-display font-semibold tracking-tight leading-[1.06]"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
          >
            From product shelf to measurable growth, in one continuous sequence.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Narrative Chapters */}
          <div className="lg:col-span-5 space-y-6 lg:space-y-0">
            {CHAPTERS.map((chapter, idx) => {
              const isActive = activeIndex === idx;
              return (
                <div
                  key={chapter.index}
                  ref={(el) => {
                    triggerRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer transition-opacity duration-300 lg:min-h-[42vh] flex flex-col justify-center py-6 lg:py-10 border-b border-[#171717]/10 last:border-b-0 ${
                    isActive ? 'opacity-100' : 'lg:opacity-40 hover:opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span
                      className={`font-mono text-xs font-semibold px-2 py-0.5 rounded ${
                        isActive
                          ? 'bg-[#315BDB] text-white'
                          : 'bg-[#EAE5DA] text-[#66625B]'
                      }`}
                    >
                      {chapter.index}
                    </span>
                    <span className="text-xs font-semibold tracking-wide text-[#66625B]">
                      {chapter.title}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl lg:text-[28px] font-semibold tracking-tight leading-snug text-[#171717] mb-3">
                    {chapter.headline}
                  </h3>
                  <p className="text-sm lg:text-base leading-relaxed text-[#292929]">
                    {chapter.body}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Column: Sticky / Pinned Visual Stage */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="bg-[#171717] text-[#F5F2EB] rounded-2xl border border-[#292929] p-6 lg:p-8 min-h-[430px] lg:min-h-[540px] flex flex-col justify-between shadow-xl overflow-hidden">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#292929]">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-[#DCD7F5]">
                    Chapter {activeChapter.index} / 05
                  </span>
                  <span className="text-[#A7A29A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-medium text-[#F5F2EB]">
                    {activeChapter.title}
                  </span>
                </div>

                {/* Progress Step Dots */}
                <div className="flex items-center gap-1.5">
                  {CHAPTERS.map((c, idx) => (
                    <button
                      key={c.index}
                      type="button"
                      aria-label={`Jump to chapter ${c.index}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeIndex ? 'w-7 bg-[#315BDB]' : 'w-2 bg-[#292929] hover:bg-[#A7A29A]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 flex items-center py-6">
                <AnimatePresence mode="wait">
                  {activeChapter.visualType === 'fragmented' && (
                    <motion.div
                      key="fragmented"
                      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-[#292929] rounded-xl p-5 border border-white/10">
                          <p className="font-mono text-xs text-[#E78B58] mb-2">Disconnected Docs</p>
                          <p className="text-sm font-medium text-[#F5F2EB]">
                            “Final_Launch_Copy_v4_FINAL.docx”
                          </p>
                          <p className="text-xs text-[#A7A29A] mt-2">
                            Outdated pricing, missing margin notes, no link to customer cohorts.
                          </p>
                        </div>
                        <div className="bg-[#292929] rounded-xl p-5 border border-white/10">
                          <p className="font-mono text-xs text-[#E78B58] mb-2">Static Spreadsheets</p>
                          <p className="text-sm font-medium text-[#F5F2EB]">
                            “Q4_Ad_Spend_Tracker.csv”
                          </p>
                          <p className="text-xs text-[#A7A29A] mt-2">
                            Manual exports, stale ROAS formulas, zero creative attribution.
                          </p>
                        </div>
                      </div>
                      <div className="bg-[#F5F2EB] text-[#171717] rounded-xl p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold text-[#315BDB]">
                            MarketMate Unified Context
                          </p>
                          <p className="text-sm font-semibold mt-0.5">
                            One live model linking catalog, voice, campaigns, and buyer history.
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold px-3 py-1.5 bg-[#171717] text-[#F5F2EB] rounded-md shrink-0">
                          1 Workspace
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {activeChapter.visualType === 'content' && (
                    <motion.div
                      key="content"
                      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch"
                    >
                      <div className="sm:col-span-5 rounded-xl overflow-hidden border border-white/10 min-h-[210px]">
                        <img
                          src="/src/assets/images/story_product_craft_1796639886570.jpg"
                          alt="Stoneware botanical packaging on warm limestone"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-7 bg-[#FFFFFF] text-[#171717] rounded-xl p-5 flex flex-col justify-between">
                        <div>
                          <p className="font-mono text-xs text-[#315BDB] mb-2">
                            Input · Santal &amp; Neroli Serum ($78)
                          </p>
                          <h4 className="font-display text-lg font-semibold leading-snug mb-3">
                            “Quiet repair for winter-stressed skin.”
                          </h4>
                          <p className="text-xs leading-relaxed text-[#292929]">
                            Generated simultaneously for Instagram Carousel, Email Newsletter, and Search Ads using your exact brand voice guidelines.
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex items-center justify-between text-xs font-mono text-[#66625B]">
                          <span>Voice: Editorial</span>
                          <span className="text-[#315BDB] font-semibold">3 Assets Ready</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeChapter.visualType === 'campaign' && (
                    <motion.div
                      key="campaign"
                      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full bg-[#292929] rounded-xl p-6 border border-white/10 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-lg font-semibold">
                          Winter Barrier Revival · Timeline
                        </h4>
                        <span className="font-mono text-xs text-[#DCD7F5] tabular-nums">
                          Nov 18 – Dec 20
                        </span>
                      </div>
                      <div className="space-y-3 pt-2">
                        {[
                          { label: 'Instagram Studio Drop', width: '78%', left: '4%', color: '#315BDB' },
                          { label: 'Refill Benefit Newsletter', width: '62%', left: '18%', color: '#DCD7F5' },
                          { label: 'Exact-Match Paid Search', width: '54%', left: '40%', color: '#E78B58' },
                        ].map((bar) => (
                          <div key={bar.label} className="space-y-1.5">
                            <div className="flex justify-between text-xs text-[#F5F2EB]">
                              <span>{bar.label}</span>
                              <span className="font-mono text-[#A7A29A]">Scheduled</span>
                            </div>
                            <div className="h-3 bg-[#171717] rounded-full overflow-hidden relative">
                              <motion.div
                                initial={prefersReduced ? false : { scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                style={{
                                  width: bar.width,
                                  marginLeft: bar.left,
                                  backgroundColor: bar.color,
                                  transformOrigin: 'left',
                                }}
                                className="h-full rounded-full"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {activeChapter.visualType === 'segments' && (
                    <motion.div
                      key="segments"
                      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full space-y-3"
                    >
                      {[
                        {
                          title: 'High-Intent Repeat Buyers',
                          hook: 'Early access to seasonal stoneware refills',
                          ltv: '$564 LTV',
                          accent: '#315BDB',
                        },
                        {
                          title: 'Dormant VIPs (65+ Days)',
                          hook: 'Refill cadence reminder + complimentary mini mist',
                          ltv: '$428 LTV',
                          accent: '#E78B58',
                        },
                        {
                          title: 'First-Order Explorers',
                          hook: '$20 Discovery credit toward first full-size bottle',
                          ltv: '$118 LTV',
                          accent: '#DCD7F5',
                        },
                      ].map((row) => (
                        <div
                          key={row.title}
                          className="bg-[#292929] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5">
                            <span
                              className="w-2.5 h-8 rounded-full shrink-0"
                              style={{ backgroundColor: row.accent }}
                            />
                            <div>
                              <p className="text-sm font-semibold text-[#F5F2EB]">{row.title}</p>
                              <p className="text-xs text-[#A7A29A] mt-0.5">{row.hook}</p>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#F5F2EB] shrink-0 tabular-nums">
                            {row.ltv}
                          </span>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {activeChapter.visualType === 'analytics' && (
                    <motion.div
                      key="analytics"
                      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch"
                    >
                      <div className="sm:col-span-7 bg-[#292929] rounded-xl p-5 border border-white/10 flex flex-col justify-between">
                        <div>
                          <p className="font-mono text-xs text-[#DCD7F5]">Channel Attribution</p>
                          <p className="font-display text-2xl font-semibold mt-1 tabular-nums">
                            4.67× Blended Return
                          </p>
                        </div>
                        <svg viewBox="0 0 280 110" className="w-full h-28 mt-4 overflow-visible">
                          <path
                            d="M 10 90 L 65 76 L 120 68 L 175 44 L 225 36 L 270 16"
                            fill="none"
                            stroke="#315BDB"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 10 95 L 65 90 L 120 86 L 175 78 L 225 74 L 270 68"
                            fill="none"
                            stroke="#E78B58"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                          />
                        </svg>
                        <div className="flex justify-between text-[11px] font-mono text-[#A7A29A]">
                          <span>Week 1</span>
                          <span>Week 3</span>
                          <span>Week 6</span>
                        </div>
                      </div>
                      <div className="sm:col-span-5 rounded-xl overflow-hidden border border-white/10 min-h-[210px]">
                        <img
                          src="/src/assets/images/story_retail_launch_1796639888664.jpg"
                          alt="Curated retail showroom table displaying product collection"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="pt-4 border-t border-[#292929] flex items-center justify-between text-xs text-[#A7A29A]">
                <span>Scroll to step through the workflow</span>
                <span className="font-mono tabular-nums">
                  {activeIndex + 1} / {CHAPTERS.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
