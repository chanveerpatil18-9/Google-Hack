import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../lib/api.ts';
import type { AIInsight, InsightCategory, WorkspaceSnapshot } from '../../types.ts';
import type { DashboardRoute } from './DashboardShell.tsx';

interface InsightsViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
  onNavigate: (route: DashboardRoute) => void;
}

export function InsightsView({
  token,
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: InsightsViewProps) {
  const [filter, setFilter] = useState<'All' | InsightCategory>('All');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = workspace.insights.filter((ins) => {
    if (ins.status === 'Dismissed') return false;
    return filter === 'All' || ins.category === filter;
  });

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const created = await api.generateInsights(token);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        insights: [...created, ...prev.insights],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate insights.');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatus = async (insight: AIInsight, status: AIInsight['status']) => {
    try {
      const updated = await api.updateInsight(token, insight.id, { status });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        insights: prev.insights.map((i) => (i.id === updated.id ? updated : i)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            Fractional CMO Briefings · {workspace.business.name}
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            AI Strategic Insights
          </h1>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="px-4 py-2 text-xs font-semibold bg-[#315BDB] hover:bg-[#2549B8] disabled:opacity-50 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{generating ? 'Analyzing Workspace...' : 'Generate Fresh Insights'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE5DA]/75 rounded-lg w-fit">
        {(['All', 'Opportunity', 'Retention', 'Channel Shift', 'Pricing'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              filter === cat
                ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                : 'text-[#66625B] hover:text-[#171717]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {/* Editorial Recommendation Feed */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl divide-y divide-[#E5E0D8]">
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#66625B]">
            No editorial recommendations in this category. Click “Generate Fresh Insights” to analyze your current workspace.
          </div>
        ) : (
          visible.map((ins) => (
            <article key={ins.id} className="p-6 lg:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#315BDB]">{ins.category}</span>
                  <span className="text-[#A7A29A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[#66625B]">
                    {ins.createdAt.slice(0, 10)}
                  </span>
                  <span className="text-[#A7A29A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#66625B]">{ins.status}</span>
                </div>
                <span className="font-mono text-xs font-semibold text-[#171717]">
                  {ins.impactEstimate}
                </span>
              </div>

              <h2 className="font-display text-xl lg:text-2xl font-semibold tracking-tight text-[#171717] leading-snug">
                {ins.title}
              </h2>

              <p className="text-sm leading-relaxed text-[#292929] max-w-3xl">{ins.summary}</p>

              <div className="bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg px-4 py-3 text-xs text-[#292929] space-y-1">
                <p>
                  <span className="font-semibold text-[#171717]">Evidence: </span>
                  {ins.evidence}
                </p>
                <p>
                  <span className="font-semibold text-[#315BDB]">Next Move: </span>
                  {ins.recommendedAction}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    handleStatus(ins, 'Actioned');
                    onNavigate(ins.category === 'Pricing' ? 'offers' : 'studio');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#171717] hover:bg-[#315BDB] text-white rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>
                    {ins.category === 'Pricing' ? 'Create Offer' : 'Draft in Content Studio'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {ins.status !== 'Actioned' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(ins, 'Actioned')}
                    className="px-3 py-2 text-xs font-medium text-[#292929] border border-[#E5E0D8] hover:border-[#171717] rounded-lg cursor-pointer"
                  >
                    Mark Actioned
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleStatus(ins, 'Dismissed')}
                  className="px-3 py-2 text-xs font-medium text-[#66625B] hover:text-[#171717] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
