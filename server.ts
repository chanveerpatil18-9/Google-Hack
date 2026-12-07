import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { requireAuth, signToken, type AuthenticatedRequest } from './server/auth.ts';
import {
  generateCampaignPlan,
  generateCustomerSegments,
  generateMarketingContent,
  generateOfferRecommendation,
  generateStrategicInsights,
} from './server/gemini.ts';
import {
  addCampaign,
  addContentAsset,
  addCustomer,
  addOffer,
  addProduct,
  addWaitlistLead,
  computeAnalytics,
  createUserAccount,
  deleteCampaign,
  deleteContentAsset,
  deleteCustomer,
  deleteOffer,
  deleteProduct,
  DEMO_USER_ID,
  findUserByEmail,
  findUserById,
  getWorkspaceForUser,
  prependInsights,
  replaceSegments,
  sanitizeUser,
  updateBusinessProfile,
  updateCampaign,
  updateContentAsset,
  updateInsight,
  updateOffer,
  updateProduct,
  verifyPassword,
} from './server/store.ts';
import {
  cleanPositiveNumber,
  cleanSafeUrl,
  cleanString,
  createRateLimiter,
  isValidEmail,
  normalizeChannel,
  normalizeOfferType,
  pickCampaignPatch,
  pickContentPatch,
  pickInsightPatch,
  pickOfferPatch,
  pickProductPatch,
} from './server/validation.ts';
import type { AnalyticsPayload, LifecycleStage } from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const rawList = [
    process.env.ALLOWED_ORIGINS || '',
    process.env.FRONTEND_URL || '',
    process.env.APP_URL || '',
  ]
    .join(',')
    .split(',');

  for (const item of rawList) {
    const trimmed = item.trim().replace(/\/+$/, '');
    if (trimmed) origins.add(trimmed);
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://127.0.0.1:5173');
  }

  return origins;
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const allowedOrigins = getAllowedOrigins();

  // Security headers + strict allowlisted CORS for Vercel -> Render
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    const origin = req.headers.origin?.replace(/\/+$/, '');
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      if (origin && !allowedOrigins.has(origin)) {
        res.status(403).json({ error: 'Origin not permitted.' });
        return;
      }
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const aiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25 });

  // Render health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'marketmate-api',
      timestamp: new Date().toISOString(),
    });
  });

  // Public Waitlist / Lead Capture from Landing Page
  app.post('/api/leads', authLimiter, (req, res) => {
    const email = cleanString(req.body?.email, 254) ?? '';
    const businessName = cleanString(req.body?.businessName, 140) ?? '';
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid work email address.' });
      return;
    }
    const lead = addWaitlistLead(email, businessName || 'Independent Brand');
    res.status(201).json({ ok: true, id: lead.id });
  });

  // Authentication Routes
  app.post('/api/auth/register', authLimiter, (req, res) => {
    try {
      const name = cleanString(req.body?.name, 100) ?? '';
      const email = cleanString(req.body?.email, 254) ?? '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const businessName = cleanString(req.body?.businessName, 140) ?? '';
      const industry = cleanString(req.body?.industry, 100) ?? '';

      if (!name || !isValidEmail(email) || password.length < 6 || password.length > 128) {
        res.status(400).json({
          error: 'Name, valid email, and a password between 6 and 128 characters are required.',
        });
        return;
      }

      const created = createUserAccount({ name, email, password, businessName, industry });
      const token = signToken(created.user.id);
      const workspace = getWorkspaceForUser(created.user.id);
      res.status(201).json({ token, workspace });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to register account.' });
    }
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = cleanString(req.body?.email, 254) ?? '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password || password.length > 128) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken(user.id);
    const workspace = getWorkspaceForUser(user.id);
    res.json({ token, workspace });
  });

  app.post('/api/auth/demo', authLimiter, (_req, res) => {
    const user = findUserById(DEMO_USER_ID);
    if (!user) {
      res.status(404).json({ error: 'Demo workspace unavailable.' });
      return;
    }
    const token = signToken(user.id);
    const workspace = getWorkspaceForUser(user.id);
    res.json({ token, workspace, user: sanitizeUser(user) });
  });

  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const workspace = getWorkspaceForUser(req.userId!);
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json(workspace);
  });

  // Business Profile
  app.patch('/api/business', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const website = cleanSafeUrl(req.body?.website);
      if (req.body?.website !== undefined && website === undefined) {
        res.status(400).json({ error: 'Website must be a valid http or https URL.' });
        return;
      }
      const updated = updateBusinessProfile(req.userId!, {
        name: cleanString(req.body?.name, 140),
        industry: cleanString(req.body?.industry, 100),
        tagline: cleanString(req.body?.tagline, 240),
        targetAudience: cleanString(req.body?.targetAudience, 600),
        brandVoice: cleanString(req.body?.brandVoice, 400),
        website,
        monthlyRevenueGoal: cleanPositiveNumber(req.body?.monthlyRevenueGoal, 100, 100_000_000),
      });
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed' });
    }
  });

  // Products CRUD
  app.post('/api/products', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 140) ?? '';
    if (!name) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const product = addProduct(req.userId!, {
      name,
      sku: cleanString(req.body?.sku, 40) || `SKU-${Date.now().toString().slice(-4)}`,
      category: cleanString(req.body?.category, 80) || 'General',
      price: cleanPositiveNumber(req.body?.price, 0, 1_000_000) ?? 0,
      marginPercent: cleanPositiveNumber(req.body?.marginPercent, 1, 99) ?? 60,
      description: cleanString(req.body?.description, 600) ?? '',
      keyBenefits: Array.isArray(req.body?.keyBenefits)
        ? req.body.keyBenefits
            .map((b: unknown) => cleanString(b, 180))
            .filter((b: string | undefined): b is string => Boolean(b))
            .slice(0, 10)
        : [],
      status: req.body?.status === 'Draft' || req.body?.status === 'Archived' ? req.body.status : 'Active',
    });
    res.status(201).json(product);
  });

  app.patch('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const patch = pickProductPatch((req.body ?? {}) as Record<string, unknown>);
      const updated = updateProduct(req.userId!, String(req.params.id), patch);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  app.delete('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteProduct(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  // Content Studio + AI Generation
  app.post('/api/ai/content', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspaceForUser(req.userId!);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const product =
        workspace.products.find((p) => p.id === req.body?.productId) ?? workspace.products[0];
      if (!product) {
        res.status(400).json({ error: 'Add at least one product before generating content.' });
        return;
      }

      const channel = normalizeChannel(req.body?.channel);
      const goal = cleanString(req.body?.goal, 140) || 'Product Awareness';
      const tone = cleanString(req.body?.tone, 60) || 'Editorial';
      const angle = cleanString(req.body?.angle, 500) || '';

      const generated = await generateMarketingContent({
        business: workspace.business,
        product,
        channel,
        goal,
        tone,
        angle,
      });

      const saved = addContentAsset(req.userId!, {
        productId: product.id,
        productName: product.name,
        channel,
        goal,
        tone,
        headline: generated.headline,
        subjectLine: generated.subjectLine,
        hook: generated.hook,
        body: generated.body,
        cta: generated.cta,
        hashtags: generated.hashtags,
        reasoning: generated.reasoning,
        status: 'Draft',
      });

      res.status(201).json(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate content with Gemini.';
      res.status(502).json({ error: message });
    }
  });

  app.patch('/api/content/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const patch = pickContentPatch((req.body ?? {}) as Record<string, unknown>);
      const updated = updateContentAsset(req.userId!, String(req.params.id), patch);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  app.delete('/api/content/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteContentAsset(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  // Campaigns + AI Campaign Architect
  app.post('/api/campaigns', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 160) ?? '';
    if (!name) {
      res.status(400).json({ error: 'Campaign name is required.' });
      return;
    }
    const created = addCampaign(req.userId!, {
      name,
      objective: cleanString(req.body?.objective, 400) || 'Drive qualified conversions',
      productName: cleanString(req.body?.productName, 140) || 'Flagship Product',
      targetSegment: cleanString(req.body?.targetSegment, 120) || 'All Buyers',
      channels: Array.isArray(req.body?.channels)
        ? req.body.channels
            .map((c: unknown) => cleanString(c, 64))
            .filter((c: string | undefined): c is string => Boolean(c))
            .slice(0, 6)
        : ['Email Newsletter'],
      budget: cleanPositiveNumber(req.body?.budget, 0, 10_000_000) ?? 2000,
      spent: cleanPositiveNumber(req.body?.spent, 0, 10_000_000) ?? 0,
      attributedRevenue: cleanPositiveNumber(req.body?.attributedRevenue, 0, 50_000_000) ?? 0,
      conversions: cleanPositiveNumber(req.body?.conversions, 0, 1_000_000) ?? 0,
      startDate: cleanString(req.body?.startDate, 32) || '2026-12-08',
      endDate: cleanString(req.body?.endDate, 32) || '2026-12-30',
      status:
        req.body?.status === 'Active' ||
        req.body?.status === 'Paused' ||
        req.body?.status === 'Completed'
          ? req.body.status
          : 'Planned',
      deliverables: [],
    });
    res.status(201).json(created);
  });

  app.post('/api/ai/campaign-plan', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspaceForUser(req.userId!);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const product =
        workspace.products.find((p) => p.id === req.body?.productId) ?? workspace.products[0];
      if (!product) {
        res.status(400).json({ error: 'Add at least one product before planning a campaign.' });
        return;
      }

      const objective =
        cleanString(req.body?.objective, 400) || 'Increase repeat conversions and brand awareness';
      const budget = cleanPositiveNumber(req.body?.budget, 100, 10_000_000) ?? 3000;
      const targetSegment =
        cleanString(req.body?.targetSegment, 120) || 'High-Intent Repeat Buyers';
      const durationWeeks = cleanPositiveNumber(req.body?.durationWeeks, 1, 16) ?? 3;

      const plan = await generateCampaignPlan({
        business: workspace.business,
        product,
        objective,
        budget,
        targetSegment,
        durationWeeks,
      });

      const start = new Date();
      const end = new Date(start.getTime() + durationWeeks * 7 * 86400000);
      const formatDate = (d: Date) => d.toISOString().slice(0, 10);

      const saved = addCampaign(req.userId!, {
        name: plan.name,
        objective,
        productName: product.name,
        targetSegment,
        channels: plan.channels,
        budget,
        spent: 0,
        attributedRevenue: 0,
        conversions: 0,
        startDate: formatDate(start),
        endDate: formatDate(end),
        status: 'Planned',
        deliverables: plan.deliverables.map((d, idx) => ({
          id: `del_${Date.now()}_${idx}`,
          title: d.title,
          channel: d.channel,
          dueDate: formatDate(new Date(start.getTime() + Math.max(1, d.dayOffset) * 86400000)),
          done: false,
        })),
      });

      res.status(201).json(saved);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to generate campaign plan.' });
    }
  });

  app.patch('/api/campaigns/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const patch = pickCampaignPatch((req.body ?? {}) as Record<string, unknown>);
      const updated = updateCampaign(req.userId!, String(req.params.id), patch);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  app.delete('/api/campaigns/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteCampaign(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  // Customers & AI Segmentation
  app.post('/api/customers', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 120) ?? '';
    const email = cleanString(req.body?.email, 254) ?? '';
    if (!name || !isValidEmail(email)) {
      res.status(400).json({ error: 'Valid customer name and email are required.' });
      return;
    }
    const lifecycleRaw = req.body?.lifecycle;
    const lifecycle: LifecycleStage =
      lifecycleRaw === 'VIP' ||
      lifecycleRaw === 'Repeat' ||
      lifecycleRaw === 'At Risk' ||
      lifecycleRaw === 'New'
        ? lifecycleRaw
        : 'New';

    const created = addCustomer(req.userId!, {
      name,
      email,
      city: cleanString(req.body?.city, 100) || 'Remote',
      segment: cleanString(req.body?.segment, 120) || 'First-Order Explorers',
      lifecycle,
      lifetimeValue: cleanPositiveNumber(req.body?.lifetimeValue, 0, 1_000_000) ?? 0,
      ordersCount: cleanPositiveNumber(req.body?.ordersCount, 0, 10_000) ?? 1,
      lastPurchaseDate:
        cleanString(req.body?.lastPurchaseDate, 32) || new Date().toISOString().slice(0, 10),
      engagementScore: cleanPositiveNumber(req.body?.engagementScore, 0, 100) ?? 70,
    });
    res.status(201).json(created);
  });

  app.delete('/api/customers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteCustomer(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/ai/segment', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspaceForUser(req.userId!);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const generated = await generateCustomerSegments({
        business: workspace.business,
        customers: workspace.customers,
      });
      const saved = replaceSegments(req.userId!, generated);
      res.json(saved);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to generate segments.' });
    }
  });

  // Offers + AI Offer Strategist
  app.post('/api/offers', requireAuth, (req: AuthenticatedRequest, res) => {
    const title = cleanString(req.body?.title, 160) ?? '';
    if (!title) {
      res.status(400).json({ error: 'Offer title is required.' });
      return;
    }
    const created = addOffer(req.userId!, {
      title,
      type: normalizeOfferType(req.body?.type),
      code: (cleanString(req.body?.code, 32) || 'OFFER15').toUpperCase(),
      discountValue: cleanString(req.body?.discountValue, 80) || '15% Off',
      targetSegment: cleanString(req.body?.targetSegment, 120) || 'All Buyers',
      productName: cleanString(req.body?.productName, 140) || 'Core Catalog',
      projectedMarginImpact:
        cleanString(req.body?.projectedMarginImpact, 160) || '60%+ margin preserved',
      validUntil: cleanString(req.body?.validUntil, 32) || '2027-01-31',
      redemptions: 0,
      status: req.body?.status === 'Active' || req.body?.status === 'Paused' ? req.body.status : 'Draft',
      rationale: cleanString(req.body?.rationale, 500) || '',
    });
    res.status(201).json(created);
  });

  app.post('/api/ai/offers', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspaceForUser(req.userId!);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const product =
        workspace.products.find((p) => p.id === req.body?.productId) ?? workspace.products[0];
      if (!product) {
        res.status(400).json({ error: 'Add at least one product before creating an offer.' });
        return;
      }
      const targetSegment =
        cleanString(req.body?.targetSegment, 120) || 'High-Intent Repeat Buyers';
      const offerType = normalizeOfferType(req.body?.type);

      const rec = await generateOfferRecommendation({
        business: workspace.business,
        product,
        targetSegment,
        offerType,
      });

      const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const saved = addOffer(req.userId!, {
        title: rec.title,
        type: offerType,
        code: rec.code,
        discountValue: rec.discountValue,
        targetSegment,
        productName: product.name,
        projectedMarginImpact: rec.projectedMarginImpact,
        validUntil,
        redemptions: 0,
        status: 'Draft',
        rationale: rec.rationale,
      });
      res.status(201).json(saved);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to generate offer.' });
    }
  });

  app.patch('/api/offers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const patch = pickOfferPatch((req.body ?? {}) as Record<string, unknown>);
      const updated = updateOffer(req.userId!, String(req.params.id), patch);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  app.delete('/api/offers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteOffer(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  // Analytics
  app.get('/api/analytics', requireAuth, (req: AuthenticatedRequest, res) => {
    const tf = req.query.timeframe === '7D' || req.query.timeframe === '90D' ? req.query.timeframe : '30D';
    const payload: AnalyticsPayload = computeAnalytics(req.userId!, tf);
    res.json(payload);
  });

  // AI Insights
  app.post('/api/ai/insights', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
    try {
      const workspace = getWorkspaceForUser(req.userId!);
      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const generated = await generateStrategicInsights({
        business: workspace.business,
        products: workspace.products,
        campaigns: workspace.campaigns,
        customers: workspace.customers,
      });
      const saved = prependInsights(
        req.userId!,
        generated.map((item) => ({ ...item, status: 'Unread' as const })),
      );
      res.status(201).json(saved);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to generate insights.' });
    }
  });

  app.patch('/api/insights/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const patch = pickInsightPatch((req.body ?? {}) as Record<string, unknown>);
      const updated = updateInsight(req.userId!, String(req.params.id), patch);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  if (process.env.API_ONLY === 'true') {
    app.get('/', (_req, res) => {
      res.json({ service: 'MarketMate AI API', health: '/api/health' });
    });
  } else if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MarketMate AI server listening on port ${PORT}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
