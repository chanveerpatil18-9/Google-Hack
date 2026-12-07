import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { MagneticButton } from '../MotionPrimitives.tsx';
import { HeroSection } from './HeroSection.tsx';
import { HowItWorksAndPricing } from './HowItWorksAndPricing.tsx';
import { InteractiveShowcaseSection } from './InteractiveShowcaseSection.tsx';
import { PinnedStorySection } from './PinnedStorySection.tsx';
import { ProductIntroSection } from './ProductIntroSection.tsx';

interface LandingPageProps {
  onLaunchDemo: () => void;
  onOpenAuth: (mode: 'login' | 'register', plan?: string) => void;
  demoLoading: boolean;
}

export function LandingPage({
  onLaunchDemo,
  onOpenAuth,
  demoLoading,
}: LandingPageProps) {
  const prefersReduced = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171717]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#315BDB] focus:text-white focus:rounded-lg focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Top Bar Contract: 3 zones, single-line brand + 5 links + 1 primary action */}
      <header className="sticky top-0 z-40 bg-[#F5F2EB]/92 backdrop-blur-md border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean Single-Line Wordmark */}
          <a
            href="#"
            className="font-display text-lg font-bold tracking-tight text-[#171717] whitespace-nowrap shrink-0"
          >
            MarketMate
          </a>

          {/* Zone 2: 4 Clean Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#292929]">
            <a
              href="#platform"
              className="hover:text-[#315BDB] transition-colors whitespace-nowrap shrink-0"
            >
              Platform
            </a>
            <a
              href="#workflow"
              className="hover:text-[#315BDB] transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#pricing"
              className="hover:text-[#315BDB] transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#business-model"
              className="hover:text-[#315BDB] transition-colors whitespace-nowrap shrink-0"
            >
              Business Case
            </a>
            <a
              href="#faq"
              className="hover:text-[#315BDB] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <MagneticButton
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-xs font-semibold bg-[#171717] hover:bg-[#315BDB] text-[#F5F2EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Workspace
            </MagneticButton>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 text-[#171717] rounded-lg hover:bg-[#171717]/5 focus-visible:outline-2 focus-visible:outline-[#315BDB]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#171717]/10 bg-[#F5F2EB] px-6 py-4 flex flex-col gap-3 text-sm font-medium">
            <a href="#platform" onClick={() => setMobileMenuOpen(false)}>
              Platform
            </a>
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)}>
              Workflow
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>
              Pricing
            </a>
            <a href="#business-model" onClick={() => setMobileMenuOpen(false)}>
              Business Case
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
              FAQ
            </a>
          </div>
        )}

        {/* Scroll Progress Hairline */}
        {!prefersReduced && (
          <motion.div
            style={{ scaleX, transformOrigin: '0%' }}
            className="h-[2px] bg-[#315BDB] w-full"
          />
        )}
      </header>

      <main id="main-content">
        <HeroSection
          onLaunchDemo={onLaunchDemo}
          onOpenAuth={(mode) => onOpenAuth(mode)}
          demoLoading={demoLoading}
        />
        <ProductIntroSection />
        <PinnedStorySection />
        <InteractiveShowcaseSection onLaunchDemo={onLaunchDemo} />
        <HowItWorksAndPricing
          onLaunchDemo={onLaunchDemo}
          onSelectPlan={(plan) => onOpenAuth('register', plan)}
        />
      </main>
    </div>
  );
}
