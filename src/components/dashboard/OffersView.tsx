import { Plus, Sparkles, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api.ts';
import type { Offer, OfferType, WorkspaceSnapshot } from '../../types.ts';

interface OffersViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
}

const OFFER_TYPES: OfferType[] = [
  'Bundle',
  'Percentage Off',
  'VIP Early Access',
  'Free Shipping Threshold',
];

export function OffersView({ token, workspace, onWorkspaceUpdate }: OffersViewProps) {
  const [productId, setProductId] = useState(workspace.products[0]?.id ?? '');
  const [targetSegment, setTargetSegment] = useState(
    workspace.segments[0]?.name ?? 'High-Intent Repeat Buyers',
  );
  const [offerType, setOfferType] = useState<OfferType>('Bundle');
  const [generating, setGenerating] = useState(false);

  const [showManual, setShowManual] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState('15% Off');
  const [error, setError] = useState<string | null>(null);

  const handleGenerateOffer = async () => {
    setGenerating(true);
    setError(null);
    try {
      const created = await api.generateOffer(token, {
        productId,
        targetSegment,
        type: offerType,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        offers: [created, ...prev.offers],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate offer.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const product = workspace.products.find((p) => p.id === productId);
      const created = await api.createOffer(token, {
        title: manualTitle,
        code: manualCode || 'STUDIO15',
        discountValue: manualDiscount,
        type: offerType,
        targetSegment,
        productName: product?.name ?? 'Catalog',
        status: 'Draft',
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        offers: [created, ...prev.offers],
      }));
      setManualTitle('');
      setManualCode('');
      setShowManual(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save offer.');
    }
  };

  const handleToggleStatus = async (offer: Offer) => {
    const nextStatus = offer.status === 'Active' ? 'Paused' : 'Active';
    try {
      const updated = await api.updateOffer(token, offer.id, { status: nextStatus });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        offers: prev.offers.map((o) => (o.id === updated.id ? updated : o)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteOffer(token, id);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        offers: prev.offers.filter((o) => o.id !== id),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            Unit-Economics Safe Promotions · {workspace.offers.length} Offers
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            Offers &amp; Merchandising
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="px-3.5 py-2 text-xs font-semibold border border-[#E5E0D8] hover:border-[#171717] bg-[#FFFFFF] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Manual Offer</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      {/* AI Offer Strategist Bar */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#292929] mb-1">Product</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
          >
            {workspace.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.marginPercent}% margin)
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#292929] mb-1">Target Segment</label>
          <input
            type="text"
            value={targetSegment}
            onChange={(e) => setTargetSegment(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#292929] mb-1">Offer Structure</label>
          <select
            value={offerType}
            onChange={(e) => setOfferType(e.target.value as OfferType)}
            className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
          >
            {OFFER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <button
            type="button"
            disabled={generating || workspace.products.length === 0}
            onClick={handleGenerateOffer}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2549B8] disabled:opacity-50 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{generating ? 'Modeling Margin...' : 'Recommend AI Offer'}</span>
          </button>
        </div>
      </div>

      {showManual && (
        <form
          onSubmit={handleCreateManual}
          className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Offer Title</label>
            <input
              type="text"
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Winter Refill Bundle"
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Promo Code</label>
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="REFILL15"
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Discount / Value</label>
            <input
              type="text"
              value={manualDiscount}
              onChange={(e) => setManualDiscount(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 bg-[#171717] hover:bg-[#315BDB] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Save Offer
          </button>
        </form>
      )}

      {/* Structured Offer Recommendation Ledger */}
      <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66625B] bg-[#FAF8F4]">
                <th className="py-3 px-6">Offer &amp; Rationale</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Target Segment</th>
                <th className="py-3 px-4">Margin Impact</th>
                <th className="py-3 px-4 text-right">Redemptions</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] text-sm">
              {workspace.offers.map((offer) => (
                <tr key={offer.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="py-4 px-6 max-w-md">
                    <p className="font-semibold text-[#171717]">
                      {offer.title} · <span className="text-[#315BDB]">{offer.discountValue}</span>
                    </p>
                    <p className="text-xs text-[#66625B] mt-1 leading-relaxed">{offer.rationale}</p>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs font-semibold text-[#171717]">
                    {offer.code}
                  </td>
                  <td className="py-4 px-4 text-xs text-[#292929]">
                    {offer.targetSegment}
                    <span className="block text-[#66625B] mt-0.5">{offer.productName}</span>
                  </td>
                  <td className="py-4 px-4 text-xs font-medium text-[#171717]">
                    {offer.projectedMarginImpact}
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-xs tabular-nums">
                    {offer.redemptions}
                  </td>
                  <td className="py-4 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(offer)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                        offer.status === 'Active'
                          ? 'bg-[#315BDB] text-white border-[#315BDB]'
                          : 'bg-[#FAF8F4] text-[#292929] border-[#E5E0D8]'
                      }`}
                    >
                      {offer.status}
                    </button>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(offer.id)}
                      aria-label={`Delete ${offer.title}`}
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
    </div>
  );
}
