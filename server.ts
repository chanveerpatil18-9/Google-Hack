import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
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
import type { AnalyticsPayload, ContentChannel, LifecycleStage, OfferType } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface AuthenticatedRequest extends Request {
  userId?: string;
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId || !findUserById(userId)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.userId = userId;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public Waitlist / Lead Capture from Landing Page
  app.post('/api/leads', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const businessName = typeof req.body?.businessName === 'string' ? req.body.businessName.trim() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid work email address.' });
      return;
    }
    const lead = addWaitlistLead(email, businessName || 'Independent Brand');
    res.status(201).json({ ok: true, id: lead.id });
  });

  // Authentication Routes
  app.post('/api/auth/register', (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const email = typeof req.body?.email === 'string' ? req.body.email : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const businessName = typeof req.body?.businessName === 'string' ? req.body.businessName : '';
      const industry = typeof req.body?.industry === 'string' ? req.body.industry : '';

      if (!name.trim() || !email.trim() || password.length < 6) {
        res.status(400).json({ error: 'Name, valid email, and a password of at least 6 characters are required.' });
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

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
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

  app.post('/api/auth/demo', (_req, res) => {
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
      const updated = updateBusinessProfile(req.userId!, {
        name: typeof req.body?.name === 'string' ? req.body.name : undefined,
        industry: typeof req.body?.industry === 'string' ? req.body.industry : undefined,
        tagline: typeof req.body?.tagline === 'string' ? req.body.tagline : undefined,
        targetAudience: typeof req.body?.targetAudience === 'string' ? req.body.targetAudience : undefined,
        brandVoice: typeof req.body?.brandVoice === 'string' ? req.body.brandVoice : undefined,
        website: typeof req.body?.website === 'string' ? req.body.website : undefined,
        monthlyRevenueGoal:
          typeof req.body?.monthlyRevenueGoal === 'number' ? req.body.monthlyRevenueGoal : undefined,
      });
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed' });
    }
  });

  // Products CRUD
  app.post('/api/products', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const product = addProduct(req.userId!, {
      name,
      sku: typeof req.body?.sku === 'string' ? req.body.sku.trim() : `SKU-${Date.now().toString().slice(-4)}`,
      category: typeof req.body?.category === 'string' ? req.body.category.trim() : 'General',
      price: Number(req.body?.price) || 0,
      marginPercent: Number(req.body?.marginPercent) || 60,
      description: typeof req.body?.description === 'string' ? req.body.description.trim() : '',
      keyBenefits: Array.isArray(req.body?.keyBenefits)
        ? req.body.keyBenefits.map(String).filter(Boolean)
        : [],
      status: req.body?.status === 'Draft' || req.body?.status === 'Archived' ? req.body.status : 'Active',
    });
    res.status(201).json(product);
  });

  app.patch('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const updated = updateProduct(req.userId!, String(req.params.id), req.body);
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
  app.post('/api/ai/content', requireAuth, async (req: AuthenticatedRequest, res) => {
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

      const channel = (req.body?.channel as ContentChannel) || 'Instagram';
      const goal = typeof req.body?.goal === 'string' && req.body.goal.trim() ? req.body.goal.trim() : 'Product Awareness';
      const tone = typeof req.body?.tone === 'string' && req.body.tone.trim() ? req.body.tone.trim() : 'Editorial';
      const angle = typeof req.body?.angle === 'string' ? req.body.angle.trim() : '';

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
      const updated = updateContentAsset(req.userId!, String(req.params.id), req.body);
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
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Campaign name is required.' });
      return;
    }
    const created = addCampaign(req.userId!, {
      name,
      objective: typeof req.body?.objective === 'string' ? req.body.objective : 'Drive qualified conversions',
      productName: typeof req.body?.productName === 'string' ? req.body.productName : 'Flagship Product',
      targetSegment: typeof req.body?.targetSegment === 'string' ? req.body.targetSegment : 'All Buyers',
      channels: Array.isArray(req.body?.channels) ? req.body.channels : ['Email Newsletter'],
      budget: Number(req.body?.budget) || 2000,
      spent: Number(req.body?.spent) || 0,
      attributedRevenue: Number(req.body?.attributedRevenue) || 0,
      conversions: Number(req.body?.conversions) || 0,
      startDate: typeof req.body?.startDate === 'string' ? req.body.startDate : '2026-12-08',
      endDate: typeof req.body?.endDate === 'string' ? req.body.endDate : '2026-12-30',
      status: req.body?.status || 'Planned',
      deliverables: Array.isArray(req.body?.deliverables) ? req.body.deliverables : [],
    });
    res.status(201).json(created);
  });

  app.post('/api/ai/campaign-plan', requireAuth, async (req: AuthenticatedRequest, res) => {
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
        typeof req.body?.objective === 'string' && req.body.objective.trim()
          ? req.body.objective.trim()
          : 'Increase repeat conversions and brand awareness';
      const budget = Number(req.body?.budget) || 3000;
      const targetSegment =
        typeof req.body?.targetSegment === 'string' && req.body.targetSegment.trim()
          ? req.body.targetSegment.trim()
          : 'High-Intent Repeat Buyers';
      const durationWeeks = Number(req.body?.durationWeeks) || 3;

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
      const updated = updateCampaign(req.userId!, String(req.params.id), req.body);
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
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    if (!name || !email) {
      res.status(400).json({ error: 'Customer name and email are required.' });
      return;
    }
    const created = addCustomer(req.userId!, {
      name,
      email,
      city: typeof req.body?.city === 'string' ? req.body.city.trim() : 'Remote',
      segment: typeof req.body?.segment === 'string' ? req.body.segment.trim() : 'First-Order Explorers',
      lifecycle: (req.body?.lifecycle as LifecycleStage) || 'New',
      lifetimeValue: Number(req.body?.lifetimeValue) || 0,
      ordersCount: Number(req.body?.ordersCount) || 1,
      lastPurchaseDate:
        typeof req.body?.lastPurchaseDate === 'string'
          ? req.body.lastPurchaseDate
          : new Date().toISOString().slice(0, 10),
      engagementScore: Number(req.body?.engagementScore) || 70,
    });
    res.status(201).json(created);
  });

  app.delete('/api/customers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    deleteCustomer(req.userId!, String(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/ai/segment', requireAuth, async (req: AuthenticatedRequest, res) => {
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
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'Offer title is required.' });
      return;
    }
    const created = addOffer(req.userId!, {
      title,
      type: (req.body?.type as OfferType) || 'Bundle',
      code: typeof req.body?.code === 'string' ? req.body.code.toUpperCase() : 'OFFER15',
      discountValue: typeof req.body?.discountValue === 'string' ? req.body.discountValue : '15% Off',
      targetSegment: typeof req.body?.targetSegment === 'string' ? req.body.targetSegment : 'All Buyers',
      productName: typeof req.body?.productName === 'string' ? req.body.productName : 'Core Catalog',
      projectedMarginImpact:
        typeof req.body?.projectedMarginImpact === 'string'
          ? req.body.projectedMarginImpact
          : '60%+ margin preserved',
      validUntil: typeof req.body?.validUntil === 'string' ? req.body.validUntil : '2027-01-31',
      redemptions: 0,
      status: req.body?.status || 'Draft',
      rationale: typeof req.body?.rationale === 'string' ? req.body.rationale : '',
    });
    res.status(201).json(created);
  });

  app.post('/api/ai/offers', requireAuth, async (req: AuthenticatedRequest, res) => {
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
        typeof req.body?.targetSegment === 'string' && req.body.targetSegment.trim()
          ? req.body.targetSegment.trim()
          : 'High-Intent Repeat Buyers';
      const offerType = (req.body?.type as OfferType) || 'Bundle';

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
      const updated = updateOffer(req.userId!, String(req.params.id), req.body);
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
  app.post('/api/ai/insights', requireAuth, async (req: AuthenticatedRequest, res) => {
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
      const updated = updateInsight(req.userId!, String(req.params.id), req.body);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Not found' });
    }
  });

  // Vite middleware in dev / static serving in production
  if (process.env.NODE_ENV !== 'production') {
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
    console.log(`MarketMate AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
