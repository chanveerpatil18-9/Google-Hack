import { Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api.ts';
import type { LifecycleStage, WorkspaceSnapshot } from '../../types.ts';

interface CustomersViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
}

export function CustomersView({
  token,
  workspace,
  onWorkspaceUpdate,
}: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [lifecycleFilter, setLifecycleFilter] = useState<'All' | LifecycleStage>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [lifecycle, setLifecycle] = useState<LifecycleStage>('New');
  const [ltv, setLtv] = useState(120);
  const [ordersCount, setOrdersCount] = useState(1);

  const [segmenting, setSegmenting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = workspace.customers.filter((c) => {
    const matchesLifecycle = lifecycleFilter === 'All' || c.lifecycle === lifecycleFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.segment.toLowerCase().includes(q);
    return matchesLifecycle && matchesQuery;
  });

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createCustomer(token, {
        name,
        email,
        city: city || 'Remote',
        segment: workspace.segments[0]?.name ?? 'First-Order Explorers',
        lifecycle,
        lifetimeValue: ltv,
        ordersCount,
        lastPurchaseDate: new Date().toISOString().slice(0, 10),
        engagementScore: 78,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      setName('');
      setEmail('');
      setCity('');
      setShowAdd(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add customer.');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await api.deleteCustomer(token, id);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleAiSegment = async () => {
    setSegmenting(true);
    setError(null);
    try {
      const segments = await api.generateSegments(token);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        segments,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Segmentation failed.');
    } finally {
      setSegmenting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            CRM &amp; Cohort Intelligence · {workspace.customers.length} Contacts
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            Customers &amp; Segmentation
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-3.5 py-2 text-xs font-semibold border border-[#E5E0D8] hover:border-[#171717] bg-[#FFFFFF] text-[#171717] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Customer</span>
          </button>
          <button
            type="button"
            onClick={handleAiSegment}
            disabled={segmenting}
            className="px-4 py-2 text-xs font-semibold bg-[#315BDB] hover:bg-[#2549B8] text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{segmenting ? 'Analyzing Cohorts...' : 'Run AI Segmentation'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddCustomer}
          className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Maya Lin"
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maya@studio.co"
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Seattle, WA"
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Lifecycle</label>
            <select
              value={lifecycle}
              onChange={(e) => setLifecycle(e.target.value as LifecycleStage)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            >
              <option value="New">New</option>
              <option value="Repeat">Repeat</option>
              <option value="VIP">VIP</option>
              <option value="At Risk">At Risk</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">LTV ($)</label>
            <input
              type="number"
              min={0}
              value={ltv}
              onChange={(e) => setLtv(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 bg-[#171717] hover:bg-[#315BDB] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Save Contact
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* CRM Customer Directory */}
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F4]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#A7A29A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, email, or segment..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EAE5DA]/75 rounded-lg">
              {(['All', 'VIP', 'Repeat', 'New', 'At Risk'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setLifecycleFilter(stage)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lifecycleFilter === stage
                      ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                      : 'text-[#66625B] hover:text-[#171717]'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66625B]">
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-4">Segment</th>
                  <th className="py-3 px-4">Lifecycle</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">LTV</th>
                  <th className="py-3 px-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8] text-sm">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-[#66625B]">
                      No customers match this filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cust) => (
                    <tr key={cust.id} className="hover:bg-[#FAF8F4]/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#171717]">{cust.name}</p>
                        <p className="text-xs text-[#66625B]">
                          {cust.email} · {cust.city}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#292929]">{cust.segment}</td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#315BDB]">
                        {cust.lifecycle}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        {cust.ordersCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        ${cust.lifetimeValue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(cust.id)}
                          aria-label={`Remove ${cust.name}`}
                          className="p-1.5 text-[#A7A29A] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Segment Intelligence Panel */}
        <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-4">
          <div className="pb-3 border-b border-[#E5E0D8]">
            <h2 className="font-display text-lg font-semibold text-[#171717]">
              Active Segments
            </h2>
            <p className="text-xs text-[#66625B] mt-0.5">
              Click “Run AI Segmentation” to recompute cohorts from current contacts.
            </p>
          </div>

          <div className="divide-y divide-[#E5E0D8]">
            {workspace.segments.map((seg) => (
              <div key={seg.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#171717]">{seg.name}</p>
                  <span className="font-mono text-xs text-[#315BDB] font-semibold tabular-nums">
                    ${seg.avgLtv} LTV
                  </span>
                </div>
                <p className="text-xs text-[#66625B]">{seg.criteria}</p>
                <p className="text-xs text-[#292929] bg-[#FAF8F4] px-3 py-2 rounded-lg border border-[#E5E0D8] mt-1">
                  Hook: {seg.messagingHook}
                </p>
                <p className="text-[11px] font-mono text-[#66625B] pt-1">
                  {seg.customerCount} buyers · Best channel: {seg.recommendedChannel}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
