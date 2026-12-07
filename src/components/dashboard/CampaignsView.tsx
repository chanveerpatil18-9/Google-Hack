import { Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api.ts';
import type { Campaign, CampaignStatus, WorkspaceSnapshot } from '../../types.ts';

interface CampaignsViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
}

export function CampaignsView({
  token,
  workspace,
  onWorkspaceUpdate,
}: CampaignsViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [showPlanner, setShowPlanner] = useState(false);
  const [productId, setProductId] = useState(workspace.products[0]?.id ?? '');
  const [objective, setObjective] = useState('Increase repeat serum orders across email and social');
  const [targetSegment, setTargetSegment] = useState(
    workspace.segments[0]?.name ?? 'High-Intent Repeat Buyers',
  );
  const [budget, setBudget] = useState(3200);
  const [durationWeeks, setDurationWeeks] = useState(3);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    workspace.campaigns[0]?.id ?? '',
  );
  const [showMetricsForm, setShowMetricsForm] = useState(false);
  const [savingMetrics, setSavingMetrics] = useState(false);
  const [metricChannel, setMetricChannel] = useState('Other');
  const [metricsInput, setMetricsInput] = useState({
    impressions: '',
    clicks: '',
    sessions: '',
    conversions: '',
    spend: '',
    revenue: '',
  });

  const selectedCampaign =
    workspace.campaigns.find((c) => c.id === selectedCampaignId) ?? workspace.campaigns[0] ?? null;

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanning(true);
    setError(null);
    try {
      const created = await api.generateCampaignPlan(token, {
        productId,
        objective,
        budget,
        targetSegment,
        durationWeeks,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        campaigns: [created, ...prev.campaigns],
      }));
      setSelectedCampaignId(created.id);
      setShowPlanner(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate campaign plan.');
    } finally {
      setPlanning(false);
    }
  };

  const handleStatusChange = async (campaign: Campaign, status: CampaignStatus) => {
    try {
      const updated = await api.updateCampaign(token, campaign.id, { status });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => (c.id === updated.id ? updated : c)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleToggleDeliverable = async (campaign: Campaign, delId: string) => {
    const nextDeliverables = campaign.deliverables.map((d) =>
      d.id === delId ? { ...d, done: !d.done } : d,
    );
    try {
      const updated = await api.updateCampaign(token, campaign.id, {
        deliverables: nextDeliverables,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => (c.id === updated.id ? updated : c)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update deliverable.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteCampaign(token, id);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        campaigns: prev.campaigns.filter((c) => c.id !== id),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleRecordMetrics = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCampaign) return;
    const values = {
      impressions: Number(metricsInput.impressions || 0),
      clicks: Number(metricsInput.clicks || 0),
      sessions: Number(metricsInput.sessions || 0),
      conversions: Number(metricsInput.conversions || 0),
      spend: Number(metricsInput.spend || 0),
      revenue: Number(metricsInput.revenue || 0),
    };
    if (!Object.values(values).some((value) => value > 0)) {
      setError('Enter at least one non-zero campaign result.');
      return;
    }

    setSavingMetrics(true);
    setError(null);
    try {
      await api.recordCampaignMetric(token, selectedCampaign.id, {
        channel: metricChannel,
        source: 'manual',
        ...values,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((campaign) =>
          campaign.id === selectedCampaign.id
            ? {
                ...campaign,
                spent: campaign.spent + values.spend,
                attributedRevenue: campaign.attributedRevenue + values.revenue,
                conversions: campaign.conversions + values.conversions,
              }
            : campaign,
        ),
      }));
      setMetricsInput({
        impressions: '',
        clicks: '',
        sessions: '',
        conversions: '',
        spend: '',
        revenue: '',
      });
      setShowMetricsForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record campaign results.');
    } finally {
      setSavingMetrics(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            Multi-Channel Execution · {workspace.campaigns.length} Campaigns
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            Campaigns &amp; Timelines
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#EAE5DA]/75 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                  : 'text-[#66625B] hover:text-[#171717]'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                  : 'text-[#66625B] hover:text-[#171717]'
              }`}
            >
              Timeline View
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPlanner((v) => !v)}
            className="px-4 py-2 text-xs font-semibold bg-[#315BDB] hover:bg-[#2549B8] text-white rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>AI Campaign Plan</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {showPlanner && (
        <form
          onSubmit={handleGeneratePlan}
          className="bg-[#FFFFFF] border border-[#315BDB]/40 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-[#292929] mb-1">Product Focus</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            >
              {workspace.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-[#292929] mb-1">Objective</label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#292929] mb-1">Segment</label>
            <input
              type="text"
              value={targetSegment}
              onChange={(e) => setTargetSegment(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-[#292929] mb-1">Budget $</label>
            <input
              type="number"
              min={100}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
            />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              disabled={planning}
              className="w-full py-2 px-4 bg-[#315BDB] hover:bg-[#2549B8] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{planning ? 'Building...' : 'Build Plan'}</span>
            </button>
          </div>
        </form>
      )}

      {viewMode === 'table' ? (
        <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66625B] bg-[#FAF8F4]">
                  <th className="py-3 px-6">Campaign</th>
                  <th className="py-3 px-4">Channels</th>
                  <th className="py-3 px-4">Window</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Budget</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8] text-sm">
                {workspace.campaigns.map((camp) => (
                  <tr
                    key={camp.id}
                    onClick={() => setSelectedCampaignId(camp.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedCampaign?.id === camp.id ? 'bg-[#FAF8F4]' : 'hover:bg-[#FAF8F4]/60'
                    }`}
                  >
                    <td className="py-4 px-6">
                      <p className="font-semibold text-[#171717]">{camp.name}</p>
                      <p className="text-xs text-[#66625B] mt-0.5">{camp.productName}</p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#292929]">
                      {camp.channels.join(' · ')}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-[#66625B] tabular-nums">
                      {camp.startDate} → {camp.endDate}
                    </td>
                    <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={camp.status}
                        onChange={(e) =>
                          handleStatusChange(camp, e.target.value as CampaignStatus)
                        }
                        className="px-2.5 py-1 text-xs font-medium bg-[#FAF8F4] border border-[#E5E0D8] rounded-md"
                      >
                        <option value="Planned">Planned</option>
                        <option value="Active">Active</option>
                        <option value="Paused">Paused</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs tabular-nums">
                      ${camp.budget.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#315BDB]">
                      ${camp.attributedRevenue.toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleDelete(camp.id)}
                        aria-label={`Delete ${camp.name}`}
                        className="p-1.5 text-[#A7A29A] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-[#66625B] pb-3 border-b border-[#E5E0D8]">
            <span>Schedule Overview</span>
            <span className="font-mono">Nov 2026 — Jan 2027</span>
          </div>
          <div className="space-y-4">
            {workspace.campaigns.map((camp, idx) => (
              <div
                key={camp.id}
                onClick={() => setSelectedCampaignId(camp.id)}
                className="space-y-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171717]">
                    {camp.name} · <span className="font-normal text-[#66625B]">{camp.channels.join(', ')}</span>
                  </span>
                  <span className="font-mono text-[#66625B] tabular-nums">
                    {camp.startDate} to {camp.endDate}
                  </span>
                </div>
                <div className="h-7 bg-[#FAF8F4] border border-[#E5E0D8] rounded-md relative overflow-hidden flex items-center">
                  <div
                    style={{
                      marginLeft: `${(idx * 14) % 45}%`,
                      width: `${Math.min(68, 34 + camp.deliverables.length * 9)}%`,
                      backgroundColor:
                        camp.status === 'Active'
                          ? '#315BDB'
                          : camp.status === 'Planned'
                          ? '#E78B58'
                          : '#A7A29A',
                    }}
                    className="h-5 rounded px-2.5 flex items-center justify-between text-[11px] font-medium text-white"
                  >
                    <span className="truncate">{camp.status}</span>
                    <span className="font-mono tabular-nums">${camp.budget}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Campaign Deliverables Drawer */}
      {selectedCampaign && (
        <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8]">
            <div>
              <p className="text-xs text-[#66625B]">Deliverables Checklist</p>
              <h2 className="font-display text-lg font-semibold text-[#171717]">
                {selectedCampaign.name} — {selectedCampaign.objective}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#66625B] tabular-nums">
              {selectedCampaign.deliverables.filter((d) => d.done).length} /{' '}
              {selectedCampaign.deliverables.length} complete
            </span>
            <button
              type="button"
              onClick={() => {
                if (!showMetricsForm) {
                  setMetricChannel(selectedCampaign.channels[0] ?? 'Other');
                }
                setShowMetricsForm((shown) => !shown);
              }}
              className="px-3 py-2 text-xs font-semibold bg-[#315BDB] hover:bg-[#2549B8] text-white rounded-lg"
            >
              {showMetricsForm ? 'Cancel' : 'Record Results'}
            </button>
          </div>

          {showMetricsForm && (
            <form
              onSubmit={handleRecordMetrics}
              className="my-4 grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            >
              <label className="col-span-full text-xs font-medium text-[#292929]">
                Reporting channel
                <select
                  value={metricChannel}
                  onChange={(event) => setMetricChannel(event.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E5E0D8] rounded-lg"
                >
                  {selectedCampaign.channels.map((channel) => (
                    <option key={channel} value={channel}>
                      {channel}
                    </option>
                  ))}
                  {!selectedCampaign.channels.includes('Other') && (
                    <option value="Other">Other / not attributed</option>
                  )}
                </select>
              </label>
              {(
                [
                  ['impressions', 'Impressions'],
                  ['clicks', 'Clicks'],
                  ['sessions', 'Sessions'],
                  ['conversions', 'Conversions'],
                  ['spend', 'Spend'],
                  ['revenue', 'Attributed revenue'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="text-xs font-medium text-[#292929]">
                  {label}
                  <input
                    type="number"
                    min="0"
                    step={key === 'spend' || key === 'revenue' ? '0.01' : '1'}
                    value={metricsInput[key]}
                    onChange={(event) =>
                      setMetricsInput((current) => ({ ...current, [key]: event.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E5E0D8] rounded-lg"
                  />
                </label>
              ))}
              <p className="col-span-full text-xs text-[#66625B]">
                Enter results from your campaign reports. These values are manually recorded, not
                automatically fetched from social platforms.
              </p>
              <button
                type="submit"
                disabled={savingMetrics}
                className="col-span-full justify-self-start px-4 py-2 text-xs font-semibold bg-[#171717] text-white rounded-lg disabled:opacity-60"
              >
                {savingMetrics ? 'Saving…' : 'Save Results'}
              </button>
            </form>
          )}

          <div className="divide-y divide-[#E5E0D8] mt-2">
            {selectedCampaign.deliverables.map((del) => (
              <div
                key={del.id}
                onClick={() => handleToggleDeliverable(selectedCampaign, del.id)}
                className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF8F4] px-2 rounded"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center ${
                      del.done ? 'bg-[#315BDB] text-white' : 'border border-[#A7A29A]'
                    }`}
                  >
                    {del.done && <Check className="w-3 h-3" />}
                  </span>
                  <span
                    className={`text-sm ${
                      del.done ? 'line-through text-[#A7A29A]' : 'text-[#171717] font-medium'
                    }`}
                  >
                    {del.title}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-[#66625B] font-mono tabular-nums">
                  <span>{del.channel}</span>
                  <span>{del.dueDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
