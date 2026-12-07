import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Reveal } from '../MotionPrimitives.tsx';

gsap.registerPlugin(ScrollTrigger);

export function ProductIntroSection() {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced) return;
    const ctx = gsap.context(() => {
      if (imageWrapRef.current) {
        gsap.fromTo(
          imageWrapRef.current,
          { clipPath: 'inset(12% 0% 12% 0%)', scale: 1.04 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: imageWrapRef.current,
              start: 'top 78%',
              once: true,
            },
          },
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      className="bg-[#171717] text-[#F5F2EB] py-20 lg:py-32 border-t border-[#292929]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left: Documentary Editorial Portrait with Clip Reveal */}
          <div className="lg:col-span-5">
            <div
              ref={imageWrapRef}
              className="rounded-2xl overflow-hidden border border-[#292929] aspect-[3/4] bg-[#292929]"
            >
              <img
                src="/src/assets/images/story_creative_director_1796639887304.jpg"
                alt="Independent brand founder reviewing print proofs and fabric swatches in a sunlit studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right: Asymmetric Narrative */}
          <div className="lg:col-span-7 space-y-10">
            <Reveal>
              <p className="text-xs font-medium tracking-wide text-[#DCD7F5] mb-4">
                Why MarketMate Exists
              </p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.05] text-[#F5F2EB]"
                style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              >
                Built for founders who build the product, run operations, and still have to grow the brand.
              </h2>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="text-base lg:text-lg leading-relaxed text-[#A7A29A] max-w-2xl">
                Most marketing tools assume you have a five-person department to feed them. MarketMate connects your real catalog, customer behavior, and brand voice so one operator can plan and publish with the rigor of an editorial studio.
              </p>
            </Reveal>

            <div className="divide-y divide-[#292929] border-y border-[#292929]">
              {[
                {
                  num: '01.',
                  title: 'Grounded in your actual margins',
                  desc: 'Every campaign brief and promotional bundle reads your SKU pricing and gross margin first.',
                },
                {
                  num: '02.',
                  title: 'One voice across every channel',
                  desc: 'Keep Instagram, email newsletters, and search ads aligned without rewriting your positioning every week.',
                },
                {
                  num: '03.',
                  title: 'Decision-ready clarity, not vanity dashboards',
                  desc: 'Translate buyer recency and channel attribution into concrete next steps you can launch in minutes.',
                },
              ].map((item, idx) => (
                <Reveal key={item.num} delay={0.08 * idx}>
                  <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline">
                    <span className="sm:col-span-2 font-mono text-xs font-semibold text-[#E78B58]">
                      {item.num}
                    </span>
                    <div className="sm:col-span-10">
                      <h3 className="font-display text-lg font-semibold text-[#F5F2EB]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#A7A29A] mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
