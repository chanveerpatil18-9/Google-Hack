import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import type { AnalyticsPayload } from '../../types.ts';
import type { DashboardRoute } from './DashboardShell.tsx';
import type { WorkspaceSnapshot } from '../../types.ts';

interface OverviewViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onNavigate: (route: DashboardRoute) => void;
}

export function OverviewView({ token, workspace, onNavigate }: OverviewViewProps) {
  const prefersReduced = useReducedMotion();
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getAnalytics(token, '30D')
      .then((data) => {
        if (active) setAnalytics(data);
      })
      .catch((error) => {
        if (active) {
          setAnalyticsError(error instanceof Error ? error.message : 'Unable to load analytics.');
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const totalRevenue = analytics?.totals.revenue;
  const totalSpend = analytics?.totals.spend;
  const roas = analytics ? analytics.totals.roas.toFixed(2) : '—';
  const avgMargin =
    workspace.products.length > 0
      ? Math.round(
          workspace.products.reduce((s, p) => s + p.marginPercent, 0) / workspace.products.length,
        )
      : 0;
  const activeCampaigns = workspace.campaigns.filter((c) => c.status === 'Active').length;
  const goalProgress = analytics
    ? Math.min(
        100,
        Math.round((analytics.totals.revenue / Math.max(workspace.business.monthlyRevenueGoal, 1)) * 100),
      )
    : null;

  const unreadInsights = workspace.insights.filter((i) => i.status !== 'Dismissed').slice(0, 3);
  const chartMax = analytics
    ? Math.max(...analytics.series.flatMap((point) => [point.revenue, point.spend]), 1)
    : 1;
  const chartPath = (values: number[]) =>
    values
      .map((value, idx) => {
        const x = (idx / Math.max(values.length - 1, 1)) * 568 + 16;
        const y = 180 - (value / chartMax) * 145;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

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
            {totalRevenue === undefined ? '—' : `$${totalRevenue.toLocaleString()}`}
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            {goalProgress === null
              ? 'Loading 30-day campaign results'
              : `${goalProgress}% of $${workspace.business.monthlyRevenueGoal.toLocaleString()} monthly goal`}
          </p>
        </div>

        <div className="p-5 lg:p-6">
          <p className="text-xs text-[#66625B]">Blended ROAS</p>
          <p className="font-mono text-2xl font-semibold text-[#315BDB] mt-1 tabular-nums">
            {analytics ? `${roas}×` : '—'}
          </p>
          <p className="text-xs text-[#66625B] mt-1.5 tabular-nums">
            {totalSpend === undefined ? 'Loading results' : `$${totalSpend.toLocaleString()} reported spend`}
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
                Revenue vs. Spend (30D)
              </h2>
              <p className="text-xs text-[#66625B] mt-0.5">
                Based on campaign results recorded in this workspace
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

          {analyticsError && (
            <p className="py-3 text-xs text-[#B91C1C]">{analyticsError}</p>
          )}
          {analytics && (
            <div className="mb-3 text-xs text-[#66625B]">
              {analytics.dataSource === 'sample'
                ? 'Illustrative sample data — not live campaign results.'
                : analytics.dataSource === 'mixed'
                  ? 'Includes sample and manually recorded campaign results.'
                  : analytics.hasPerformanceData
                    ? 'Calculated from recorded or imported results.'
                    : 'No results recorded yet. Add campaign metrics to populate this chart.'}
            </div>
          )}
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
              d={chartPath(analytics?.series.map((point) => point.revenue) ?? [])}
              fill="none"
              stroke="#315BDB"
              strokeWidth="3"
              strokeLinecap="round"
              initial={prefersReduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.path
              d={chartPath(analytics?.series.map((point) => point.spend) ?? [])}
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
            {analytics?.series.map((point, index) =>
              index === 0 ||
              index === Math.floor((analytics.series.length - 1) / 2) ||
              index === analytics.series.length - 1 ? (
                <span key={point.label}>{point.label}</span>
              ) : null,
            )}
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
