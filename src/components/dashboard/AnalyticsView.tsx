import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import type { AnalyticsPayload } from '../../types.ts';

interface AnalyticsViewProps {
  token: string;
}

export function AnalyticsView({ token }: AnalyticsViewProps) {
  const prefersReduced = useReducedMotion();
  const [timeframe, setTimeframe] = useState<'7D' | '30D' | '90D'>('30D');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getAnalytics(token, timeframe)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, timeframe]);

  const maxRev = data ? Math.max(...data.series.map((s) => s.revenue), 1) : 1;

  const buildPath = (values: number[], width: number, height: number) => {
    if (values.length === 0) return '';
    return values
      .map((val, idx) => {
        const x = (idx / Math.max(values.length - 1, 1)) * (width - 32) + 16;
        const y = height - 20 - (val / maxRev) * (height - 44);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            Business Intelligence &amp; Channel Attribution
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            Growth Analytics
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAE5DA]/75 rounded-lg">
          {(['7D', '30D', '90D'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                timeframe === tf
                  ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                  : 'text-[#66625B] hover:text-[#171717]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {data && (
        <div
          className={`px-4 py-3 text-xs font-medium rounded-lg border ${
            data.dataSource === 'sample'
              ? 'text-[#854D0E] bg-[#FEFCE8] border-[#FDE68A]'
              : data.hasPerformanceData
                ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                : 'text-[#66625B] bg-[#FAF8F4] border-[#E5E0D8]'
          }`}
        >
          {data.dataSource === 'sample'
            ? 'Illustrative sample metrics only — these are not live campaign results.'
            : data.dataSource === 'mixed'
              ? 'Includes both sample and manually recorded campaign metrics.'
              : data.hasPerformanceData
                ? 'Metrics are calculated from campaign results recorded in this workspace.'
                : 'No campaign results have been recorded for this period. Add real results from Campaigns to populate analytics.'}
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 divide-y md:divide-y-0 md:divide-x divide-[#E5E0D8] bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl">
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Impressions</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                {data.totals.impressions.toLocaleString()}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Clicks</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                {data.totals.clicks.toLocaleString()}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Conversions</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                {data.totals.conversions.toLocaleString()}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Attributed Revenue</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                ${data.totals.revenue.toLocaleString()}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Campaign Spend</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                ${data.totals.spend.toLocaleString()}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Blended ROAS</p>
              <p className="font-mono text-xl font-semibold text-[#315BDB] mt-1 tabular-nums">
                {data.totals.roas}×
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Conversion Rate</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                {data.totals.conversionRate}%
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#66625B]">Avg Order Value</p>
              <p className="font-mono text-xl font-semibold mt-1 tabular-nums">
                ${data.totals.avgOrderValue}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Dual-Series SVG Chart */}
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Revenue vs. Spend ({data.timeframe})
                  </h2>
                  <p className="text-xs text-[#66625B] mt-0.5">
                    Cobalt = Revenue · Muted Orange = Ad Spend
                  </p>
                </div>
              </div>

              <svg viewBox="0 0 600 220" className="w-full h-56 overflow-visible">
                {[40, 95, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#E5E0D8" strokeWidth="1" />
                ))}
                <motion.path
                  key={`rev-${timeframe}`}
                  d={buildPath(
                    data.series.map((s) => s.revenue),
                    600,
                    220,
                  )}
                  fill="none"
                  stroke="#315BDB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={prefersReduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.path
                  key={`sp-${timeframe}`}
                  d={buildPath(
                    data.series.map((s) => s.spend),
                    600,
                    220,
                  )}
                  fill="none"
                  stroke="#E78B58"
                  strokeWidth="2.5"
                  strokeDasharray="5 5"
                  initial={prefersReduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              {data.series.length === 0 && (
                <p className="text-center text-xs text-[#66625B]">
                  No recorded results for this time period.
                </p>
              )}

              <div className="flex justify-between text-xs font-mono text-[#66625B] pt-3 border-t border-[#E5E0D8]">
                {data.series.map((s) => (
                  <span key={s.label}>{s.label}</span>
                ))}
              </div>
            </div>

            {/* Conversion Funnel */}
            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-5">
              <div className="pb-3 border-b border-[#E5E0D8]">
                <h2 className="font-display text-lg font-semibold">Conversion Funnel</h2>
                <p className="text-xs text-[#66625B] mt-0.5">
                  Drop-off across acquisition stages
                </p>
              </div>
              <div className="space-y-4">
                {data.funnel.length === 0 && (
                  <p className="text-xs text-[#66625B]">
                    Record impressions, clicks, sessions, and conversions to see the funnel.
                  </p>
                )}
                {data.funnel.map((step, idx) => (
                  <div key={step.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#171717]">{step.stage}</span>
                      <span className="font-mono text-[#66625B] tabular-nums">
                        {step.count.toLocaleString()} ({step.rate}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#FAF8F4] border border-[#E5E0D8] rounded-full overflow-hidden">
                      <motion.div
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.6, delay: idx * 0.08 }}
                        style={{
                          width: `${Math.max(8, 100 - idx * 24)}%`,
                          transformOrigin: 'left',
                        }}
                        className="h-full bg-[#315BDB] rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Channel Attribution Table */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF8F4]">
              <h2 className="font-display text-lg font-semibold">Channel Attribution</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66625B]">
                    <th className="py-3 px-6">Channel</th>
                    <th className="py-3 px-4 text-right">Sessions</th>
                    <th className="py-3 px-4 text-right">Conversions</th>
                    <th className="py-3 px-4 text-right">Spend</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-6 text-right">ROAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8] text-sm">
                  {data.channels.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 px-6 text-center text-xs text-[#66625B]">
                        No channel results recorded for this period.
                      </td>
                    </tr>
                  )}
                  {data.channels.map((ch) => (
                    <tr key={ch.channel} className="hover:bg-[#FAF8F4]/70">
                      <td className="py-3.5 px-6 font-semibold text-[#171717]">{ch.channel}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        {ch.sessions.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        {ch.conversions.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        ${ch.spend.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        ${ch.revenue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold text-[#315BDB] tabular-nums">
                        {ch.roas}×
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
