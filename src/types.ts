export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  name: string;
  industry: string;
  tagline: string;
  targetAudience: string;
  brandVoice: string;
  website: string;
  monthlyRevenueGoal: number;
  updatedAt: string;
}

export interface Product {
  id: string;
  userId: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  marginPercent: number;
  description: string;
  keyBenefits: string[];
  status: 'Active' | 'Draft' | 'Archived';
  createdAt: string;
}

export type ContentChannel =
  | 'Instagram'
  | 'LinkedIn'
  | 'Email Newsletter'
  | 'Paid Search Ad'
  | 'Landing Page Hero';

export type ContentStatus = 'Draft' | 'Approved' | 'Scheduled';

export interface ContentAsset {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  channel: ContentChannel;
  goal: string;
  tone: string;
  headline: string;
  hook: string;
  body: string;
  cta: string;
  subjectLine?: string;
  hashtags: string[];
  reasoning: string;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignDeliverable {
  id: string;
  title: string;
  channel: string;
  dueDate: string;
  done: boolean;
}

export type CampaignStatus = 'Planned' | 'Active' | 'Paused' | 'Completed';

export interface Campaign {
  id: string;
  userId: string;
  name: string;
  objective: string;
  productName: string;
  targetSegment: string;
  channels: string[];
  budget: number;
  spent: number;
  attributedRevenue: number;
  conversions: number;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  deliverables: CampaignDeliverable[];
  createdAt: string;
}

export interface CampaignMetric {
  id: string;
  userId: string;
  campaignId: string;
  channel: string;
  source: 'manual' | 'imported' | 'sample';
  recordedAt: string;
  impressions: number;
  clicks: number;
  sessions: number;
  conversions: number;
  spend: number;
  revenue: number;
}

export type LifecycleStage = 'VIP' | 'Repeat' | 'New' | 'At Risk';

export interface Customer {
  id: string;
  userId: string;
  name: string;
  email: string;
  city: string;
  segment: string;
  lifecycle: LifecycleStage;
  lifetimeValue: number;
  ordersCount: number;
  lastPurchaseDate: string;
  engagementScore: number;
}

export interface CustomerSegment {
  id: string;
  userId: string;
  name: string;
  criteria: string;
  customerCount: number;
  avgLtv: number;
  recommendedChannel: string;
  messagingHook: string;
  priority: 'High' | 'Medium' | 'Monitor';
  updatedAt: string;
}

export type OfferType = 'Bundle' | 'Percentage Off' | 'VIP Early Access' | 'Free Shipping Threshold';

export interface Offer {
  id: string;
  userId: string;
  title: string;
  type: OfferType;
  code: string;
  discountValue: string;
  targetSegment: string;
  productName: string;
  projectedMarginImpact: string;
  validUntil: string;
  redemptions: number;
  status: 'Active' | 'Draft' | 'Paused';
  rationale: string;
  createdAt: string;
}

export type InsightCategory = 'Opportunity' | 'Retention' | 'Channel Shift' | 'Pricing';

export interface AIInsight {
  id: string;
  userId: string;
  category: InsightCategory;
  title: string;
  summary: string;
  evidence: string;
  recommendedAction: string;
  impactEstimate: string;
  status: 'Unread' | 'Actioned' | 'Dismissed';
  createdAt: string;
}

export interface AnalyticsPoint {
  label: string;
  revenue: number;
  spend: number;
  leads: number;
  conversions: number;
}

export interface ChannelMetric {
  channel: string;
  sessions: number;
  conversions: number;
  spend: number;
  revenue: number;
  roas: number;
}

export interface AnalyticsPayload {
  timeframe: '7D' | '30D' | '90D';
  dataSource: 'none' | 'sample' | 'recorded' | 'mixed';
  hasPerformanceData: boolean;
  totals: {
    revenue: number;
    spend: number;
    roas: number;
    conversionRate: number;
    avgOrderValue: number;
    activeCustomers: number;
    impressions: number;
    clicks: number;
    conversions: number;
  };
  series: AnalyticsPoint[];
  channels: ChannelMetric[];
  funnel: Array<{ stage: string; count: number; rate: number }>;
}

export interface WorkspaceSnapshot {
  user: UserAccount;
  business: BusinessProfile;
  products: Product[];
  content: ContentAsset[];
  campaigns: Campaign[];
  customers: Customer[];
  segments: CustomerSegment[];
  offers: Offer[];
  insights: AIInsight[];
}
