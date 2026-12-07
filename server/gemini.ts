import { ApiError, GoogleGenAI, Type } from '@google/genai';
import type {
  BusinessProfile,
  Campaign,
  ContentChannel,
  Customer,
  OfferType,
  Product,
} from '../src/types.ts';
import type { CampaignPerformanceSummary } from './store.ts';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;
const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
        timeout: 45_000,
        retryOptions: {
          attempts: 5,
          initialDelay: 1,
          maxDelay: 12,
          expBase: 2,
          jitter: 0.5,
          httpStatusCodes: [408, 429, 500, 502, 503, 504],
        },
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function getModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export function describeGeminiError(error: unknown): { status: number; message: string } {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return { status: 429, message: 'Gemini is rate-limiting requests. Please try again shortly.' };
    }
    if (error.status === 503 || error.status === 504) {
      return { status: 503, message: 'Gemini is temporarily busy. Please try again shortly.' };
    }
  }
  if (error instanceof Error && error.message.includes('GEMINI_API_KEY')) {
    return { status: 503, message: error.message };
  }
  return { status: 502, message: 'AI generation failed. Please try again.' };
}

export async function generateMarketingContent(params: {
  business: BusinessProfile;
  product: Product;
  channel: ContentChannel;
  goal: string;
  tone: string;
  angle?: string;
}) {
  const ai = getAiClient();

  const prompt = `Create high-converting, distinctive marketing copy for ${params.business.name} (${params.business.industry}).
Brand tagline: ${params.business.tagline}
Target audience: ${params.business.targetAudience}
Brand voice: ${params.business.brandVoice}

Product: ${params.product.name} ($${params.product.price}, category: ${params.product.category})
Description: ${params.product.description}
Key benefits: ${params.product.keyBenefits.join('; ')}

Channel: ${params.channel}
Goal: ${params.goal}
Tone: ${params.tone}
${params.angle ? `Specific creative angle: ${params.angle}` : ''}

Avoid generic AI clichés ("elevate", "supercharge", "unlock", "game-changer"). Write grounded, commercial-grade copy tailored to ${params.channel}.`;

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      systemInstruction:
        'You are a senior brand copywriter and creative director. Produce crisp, authentic commercial marketing copy in valid JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING, description: 'Primary headline or post title.' },
          subjectLine: { type: Type.STRING, description: 'Email subject line if applicable, otherwise short teaser.' },
          hook: { type: Type.STRING, description: 'Opening attention hook (1 sentence).' },
          body: { type: Type.STRING, description: 'Main body copy ready to publish.' },
          cta: { type: Type.STRING, description: 'Concrete call-to-action button or link text.' },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 relevant tags without spam.',
          },
          reasoning: { type: Type.STRING, description: 'One-sentence rationale explaining the creative angle.' },
        },
        required: ['headline', 'subjectLine', 'hook', 'body', 'cta', 'hashtags', 'reasoning'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    headline: string;
    subjectLine: string;
    hook: string;
    body: string;
    cta: string;
    hashtags: string[];
    reasoning: string;
  };
}

export async function generateCampaignPlan(params: {
  business: BusinessProfile;
  product: Product;
  objective: string;
  budget: number;
  targetSegment: string;
  durationWeeks: number;
}) {
  const ai = getAiClient();

  const prompt = `Design a structured ${params.durationWeeks}-week marketing campaign plan for ${params.business.name}.
Product focus: ${params.product.name} ($${params.product.price}, ${params.product.marginPercent}% margin)
Objective: ${params.objective}
Target segment: ${params.targetSegment}
Total budget: $${params.budget}
Audience: ${params.business.targetAudience}

Provide a clear campaign title, 2-3 prioritized channels, and 4 concrete deliverables with channel assignments and relative day offsets.`;

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      systemInstruction:
        'You are a pragmatic growth marketing director for independent consumer brands. Return concise structured campaign JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: 'Concise campaign name.' },
          channels: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 3 marketing channels.',
          },
          deliverables: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                channel: { type: Type.STRING },
                dayOffset: { type: Type.INTEGER },
              },
              required: ['title', 'channel', 'dayOffset'],
            },
          },
        },
        required: ['name', 'channels', 'deliverables'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    name: string;
    channels: string[];
    deliverables: Array<{ title: string; channel: string; dayOffset: number }>;
  };
}

export async function generateCustomerSegments(params: {
  business: BusinessProfile;
  customers: Customer[];
}) {
  const ai = getAiClient();

  const summaryRows = params.customers.map((c) => ({
    lifecycle: c.lifecycle,
    ltv: c.lifetimeValue,
    orders: c.ordersCount,
    lastPurchaseDate: c.lastPurchaseDate,
    engagement: c.engagementScore,
    city: c.city,
  }));

  const prompt = `Analyze this customer ledger for ${params.business.name} (${params.business.industry}) and group customers into 3 actionable marketing segments.
Customer records summary: ${JSON.stringify(summaryRows)}
Brand voice: ${params.business.brandVoice}`;

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      systemInstruction:
        'You are a CRM strategist. Return 3 distinct, non-overlapping customer segments with realistic counts and concrete messaging hooks.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            criteria: { type: Type.STRING },
            customerCount: { type: Type.INTEGER },
            avgLtv: { type: Type.INTEGER },
            recommendedChannel: { type: Type.STRING },
            messagingHook: { type: Type.STRING },
            priority: { type: Type.STRING, description: 'One of: High, Medium, Monitor' },
          },
          required: ['name', 'criteria', 'customerCount', 'avgLtv', 'recommendedChannel', 'messagingHook', 'priority'],
        },
      },
    },
  });

  const text = (response.text ?? '[]').trim();
  return JSON.parse(text) as Array<{
    name: string;
    criteria: string;
    customerCount: number;
    avgLtv: number;
    recommendedChannel: string;
    messagingHook: string;
    priority: 'High' | 'Medium' | 'Monitor';
  }>;
}

export async function generateOfferRecommendation(params: {
  business: BusinessProfile;
  product: Product;
  targetSegment: string;
  offerType: OfferType;
}) {
  const ai = getAiClient();

  const prompt = `Design a margin-conscious promotional offer for ${params.business.name}.
Product: ${params.product.name} (Price: $${params.product.price}, Gross Margin: ${params.product.marginPercent}%)
Target segment: ${params.targetSegment}
Offer structure: ${params.offerType}
Brand voice: ${params.business.brandVoice}`;

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      systemInstruction:
        'You are a retail merchandising and pricing strategist. Recommend an offer that protects unit economics.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          code: { type: Type.STRING },
          discountValue: { type: Type.STRING },
          projectedMarginImpact: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['title', 'code', 'discountValue', 'projectedMarginImpact', 'rationale'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    title: string;
    code: string;
    discountValue: string;
    projectedMarginImpact: string;
    rationale: string;
  };
}

export async function generateStrategicInsights(params: {
  business: BusinessProfile;
  products: Product[];
  campaigns: Campaign[];
  customers: Customer[];
  campaignPerformance: CampaignPerformanceSummary[];
}) {
  const ai = getAiClient();

  const prompt = `Review the current marketing state for ${params.business.name} (monthly goal: $${params.business.monthlyRevenueGoal}) and write 3 sharp editorial recommendations.
Products: ${JSON.stringify(params.products.map((p) => ({ name: p.name, price: p.price, margin: p.marginPercent })))}
Campaigns: ${JSON.stringify(params.campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    objective: c.objective,
    productName: c.productName,
    targetSegment: c.targetSegment,
    channels: c.channels,
    budget: c.budget,
    status: c.status,
  })))}
Campaign performance for the last 90 days, grouped by campaign and channel: ${JSON.stringify(
    params.campaignPerformance.map((result) => ({
      ...result,
      campaignName: params.campaigns.find((campaign) => campaign.id === result.campaignId)?.name
        ?? result.campaignId,
    })),
  )}
Customer count in sample: ${params.customers.length}, average LTV: $${Math.round(params.customers.reduce((s, c) => s + c.lifetimeValue, 0) / Math.max(params.customers.length, 1))}

Base performance claims only on the campaign performance data above. Identify sample metrics as illustrative, and do not present them as live results. If there are no recorded or imported results, do not invent conversion, revenue, ROAS, or impact figures; recommend what to measure next instead.`;

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      systemInstruction:
        'You are a fractional CMO advising an independent small-business founder. Provide 3 specific recommendations grounded only in supplied workspace evidence. Clearly distinguish sample data from recorded/imported performance. Avoid unsupported numeric impact estimates.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING, description: 'One of: Opportunity, Retention, Channel Shift, Pricing' },
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            evidence: { type: Type.STRING },
            recommendedAction: { type: Type.STRING },
            impactEstimate: { type: Type.STRING },
          },
          required: ['category', 'title', 'summary', 'evidence', 'recommendedAction', 'impactEstimate'],
        },
      },
    },
  });

  const text = (response.text ?? '[]').trim();
  return JSON.parse(text) as Array<{
    category: 'Opportunity' | 'Retention' | 'Channel Shift' | 'Pricing';
    title: string;
    summary: string;
    evidence: string;
    recommendedAction: string;
    impactEstimate: string;
  }>;
}
