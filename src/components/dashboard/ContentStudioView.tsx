import { Check, Copy, Sparkles, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import type { ContentAsset, ContentChannel, ContentStatus, WorkspaceSnapshot } from '../../types.ts';

interface ContentStudioViewProps {
  token: string;
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void;
}

const CHANNELS: ContentChannel[] = [
  'Instagram',
  'Email Newsletter',
  'LinkedIn',
  'Paid Search Ad',
  'Landing Page Hero',
];

const TONES = ['Editorial', 'Direct', 'Conversational', 'Executive'];

export function ContentStudioView({
  token,
  workspace,
  onWorkspaceUpdate,
}: ContentStudioViewProps) {
  const [selectedProductId, setSelectedProductId] = useState(workspace.products[0]?.id ?? '');
  const [channel, setChannel] = useState<ContentChannel>('Instagram');
  const [goal, setGoal] = useState('Product Launch');
  const [tone, setTone] = useState('Editorial');
  const [angle, setAngle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string>(workspace.content[0]?.id ?? '');
  const activeAsset = workspace.content.find((c) => c.id === activeId) ?? workspace.content[0] ?? null;

  const [editHeadline, setEditHeadline] = useState('');
  const [editHook, setEditHook] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCta, setEditCta] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeAsset) {
      setEditHeadline(activeAsset.headline);
      setEditHook(activeAsset.hook);
      setEditBody(activeAsset.body);
      setEditCta(activeAsset.cta);
    }
  }, [activeAsset?.id]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const created = await api.generateContent(token, {
        productId: selectedProductId,
        channel,
        goal,
        tone,
        angle,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        content: [created, ...prev.content],
      }));
      setActiveId(created.id);
      setAngle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!activeAsset) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateContent(token, activeAsset.id, {
        headline: editHeadline,
        hook: editHook,
        body: editBody,
        cta: editCta,
      });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        content: prev.content.map((c) => (c.id === updated.id ? updated : c)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (asset: ContentAsset, status: ContentStatus) => {
    try {
      const updated = await api.updateContent(token, asset.id, { status });
      onWorkspaceUpdate((prev) => ({
        ...prev,
        content: prev.content.map((c) => (c.id === updated.id ? updated : c)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteContent(token, id);
      onWorkspaceUpdate((prev) => ({
        ...prev,
        content: prev.content.filter((c) => c.id !== id),
      }));
      if (activeId === id) {
        setActiveId('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleCopy = () => {
    if (!activeAsset) return;
    const text = `${editHeadline}\n\n${editHook}\n\n${editBody}\n\n${editCta}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#66625B] mb-1">
            Brand Voice · {workspace.business.brandVoice}
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#171717]">
            AI Content Studio
          </h1>
        </div>
        <span className="font-mono text-xs text-[#66625B] tabular-nums">
          {workspace.content.length} saved drafts
        </span>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Brief Generator Rail */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#171717]">New Content Brief</h2>

          <div>
            <label className="block text-xs font-medium text-[#292929] mb-1.5">Product</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
            >
              {workspace.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#292929] mb-1.5">Channel</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ContentChannel)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1.5">Goal</label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1.5">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#292929] mb-1.5">
              Creative angle (optional)
            </label>
            <textarea
              rows={3}
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
              placeholder="Focus on refillable stoneware vessel and winter routine..."
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
            />
          </div>

          <button
            type="submit"
            disabled={generating || workspace.products.length === 0}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2549B8] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Drafting with Gemini...' : 'Generate Copy'}</span>
          </button>
        </form>

        {/* Right Editorial Workspace */}
        <div className="lg:col-span-8 space-y-6">
          {activeAsset ? (
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-6 lg:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8]">
                <div>
                  <p className="text-xs text-[#66625B]">
                    {activeAsset.channel} · {activeAsset.productName} · {activeAsset.tone}
                  </p>
                  <p className="text-xs text-[#315BDB] mt-0.5">{activeAsset.reasoning}</p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg">
                  {(['Draft', 'Approved', 'Scheduled'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleStatusChange(activeAsset, status)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        activeAsset.status === status
                          ? 'bg-[#171717] text-white'
                          : 'text-[#66625B] hover:text-[#171717]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {activeAsset.subjectLine && (
                <div>
                  <label className="block text-xs font-medium text-[#66625B] mb-1">
                    Subject / Teaser
                  </label>
                  <p className="text-sm font-medium text-[#171717] bg-[#FAF8F4] px-3.5 py-2 rounded-lg border border-[#E5E0D8]">
                    {activeAsset.subjectLine}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#66625B] mb-1">Headline</label>
                <input
                  type="text"
                  value={editHeadline}
                  onChange={(e) => setEditHeadline(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-display text-lg font-semibold bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66625B] mb-1">Opening Hook</label>
                <input
                  type="text"
                  value={editHook}
                  onChange={(e) => setEditHook(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-medium bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-medium text-[#66625B]">Body Copy</label>
                  <span className="font-mono text-[11px] text-[#A7A29A] tabular-nums">
                    {editBody.length} chars
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66625B] mb-1">Call to Action</label>
                <input
                  type="text"
                  value={editCta}
                  onChange={(e) => setEditCta(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-semibold text-[#315BDB] bg-[#FAF8F4] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#315BDB]"
                />
              </div>

              <div className="pt-4 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleDelete(activeAsset.id)}
                  className="px-3 py-2 text-xs font-medium text-[#66625B] hover:text-[#B91C1C] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Draft</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3.5 py-2 text-xs font-semibold border border-[#E5E0D8] hover:border-[#171717] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#315BDB]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Text'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold bg-[#171717] hover:bg-[#315BDB] text-white rounded-lg transition-colors cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl p-10 text-center text-sm text-[#66625B]">
              Select or generate a content draft from the left panel to edit it here.
            </div>
          )}

          {/* Saved Drafts Index */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E0D8] bg-[#FAF8F4]">
              <h3 className="text-xs font-semibold text-[#292929]">Saved Studio Library</h3>
            </div>
            <div className="divide-y divide-[#E5E0D8]">
              {workspace.content.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    activeAsset?.id === item.id ? 'bg-[#FAF8F4]' : 'hover:bg-[#FAF8F4]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#171717] truncate">{item.headline}</p>
                    <p className="text-xs text-[#66625B] mt-0.5">
                      {item.channel} · {item.productName}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#315BDB] shrink-0">{item.status}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
