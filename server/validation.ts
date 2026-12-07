import type { NextFunction, Request, Response } from 'express';
import type {
  AIInsight,
  Campaign,
  CampaignDeliverable,
  CampaignStatus,
  ContentAsset,
  ContentChannel,
  ContentStatus,
  Offer,
  OfferType,
  Product,
} from '../src/types.ts';

export function cleanString(value: unknown, maxLen = 400): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.trim().slice(0, maxLen);
}

export function cleanPositiveNumber(
  value: unknown,
  min = 0,
  max = 10_000_000,
): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num)) return undefined;
  return Math.min(max, Math.max(min, num));
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function cleanSafeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    return parsed.toString().slice(0, 300);
  } catch {
    return undefined;
  }
}

export function pickProductPatch(body: Record<string, unknown>): Partial<Product> {
  const patch: Partial<Product> = {};
  const name = cleanString(body.name, 140);
  if (name) patch.name = name;
  const sku = cleanString(body.sku, 40);
  if (sku !== undefined) patch.sku = sku;
  const category = cleanString(body.category, 80);
  if (category !== undefined) patch.category = category;
  const price = cleanPositiveNumber(body.price, 0, 1_000_000);
  if (price !== undefined) patch.price = price;
  const margin = cleanPositiveNumber(body.marginPercent, 1, 99);
  if (margin !== undefined) patch.marginPercent = margin;
  const description = cleanString(body.description, 600);
  if (description !== undefined) patch.description = description;
  if (Array.isArray(body.keyBenefits)) {
    patch.keyBenefits = body.keyBenefits
      .map((item) => cleanString(item, 180))
      .filter((item): item is string => Boolean(item))
      .slice(0, 10);
  }
  if (body.status === 'Active' || body.status === 'Draft' || body.status === 'Archived') {
    patch.status = body.status;
  }
  return patch;
}

const VALID_CONTENT_STATUSES: ContentStatus[] = ['Draft', 'Approved', 'Scheduled'];
const VALID_CHANNELS: ContentChannel[] = [
  'Instagram',
  'LinkedIn',
  'Email Newsletter',
  'Paid Search Ad',
  'Landing Page Hero',
];

export function normalizeChannel(value: unknown): ContentChannel {
  return VALID_CHANNELS.includes(value as ContentChannel)
    ? (value as ContentChannel)
    : 'Instagram';
}

export function pickContentPatch(body: Record<string, unknown>): Partial<ContentAsset> {
  const patch: Partial<ContentAsset> = {};
  const headline = cleanString(body.headline, 240);
  if (headline !== undefined) patch.headline = headline;
  const subjectLine = cleanString(body.subjectLine, 240);
  if (subjectLine !== undefined) patch.subjectLine = subjectLine;
  const hook = cleanString(body.hook, 320);
  if (hook !== undefined) patch.hook = hook;
  const bodyText = cleanString(body.body, 4000);
  if (bodyText !== undefined) patch.body = bodyText;
  const cta = cleanString(body.cta, 160);
  if (cta !== undefined) patch.cta = cta;
  if (VALID_CONTENT_STATUSES.includes(body.status as ContentStatus)) {
    patch.status = body.status as ContentStatus;
  }
  return patch;
}

const VALID_CAMPAIGN_STATUSES: CampaignStatus[] = ['Planned', 'Active', 'Paused', 'Completed'];

export function pickCampaignPatch(body: Record<string, unknown>): Partial<Campaign> {
  const patch: Partial<Campaign> = {};
  const name = cleanString(body.name, 160);
  if (name) patch.name = name;
  const objective = cleanString(body.objective, 400);
  if (objective !== undefined) patch.objective = objective;
  if (VALID_CAMPAIGN_STATUSES.includes(body.status as CampaignStatus)) {
    patch.status = body.status as CampaignStatus;
  }
  const budget = cleanPositiveNumber(body.budget, 0, 10_000_000);
  if (budget !== undefined) patch.budget = budget;
  const spent = cleanPositiveNumber(body.spent, 0, 10_000_000);
  if (spent !== undefined) patch.spent = spent;
  const revenue = cleanPositiveNumber(body.attributedRevenue, 0, 50_000_000);
  if (revenue !== undefined) patch.attributedRevenue = revenue;
  if (Array.isArray(body.deliverables)) {
    patch.deliverables = body.deliverables
      .slice(0, 25)
      .map((item): CampaignDeliverable | null => {
        if (!item || typeof item !== 'object') return null;
        const rec = item as Record<string, unknown>;
        const id = cleanString(rec.id, 64);
        const title = cleanString(rec.title, 200);
        const channel = cleanString(rec.channel, 64) ?? 'General';
        const dueDate = cleanString(rec.dueDate, 32) ?? '';
        if (!id || !title) return null;
        return { id, title, channel, dueDate, done: Boolean(rec.done) };
      })
      .filter((d): d is CampaignDeliverable => d !== null);
  }
  return patch;
}

const VALID_OFFER_TYPES: OfferType[] = [
  'Bundle',
  'Percentage Off',
  'VIP Early Access',
  'Free Shipping Threshold',
];

export function normalizeOfferType(value: unknown): OfferType {
  return VALID_OFFER_TYPES.includes(value as OfferType) ? (value as OfferType) : 'Bundle';
}

export function pickOfferPatch(body: Record<string, unknown>): Partial<Offer> {
  const patch: Partial<Offer> = {};
  const title = cleanString(body.title, 160);
  if (title) patch.title = title;
  if (body.status === 'Active' || body.status === 'Draft' || body.status === 'Paused') {
    patch.status = body.status;
  }
  const discountValue = cleanString(body.discountValue, 80);
  if (discountValue !== undefined) patch.discountValue = discountValue;
  const code = cleanString(body.code, 32);
  if (code !== undefined) patch.code = code.toUpperCase();
  return patch;
}

export function pickInsightPatch(body: Record<string, unknown>): Partial<AIInsight> {
  const patch: Partial<AIInsight> = {};
  if (body.status === 'Unread' || body.status === 'Actioned' || body.status === 'Dismissed') {
    patch.status = body.status;
  }
  return patch;
}

export function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (record.count >= options.maxRequests) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
      });
      return;
    }

    record.count += 1;
    next();
  };
}
