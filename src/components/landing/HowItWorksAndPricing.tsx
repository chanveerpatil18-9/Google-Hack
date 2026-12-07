import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.ts';
import { MagneticButton, Reveal } from '../MotionPrimitives.tsx';

gsap.registerPlugin(ScrollTrigger);

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Define Brand & Catalog',
    detail:
      'Enter your brand voice, target audience, and SKU margins once. Every downstream prompt and campaign uses this live foundation.',
    tag: 'Business Profile',
    surface: '#FFFFFF',
    accent: '#315BDB',
  },
  {
    step: '02',
    title: 'Draft in Content Studio',
    detail:
      'Turn any product into channel-ready Instagram posts, founder emails, and search headlines—edit inline and move to Approved.',
    tag: 'AI Content Studio',
    surface: '#F5F2EB',
    accent: '#E78B58',
  },
  {
    step: '03',
    title: 'Architect Timed Campaigns',
    detail:
      'Generate structured multi-week timelines with deliverables, channel budgets, and audience segments in one unified calendar.',
    tag: 'Campaign Planner',
    surface: '#FFFFFF',
    accent: '#315BDB',
  },
  {
    step: '04',
    title: 'Refine With Buyer Signals',
    detail:
      'Spot dormant VIPs, bundle high-margin products without blanket discounting, and act on fresh editorial insights.',
    tag: 'Intelligence & Offers',
    surface: '#171717',
    accent: '#DCD7F5',
    dark: true,
  },
];

const PRICING_TIERS = [
  {
    name: 'Starter',
    audience: 'For solo founders',
    monthly: 39,
    annual: 31,
    description: 'Core workspace for single-brand operators building consistent campaigns.',
    limits: [
      '1 brand profile & up to 15 products',
      '60 Gemini content & campaign generations / mo',
      'Up to 1,000 CRM customer profiles',
      'Table & timeline campaign views',
    ],
    featured: false,
  },
  {
    name: 'Studio',
    audience: 'For growing brands',
    monthly: 89,
    annual: 71,
    description: 'Full intelligence suite with unlimited workflows and margin-aware offer strategy.',
    limits: [
      '1 brand profile & unlimited products',
      '300 Gemini generations across Studio, Plans & Insights',
      'Up to 10,000 CRM contacts & AI segmentation',
      'Priority offer modeling & attribution reports',
    ],
    featured: true,
  },
  {
    name: 'Collective',
    audience: 'For multi-brand teams',
    monthly: 179,
    annual: 143,
    description: 'Shared workspace architecture for studios managing multiple storefronts or lines.',
    limits: [
      'Up to 5 brand profiles & shared catalog',
      'Unlimited Gemini content & strategic briefs',
      'Up to 50,000 CRM contacts across brands',
      'Dedicated onboarding & quarterly strategy audit',
    ],
    featured: false,
  },
];

const FAQS = [
  {
    q: 'How does MarketMate avoid generic AI-sounding copy?',
    a: 'Every generation pulls directly from your saved Business Profile—brand voice rules, target audience description, and product-level benefits and margins—rather than prompting from a blank box.',
  },
  {
    q: 'Can I edit and manage everything without using AI?',
    a: 'Yes. Every product, content draft, campaign timeline, customer record, and promotional offer can be created, edited, filtered, and managed manually at any time.',
  },
  {
    q: 'How does customer segmentation work inside the CRM?',
    a: 'You can maintain customer records with lifetime value, order count, and last purchase date, then run segmentation analysis to group buyers into actionable cohorts like Dormant VIPs or First-Order Explorers.',
  },
  {
    q: 'Is my data persistent across sessions?',
    a: 'Yes. Business profiles, products, generated assets, campaigns, customers, segments, offers, and insights are stored on the server and remain available across reloads.',
  },
];

interface HowItWorksAndPricingProps {
  onLaunchDemo: () => void;
  onSelectPlan: (planName: string) => void;
}

export function HowItWorksAndPricing({
  onLaunchDemo,
  onSelectPlan,
}: HowItWorksAndPricingProps) {
  const prefersReduced = useReducedMotion();
  const horizontalWrapperRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [leadEmail, setLeadEmail] = useState('');
  const [leadBusiness, setLeadBusiness] = useState('');
  const [leadStatus, setLeadStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [leadMessage, setLeadMessage] = useState('');

  useEffect(() => {
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        const track = trackRef.current;
        const wrapper = horizontalWrapperRef.current;
        if (!track || !wrapper) return;

        const getScrollAmount = () => Math.max(0, track.scrollWidth - wrapper.clientWidth + 80);

        gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top top',
            end: () => `+=${Math.max(700, getScrollAmount())}`,
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
          },
        });
      }, horizontalWrapperRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [prefersReduced]);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadStatus('submitting');
    setLeadMessage('');
    try {
      await api.submitLead(leadEmail, leadBusiness);
      setLeadStatus('sent');
      setLeadMessage('Request received. Check your inbox or launch the live workspace now.');
      setLeadEmail('');
      setLeadBusiness('');
    } catch (err) {
      setLeadStatus('error');
      setLeadMessage(err instanceof Error ? err.message : 'Unable to save request.');
    }
  };

  return (
    <>
      {/* Horizontal Scroll Storytelling: How It Works */}
      <section
        ref={horizontalWrapperRef}
        className="bg-[#DCD7F5] text-[#171717] py-20 lg:py-0 lg:min-h-screen flex flex-col justify-center overflow-hidden border-t border-[#171717]/10"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10 w-full mb-10 lg:mb-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#315BDB] mb-2">How MarketMate Works</p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.06]"
                style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)', textWrap: 'balance' }}
              >
                Four connected steps from catalog to compounding revenue.
              </h2>
            </div>
            <p className="text-xs font-mono text-[#292929] hidden lg:block">
              Scroll to advance sequence →
            </p>
          </div>
        </div>

        <div className="w-full overflow-x-auto lg:overflow-visible px-6 lg:px-10 pb-4 lg:pb-0">
          <div
            ref={trackRef}
            className="flex gap-6 w-max lg:pl-[max(0px,calc((100vw-80rem)/2))]"
          >
            {WORKFLOW_STEPS.map((card) => (
              <div
                key={card.step}
                style={{ backgroundColor: card.surface }}
                className={`w-[310px] sm:w-[380px] lg:w-[440px] shrink-0 rounded-2xl p-8 border flex flex-col justify-between min-h-[330px] lg:min-h-[370px] ${
                  card.dark
                    ? 'border-[#292929] text-[#F5F2EB]'
                    : 'border-[#171717]/12 text-[#171717]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-xs font-semibold px-2.5 py-1 rounded"
                    style={{
                      backgroundColor: card.dark ? '#292929' : '#F5F2EB',
                      color: card.accent,
                    }}
                  >
                    Step {card.step}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      card.dark ? 'text-[#A7A29A]' : 'text-[#66625B]'
                    }`}
                  >
                    {card.tag}
                  </span>
                </div>

                <div className="space-y-3 mt-8">
                  <h3 className="font-display text-2xl font-semibold tracking-tight leading-snug">
                    {card.title}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      card.dark ? 'text-[#A7A29A]' : 'text-[#292929]'
                    }`}
                  >
                    {card.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="bg-[#F5F2EB] text-[#171717] py-20 lg:py-28 border-t border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-8 mb-14">
            <Reveal>
              <p className="text-xs font-medium text-[#315BDB] mb-3">Transparent Pricing</p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.05]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
              >
                Sized for independent teams, with concrete limits.
              </h2>
            </Reveal>

            <div className="flex items-center gap-1 p-1 bg-[#EAE5DA] rounded-lg border border-[#171717]/10">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  billing === 'monthly'
                    ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                    : 'text-[#66625B] hover:text-[#171717]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('annual')}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  billing === 'annual'
                    ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                    : 'text-[#66625B] hover:text-[#171717]'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_TIERS.map((tier, idx) => {
              const price = billing === 'annual' ? tier.annual : tier.monthly;
              return (
                <Reveal key={tier.name} delay={0.07 * idx}>
                  <div
                    className={`h-full rounded-2xl p-8 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 ${
                      tier.featured
                        ? 'bg-[#FFFFFF] border-2 border-[#315BDB] shadow-[0_20px_50px_-24px_rgba(49,91,219,0.28)]'
                        : 'bg-[#FFFFFF] border border-[#E5E0D8]'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-3">
                        <h3 className="font-display text-2xl font-semibold">{tier.name}</h3>
                        <span className="text-xs font-medium text-[#66625B]">{tier.audience}</span>
                      </div>

                      <div className="flex items-baseline gap-1.5 my-5 pb-5 border-b border-[#E5E0D8]">
                        <span className="font-display text-4xl font-semibold tabular-nums">
                          ${price}
                        </span>
                        <span className="text-xs text-[#66625B]">
                          / month {billing === 'annual' ? 'billed annually' : ''}
                        </span>
                      </div>

                      <p className="text-sm text-[#292929] leading-relaxed mb-6">
                        {tier.description}
                      </p>

                      <ul className="space-y-3 mb-8">
                        {tier.limits.map((limit) => (
                          <li key={limit} className="flex items-start gap-2.5 text-sm text-[#292929]">
                            <Check className="w-4 h-4 text-[#315BDB] shrink-0 mt-0.5" />
                            <span>{limit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPlan(tier.name)}
                      className={`w-full py-3 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        tier.featured
                          ? 'bg-[#315BDB] hover:bg-[#2549B8] text-white'
                          : 'bg-[#F5F2EB] hover:bg-[#EAE5DA] text-[#171717]'
                      }`}
                    >
                      Start with {tier.name}
                    </button>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="business-model"
        className="bg-[#171717] text-[#F5F2EB] py-20 lg:py-28 border-t border-[#292929]"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <Reveal>
            <p className="text-xs font-medium text-[#DCD7F5] mb-3">Business Case</p>
            <h2
              className="max-w-3xl font-display font-semibold tracking-tight leading-[1.05]"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
            >
              Practical marketing support for small teams without an in-house agency.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-10">
            {[
              {
                title: 'Target customers',
                body: 'Owner-operated local retailers, cafés, restaurants, home-based sellers, and independent online brands with little or no dedicated marketing staff.',
              },
              {
                title: 'Small-business benefit',
                body: 'Bring product details, brand voice, customer groups, campaign planning, and reported results into one guided workflow. Owners review and execute the generated drafts.',
              },
              {
                title: 'Revenue model',
                body: 'The proposed model is recurring SaaS subscriptions: Starter at $39/month, Studio at $89/month, and Collective at $179/month for multi-brand teams.',
              },
              {
                title: 'Expansion path',
                body: 'Start with single-brand businesses, then grow into multi-brand teams. Storefront, email, and social-platform integrations are roadmap opportunities, not current prototype features.',
              },
            ].map((item) => (
              <article
                key={item.title}
                className="rounded-xl border border-white/10 bg-[#292929] p-6"
              >
                <h3 className="font-display text-lg font-semibold text-[#F5F2EB]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#C9C4BB]">{item.body}</p>
              </article>
            ))}
          </div>

          <div className="mt-10 overflow-hidden rounded-xl border border-white/10">
            <div className="border-b border-white/10 px-6 py-5">
              <h3 className="font-display text-xl font-semibold">Competitor comparison</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#A7A29A]">
                High-level comparison of common approaches; capabilities differ across vendors.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-[#292929] text-xs text-[#DCD7F5]">
                  <tr>
                    <th scope="col" className="px-6 py-3 font-semibold">Alternative</th>
                    <th scope="col" className="px-6 py-3 font-semibold">Typical strength</th>
                    <th scope="col" className="px-6 py-3 font-semibold">MarketMate’s intended distinction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium">Spreadsheets and general AI tools</th>
                    <td className="px-6 py-4 text-[#C9C4BB]">Flexible and low-cost to start</td>
                    <td className="px-6 py-4 text-[#C9C4BB]">Connects the saved brand profile and product catalog to campaign and customer workflows.</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium">Social media schedulers</th>
                    <td className="px-6 py-4 text-[#C9C4BB]">Publishing calendars and channel operations</td>
                    <td className="px-6 py-4 text-[#C9C4BB]">Focuses the prototype on product-aware campaign planning, offers, segments, and recorded results.</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-6 py-4 font-medium">Enterprise marketing suites</th>
                    <td className="px-6 py-4 text-[#C9C4BB]">Broad automation and advanced controls</td>
                    <td className="px-6 py-4 text-[#C9C4BB]">A simpler, proposed subscription workflow designed around owner-operated small businesses.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#A7A29A]">
            Pricing is a prototype business-model proposal. Checkout, subscription billing, and the roadmap integrations are not implemented.
          </p>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-[#FFFFFF] text-[#171717] py-20 lg:py-28 border-t border-[#E5E0D8]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="text-xs font-medium text-[#315BDB] mb-3">Questions &amp; Architecture</p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.06]"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
              >
                Clear answers before you move your workflow over.
              </h2>
            </Reveal>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E5E0D8] border-y border-[#E5E0D8]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315BDB] rounded"
                  >
                    <span className="font-display text-lg font-semibold text-[#171717]">
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.22 }}
                      className="shrink-0 text-[#66625B]"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 pr-8 text-sm leading-relaxed text-[#292929]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Conversion Section */}
      <section className="bg-[#171717] text-[#F5F2EB] py-20 lg:py-28 border-t border-[#292929]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Reveal>
              <p className="text-xs font-medium text-[#E78B58] mb-3">Ready When You Are</p>
              <h2
                className="font-display font-semibold tracking-tight leading-[1.04]"
                style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
              >
                Replace scattered marketing tabs with one calm command center.
              </h2>
              <p className="text-base text-[#A7A29A] max-w-xl mt-4 leading-relaxed">
                Step directly into the pre-populated demo workspace or request a guided onboarding link for your brand.
              </p>
            </Reveal>

            <div className="pt-2">
              <MagneticButton
                type="button"
                onClick={onLaunchDemo}
                className="px-6 py-3.5 bg-[#315BDB] hover:bg-[#2549B8] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Open Live Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#292929] border border-white/10 rounded-2xl p-7">
            <h3 className="font-display text-xl font-semibold text-[#F5F2EB] mb-1.5">
              Request Studio Onboarding
            </h3>
            <p className="text-xs text-[#A7A29A] mb-5">
              Leave your business email and brand name to save an early workspace setup note.
            </p>

            <form onSubmit={handleLeadSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#F5F2EB] mb-1">
                  Business name
                </label>
                <input
                  type="text"
                  required
                  value={leadBusiness}
                  onChange={(e) => setLeadBusiness(e.target.value)}
                  placeholder="Atelier Solis Botanicals"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#171717] border border-white/15 rounded-lg text-[#F5F2EB] placeholder:text-[#A7A29A]/60 focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F5F2EB] mb-1">
                  Work email
                </label>
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="you@brand.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#171717] border border-white/15 rounded-lg text-[#F5F2EB] placeholder:text-[#A7A29A]/60 focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <button
                type="submit"
                disabled={leadStatus === 'submitting'}
                className="w-full py-2.5 px-4 bg-[#F5F2EB] hover:bg-[#FFFFFF] text-[#171717] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {leadStatus === 'submitting' ? 'Saving...' : 'Request Onboarding'}
              </button>

              {leadMessage && (
                <p
                  className={`text-xs pt-1 ${
                    leadStatus === 'error' ? 'text-[#FCA5A5]' : 'text-[#DCD7F5]'
                  }`}
                >
                  {leadMessage}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#171717] text-[#A7A29A] py-10 border-t border-[#292929]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-wrap items-center justify-between gap-6 text-xs">
          <span className="font-display text-sm font-semibold text-[#F5F2EB]">
            MarketMate AI
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#platform" className="hover:text-[#F5F2EB] transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-[#F5F2EB] transition-colors">
              Workflow
            </a>
            <a href="#pricing" className="hover:text-[#F5F2EB] transition-colors">
              Pricing
            </a>
            <a href="#business-model" className="hover:text-[#F5F2EB] transition-colors">
              Business Case
            </a>
            <a href="#faq" className="hover:text-[#F5F2EB] transition-colors">
              FAQ
            </a>
          </div>
          <span>© {new Date().getFullYear()} MarketMate AI</span>
        </div>
      </footer>
    </>
  );
}
