import type {
  AIInsight,
  AnalyticsPayload,
  BusinessProfile,
  Campaign,
  CampaignMetric,
  ContentAsset,
  ContentChannel,
  Customer,
  CustomerSegment,
  Offer,
  OfferType,
  Product,
  WorkspaceSnapshot,
} from '../types.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const target = `${API_BASE}${url}`;
  const res = await fetch(target, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiRequestError(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`,
      res.status,
    );
  }
  return data as T;
}

export const api = {
  submitLead: (email: string, businessName: string) =>
    request<{ ok: boolean; id: string }>('/api/leads', {
      method: 'POST',
      body: JSON.stringify({ email, businessName }),
    }),

  loginDemo: () =>
    request<{ token: string; workspace: WorkspaceSnapshot }>('/api/auth/demo', {
      method: 'POST',
    }),

  login: (email: string, password: string) =>
    request<{ token: string; workspace: WorkspaceSnapshot }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    businessName?: string;
    industry?: string;
  }) =>
    request<{ token: string; workspace: WorkspaceSnapshot }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getWorkspace: (token: string) => request<WorkspaceSnapshot>('/api/workspace', {}, token),

  updateBusiness: (token: string, patch: Partial<BusinessProfile>) =>
    request<BusinessProfile>(
      '/api/business',
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),

  createProduct: (token: string, payload: Omit<Product, 'id' | 'userId' | 'createdAt'>) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(payload) }, token),

  updateProduct: (token: string, id: string, patch: Partial<Product>) =>
    request<Product>(
      `/api/products/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),

  deleteProduct: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  generateContent: (
    token: string,
    payload: {
      productId: string;
      channel: ContentChannel;
      goal: string;
      tone: string;
      angle?: string;
    },
  ) =>
    request<ContentAsset>(
      '/api/ai/content',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  updateContent: (token: string, id: string, patch: Partial<ContentAsset>) =>
    request<ContentAsset>(
      `/api/content/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),

  deleteContent: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/content/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  createCampaign: (token: string, payload: Partial<Campaign>) =>
    request<Campaign>('/api/campaigns', { method: 'POST', body: JSON.stringify(payload) }, token),

  generateCampaignPlan: (
    token: string,
    payload: {
      productId: string;
      objective: string;
      budget: number;
      targetSegment: string;
      durationWeeks: number;
    },
  ) =>
    request<Campaign>(
      '/api/ai/campaign-plan',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  updateCampaign: (token: string, id: string, patch: Partial<Campaign>) =>
    request<Campaign>(
      `/api/campaigns/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),

  deleteCampaign: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/campaigns/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  recordCampaignMetric: (
    token: string,
    id: string,
    payload: Omit<CampaignMetric, 'id' | 'userId' | 'campaignId' | 'recordedAt'>,
  ) =>
    request<CampaignMetric>(
      `/api/campaigns/${encodeURIComponent(id)}/metrics`,
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  createCustomer: (token: string, payload: Omit<Customer, 'id' | 'userId'>) =>
    request<Customer>('/api/customers', { method: 'POST', body: JSON.stringify(payload) }, token),

  deleteCustomer: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/customers/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  generateSegments: (token: string) =>
    request<CustomerSegment[]>('/api/ai/segment', { method: 'POST' }, token),

  createOffer: (token: string, payload: Partial<Offer>) =>
    request<Offer>('/api/offers', { method: 'POST', body: JSON.stringify(payload) }, token),

  generateOffer: (
    token: string,
    payload: { productId: string; targetSegment: string; type: OfferType },
  ) =>
    request<Offer>('/api/ai/offers', { method: 'POST', body: JSON.stringify(payload) }, token),

  updateOffer: (token: string, id: string, patch: Partial<Offer>) =>
    request<Offer>(
      `/api/offers/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),

  deleteOffer: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/offers/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  getAnalytics: (token: string, timeframe: '7D' | '30D' | '90D') =>
    request<AnalyticsPayload>(`/api/analytics?timeframe=${timeframe}`, {}, token),

  generateInsights: (token: string) =>
    request<AIInsight[]>('/api/ai/insights', { method: 'POST' }, token),

  updateInsight: (token: string, id: string, patch: Partial<AIInsight>) =>
    request<AIInsight>(
      `/api/insights/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token,
    ),
};
