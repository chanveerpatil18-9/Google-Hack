import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { DashboardRoute } from './DashboardShell.tsx';
import type { WorkspaceSnapshot } from '../../types.ts';

interface OverviewViewProps {
  workspace: WorkspaceSnapshot;
  onNavigate: (route: DashboardRoute) => void;
}

export function OverviewView({ workspace, onNavigate }: OverviewViewProps) {
  const prefersReduced = useReducedMotion();

  const totalRevenue = workspace.campaigns.reduce((s, c) => s + c.attributedRevenue, 0);
  const totalSpend = workspace.campaigns.reduce((s, c) => s + c.spent, 0);
  const roas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : '0.00';
  const avgMargin =
    workspace.products.length > 0
      ? Math.round(
          workspace.products.reduce((s, p) => s + p.marginPercent, 0) / workspace.products.length,
        )
      : 0;
  const activeCampaigns = workspace.campaigns.filter((c) => c.status === 'Active').length;
  const goalProgress = Math.min(
    100,
    Math.round((totalRevenue / Math.max(workspace.business.monthlyRevenueGoal, 1)) * 100),
  );

  const unreadInsights = workspace.insights.filter((i) => i.status !== 'Dismissed').slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Command Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            {workspace.business.name} · {workspace.business.industry}
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            Business Command Center
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="px-4 py-2 text-xs font-semibold bg-[#315BDB] hover:bg-[#2549B8] text-white rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>Open Content Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Flat Ledger KPI Strip (no nested cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E0D8] bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl">
        <div className="p-5 lg:p-6">
          <p className="text-xs text-[#66625B]">Attributed Revenue</p>
          <p className="font-mono text-2xl font-semibold text-[#171717] mt-1 tabular-nums">
            ${totalRevenue.toLocaleString()}
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            {goalProgress}% of ${workspace.business.monthlyRevenueGoal.toLocaleString()} monthly goal
          </p>
        </div>

        <div className="p-5 lg:p-6">
          <p className="text-xs text-[#66625B]">Blended ROAS</p>
          <p className="font-mono text-2xl font-semibold text-[#315BDB] mt-1 tabular-nums">
            {roas}×
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            ${totalSpend.toLocaleString()} total spend
          </p>
        </div>

        <div className="p-5 lg:p-6">
          <p className="text-xs text-[#66625B]">Active Campaigns</p>
          <p className="font-mono text-2xl font-semibold text-[#171717] mt-1 tabular-nums">
            {activeCampaigns}
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            {workspace.content.length} assets in Content Studio
          </p>
        </div>

        <div className="p-5 lg:p-6">
          <p className="text-xs text-[#66625B]">Catalog Avg Margin</p>
          <p className="font-mono text-2xl font-semibold text-[#171717] mt-1 tabular-nums">
            {avgMargin}%
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            Across {workspace.products.length} products
          </p>
        </div>
      </div>

      {/* Main Asymmetric Split: Chart + Editorial Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Revenue Trajectory */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#171717]">
                Revenue vs. Campaign Spend
              </h2>
              <p className="text-xs text-[#66625B] mt-0.5">
                Six-week trajectory across active channels
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-[#315BDB] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Full Intelligence</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <svg viewBox="0 0 600 200" className="w-full h-52 overflow-visible">
            {[40, 85, 130, 175].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="600"
                y2={y}
                stroke="#E5E0D8"
                strokeWidth="1"
              />
            ))}
            <motion.path
              d="M 15 162 C 110 150, 195 128, 285 112 C 375 96, 465 56, 585 32"
              fill="none"
              stroke="#315BDB"
              strokeWidth="3"
              strokeLinecap="round"
              initial={prefersReduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.path
              d="M 15 178 C 115 174, 210 166, 300 158 C 405 150, 495 142, 585 132"
              fill="none"
              stroke="#E78B58"
              strokeWidth="2"
              strokeDasharray="5 5"
              initial={prefersReduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>

          <div className="flex items-center justify-between text-xs font-mono text-[#66625B] pt-3 border-t border-[#E5E0D8]">
            <span>Wk 1</span>
            <span>Wk 2</span>
            <span>Wk 3</span>
            <span>Wk 4</span>
            <span>Wk 5</span>
            <span>Wk 6</span>
          </div>
        </div>

        {/* Priority Editorial Insights */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8]">
            <h2 className="font-display text-lg font-semibold text-[#171717]">
              Priority AI Insights
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="text-xs font-semibold text-[#315BDB] hover:underline cursor-pointer"
            >
              View Feed
            </button>
          </div>

          <div className="divide-y divide-[#E5E0D8]">
            {unreadInsights.length === 0 ? (
              <p className="py-8 text-sm text-[#66625B]">
                No pending insights. Generate fresh recommendations from the AI Insights feed.
              </p>
            ) : (
              unreadInsights.map((insight) => (
                <div key={insight.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#66625B]">
                    <span className="font-medium text-[#315BDB]">{insight.category}</span>
                    <span className="font-mono text-[#171717]">{insight.impactEstimate}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#171717] leading-snug">
                    {insight.title}
                  </p>
                  <p className="text-xs text-[#66625B] leading-relaxed">
                    {insight.recommendedAction}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Active Campaigns Ledger Table */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E0D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#171717]">Campaign Ledger</h2>
          <button
            type="button"
            onClick={() => onNavigate('campaigns')}
            className="text-xs font-semibold text-[#315BDB] hover:underline cursor-pointer"
          >
            Manage Campaigns
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66625B] bg-[#FAF8F4]">
                <th className="py-3 px-6">Campaign</th>
                <th className="py-3 px-4">Segment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Budget</th>
                <th className="py-3 px-6 text-right">Attributed Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] text-sm">
              {workspace.campaigns.map((camp) => (
                <tr key={camp.id} className="hover:bg-[#FAF8F4]/80 transition-colors">
                  <td className="py-3.5 px-6 font-medium text-[#171717]">
                    {camp.name}
                    <span className="block text-xs font-normal text-[#66625B]">
                      {camp.productName}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#292929]">{camp.targetSegment}</td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#171717]">
                    {camp.status}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    ${camp.budget.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold tabular-nums text-[#315BDB]">
                    ${camp.attributedRevenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
