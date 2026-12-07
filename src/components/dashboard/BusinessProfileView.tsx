import { Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../lib/api.ts';
import type { WorkspaceSnapshot } from '../../types.ts';

interface BusinessProfileViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
}

export function BusinessProfileView({
  token,
  workspace,
  onWorkspaceUpdate,
}: BusinessProfileViewProps) {
  const [name, setName] = useState(workspace.business.name);
  const [industry, setIndustry] = useState(workspace.business.industry);
  const [tagline, setTagline] = useState(workspace.business.tagline);
  const [targetAudience, setTargetAudience] = useState(workspace.business.targetAudience);
  const [brandVoice, setBrandVoice] = useState(workspace.business.brandVoice);
  const [monthlyGoal, setMonthlyGoal] = useState(workspace.business.monthlyRevenueGoal);
  const [savingBiz, setSavingBiz] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodPrice, setProdPrice] = useState(65);
  const [prodMargin, setProdMargin] = useState(68);
  const [prodDesc, setProdDesc] = useState('');
  const [prodBenefits, setProdBenefits] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBiz(true);
    setSavedNotice(false);
    setError(null);
    try {
      const updated = await api.updateBusiness(token, {
        name,
        industry,
        tagline,
        targetAudience,
        brandVoice,
        monthlyRevenueGoal: monthlyGoal,
      });
      onWorkspaceUpdate((prev) => ({ ...prev, business: updated }));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    } finally {
      setSavingBiz(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createProduct(token, {
        name: prodName,
        sku: `SKU-${Math.floor(100 + Math.random() * 899)}`,
        category: prodCategory || 'Core Line',
        price: prodPrice,
        marginPercent: prodMargin,
        description: prodDesc,
        keyBenefits: prodBenefits
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean),
        status: 'Active',
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        products: [created, ...prev.products],
      }));
      setProdName('');
      setProdCategory('');
      setProdDesc('');
      setProdBenefits('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await api.deleteProduct(token, id);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E5E0D8]">
        <p className="text-xs font-medium text-[#66625B] mb-1">
          Shared Context for Content Studio, Campaigns &amp; Offers
        </p>
        <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
          Business Profile &amp; Products
        </h1>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Business Profile Form */}
        <form
          onSubmit={handleSaveBusiness}
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D8]">
            <h2 className="font-display text-lg font-semibold">Brand Identity</h2>
            {savedNotice && <span className="text-xs font-semibold text-[#315BDB]">Saved</span>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Business Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Industry</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Monthly Revenue Goal $</label>
              <input
                type="number"
                min={500}
                value={monthlyGoal}
                onChange={(e) => setMonthlyGoal(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Target Audience</label>
            <textarea
              rows={3}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Brand Voice Rules</label>
            <textarea
              rows={2}
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={savingBiz}
            className="w-full py-2.5 px-4 bg-[#171717] hover:bg-[#315BDB] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {savingBiz ? 'Saving Profile...' : 'Save Business Profile'}
          </button>
        </form>

        {/* Products Catalog */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleAddProduct}
            className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold pb-3 border-b border-[#E5E0D8]">
              Add Product to Catalog
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="block text-xs font-medium mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Bergamot Linen Spray"
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium mb-1">Category</label>
                <input
                  type="text"
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  placeholder="Home Care"
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Price $</label>
                <input
                  type="number"
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Margin %</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={prodMargin}
                  onChange={(e) => setProdMargin(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Small-batch botanical mist in amber glass"
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Key Benefits (comma separated)
                </label>
                <input
                  type="text"
                  value={prodBenefits}
                  onChange={(e) => setProdBenefits(e.target.value)}
                  placeholder="Zero synthetic scent, Refillable bottle"
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-[#315BDB] hover:bg-[#2549B8] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </form>

          <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
            <div className="px-6 py-3.5 border-b border-[#E5E0D8] bg-[#FAF8F4]">
              <h3 className="text-xs font-semibold text-[#292929]">
                Active Catalog ({workspace.products.length})
              </h3>
            </div>
            <div className="divide-y divide-[#E5E0D8]">
              {workspace.products.map((p) => (
                <div key={p.id} className="px-6 py-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#171717]">
                      {p.name}{' '}
                      <span className="font-mono text-xs text-[#66625B] font-normal">
                        · {p.sku} · {p.category}
                      </span>
                    </p>
                    <p className="text-xs text-[#66625B] mt-1">{p.description}</p>
                    {p.keyBenefits.length > 0 && (
                      <p className="text-xs text-[#292929] mt-1.5">
                        {p.keyBenefits.join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right font-mono text-xs tabular-nums">
                      <p className="font-semibold text-[#171717]">${p.price}</p>
                      <p className="text-[#315BDB]">{p.marginPercent}% margin</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 text-[#A7A29A] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
