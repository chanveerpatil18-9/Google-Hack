import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BarChart3,
  Briefcase,
  CalendarRange,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { WorkspaceSnapshot } from '../../types.ts';
import { AnalyticsView } from './AnalyticsView.tsx';
import { BusinessProfileView } from './BusinessProfileView.tsx';
import { CampaignsView } from './CampaignsView.tsx';
import { ContentStudioView } from './ContentStudioView.tsx';
import { CustomersView } from './CustomersView.tsx';
import { InsightsView } from './InsightsView.tsx';
import { OffersView } from './OffersView.tsx';
import { OverviewView } from './OverviewView.tsx';

export type DashboardRoute =
  | 'overview'
  | 'studio'
  | 'campaigns'
  | 'customers'
  | 'offers'
  | 'analytics'
  | 'insights'
  | 'business';

interface DashboardShellProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
  onExitToLanding: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: DashboardRoute; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'studio', label: 'Content Studio', icon: FileText },
  { id: 'campaigns', label: 'Campaigns', icon: CalendarRange },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'offers', label: 'Offers', icon: Tag },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'insights', label: 'AI Insights', icon: Lightbulb },
  { id: 'business', label: 'Brand & Products', icon: Briefcase },
];

const DASHBOARD_ROUTE_KEY = 'marketmate.dashboardRoute';

function isDashboardRoute(value: string | null): value is DashboardRoute {
  return NAV_ITEMS.some((item) => item.id === value);
}

export function DashboardShell({
  token,
  workspace,
  onWorkspaceUpdate,
  onExitToLanding,
  onSignOut,
}: DashboardShellProps) {
  const prefersReduced = useReducedMotion();
  const [route, setRoute] = useState<DashboardRoute>(() => {
    const savedRoute = localStorage.getItem(DASHBOARD_ROUTE_KEY);
    return isDashboardRoute(savedRoute) ? savedRoute : 'overview';
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === route) ?? NAV_ITEMS[0];

  const handleSelectRoute = (next: DashboardRoute) => {
    setRoute(next);
    localStorage.setItem(DASHBOARD_ROUTE_KEY, next);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#171717] flex">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:w-[248px] shrink-0 flex-col justify-between bg-[#FFFFFF] border-r border-[#E5E0D8] sticky top-0 h-screen">
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-[#E5E0D8]">
            <button
              type="button"
              onClick={onExitToLanding}
              className="font-display text-lg font-bold tracking-tight text-[#171717] hover:text-[#315BDB] transition-colors cursor-pointer"
            >
              MarketMate
            </button>
          </div>

          <div className="px-4 py-5 border-b border-[#E5E0D8]">
            <p className="text-[11px] font-medium text-[#66625B]">Active Brand</p>
            <p className="text-sm font-semibold text-[#171717] truncate mt-0.5">
              {workspace.business.name}
            </p>
          </div>

          <nav aria-label="Workspace navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectRoute(item.id)}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#315BDB] ${
                    active ? 'text-[#315BDB]' : 'text-[#292929] hover:bg-[#FAF8F4]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebarActivePill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#F5F2EB] border border-[#E5E0D8] rounded-lg"
                    />
                  )}
                  <Icon className="w-4 h-4 relative z-10 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E5E0D8] space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-[#171717] truncate">{workspace.user.name}</p>
            <p className="text-[11px] text-[#66625B] truncate">{workspace.user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitToLanding}
              className="flex-1 py-2 px-3 text-xs font-medium text-[#292929] bg-[#FAF8F4] hover:bg-[#EAE5DA] border border-[#E5E0D8] rounded-lg transition-colors cursor-pointer"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="p-2 text-[#66625B] hover:text-[#171717] border border-[#E5E0D8] rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#171717]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 bg-[#FFFFFF] h-full border-r border-[#E5E0D8] flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8]">
                <span className="font-display text-lg font-bold">MarketMate</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectRoute(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg ${
                        active ? 'bg-[#F5F2EB] text-[#315BDB]' : 'text-[#292929]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="py-2 px-3 text-xs font-semibold border border-[#E5E0D8] rounded-lg text-left"
            >
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Breadcrumb Top Bar */}
        <header className="h-16 bg-[#FFFFFF] border-b border-[#E5E0D8] px-6 lg:px-10 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 text-[#171717] rounded-md hover:bg-[#FAF8F4]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs text-[#66625B] truncate">
              <span className="font-medium text-[#171717] truncate">{workspace.business.name}</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#315BDB]">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectRoute('studio')}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#FAF8F4] hover:bg-[#EAE5DA] border border-[#E5E0D8] text-[#171717] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              New Content Draft
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-6 lg:px-10 py-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {route === 'overview' && (
                <OverviewView token={token} workspace={workspace} onNavigate={handleSelectRoute} />
              )}
              {route === 'studio' && (
                <ContentStudioView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                />
              )}
              {route === 'campaigns' && (
                <CampaignsView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                />
              )}
              {route === 'customers' && (
                <CustomersView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                />
              )}
              {route === 'offers' && (
                <OffersView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                />
              )}
              {route === 'analytics' && <AnalyticsView token={token} />}
              {route === 'insights' && (
                <InsightsView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                  onNavigate={handleSelectRoute}
                />
              )}
              {route === 'business' && (
                <BusinessProfileView
                  token={token}
                  workspace={workspace}
                  onWorkspaceUpdate={onWorkspaceUpdate}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
