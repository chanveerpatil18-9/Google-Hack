import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AIInsight,
  AnalyticsPayload,
  BusinessProfile,
  Campaign,
  CampaignMetric,
  ContentAsset,
  Customer,
  CustomerSegment,
  Offer,
  Product,
  UserAccount,
} from '../src/types.ts';
import mongoose from 'mongoose';
import { collectionNames, mongoModels, type StoredDocument } from './models.ts';

interface StoredUser extends UserAccount {
  passwordHash: string;
  passwordSalt: string;
}

interface WaitlistLead {
  id: string;
  email: string;
  businessName: string;
  createdAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  businesses: BusinessProfile[];
  products: Product[];
  content: ContentAsset[];
  campaigns: Campaign[];
  campaignMetrics: CampaignMetric[];
  customers: Customer[];
  segments: CustomerSegment[];
  offers: Offer[];
  insights: AIInsight[];
  leads: WaitlistLead[];
}

export interface CampaignPerformanceSummary {
  campaignId: string;
  channel: string;
  source: CampaignMetric['source'];
  impressions: number;
  clicks: number;
  sessions: number;
  conversions: number;
  spend: number;
  revenue: number;
}

const DATA_DIR = path.resolve(process.env.DATA_DIR?.trim() || path.join(process.cwd(), '.data'));
const DATA_FILE = path.join(DATA_DIR, 'marketmate.json');

let cachedStore: DatabaseSchema | null = null;
let mongoEnabled = false;

export function resetStoreCache(): void {
  cachedStore = null;
  mongoEnabled = false;
}

function fromMongo<T>(document: StoredDocument | null): T | null {
  if (!document) return null;
  const { _id: _storedId, ...data } = document;
  return data as T;
}

function mongoDocument<T extends { id: string }>(data: T): T & { _id: string } {
  return { ...data, _id: data.id };
}

function fromMongoList<T>(documents: StoredDocument[]): T[] {
  return documents.map((document) => fromMongo<T>(document)!).filter(Boolean);
}

function emptyStore(): DatabaseSchema {
  return {
    users: [],
    businesses: [],
    products: [],
    content: [],
    campaigns: [],
    campaignMetrics: [],
    customers: [],
    segments: [],
    offers: [],
    insights: [],
    leads: [],
  };
}

export async function initializeStore(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be configured in production.');
    }
    mongoEnabled = false;
    cachedStore = null;
    ensureStore();
    return;
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10_000 });
  await Promise.all(Object.values(mongoModels).map((model) => model.init()));
  mongoEnabled = true;

  if ((await mongoModels.users.countDocuments()) === 0) {
    const seed = fs.existsSync(DATA_FILE)
      ? { ...emptyStore(), ...(JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as Partial<DatabaseSchema>) }
      : createSeedDatabase();
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        for (const collectionName of collectionNames) {
          const documents = seed[collectionName] as unknown as StoredDocument[];
          if (documents.length > 0) {
            await mongoModels[collectionName].insertMany(
              documents.map((document) => ({ ...document, _id: document.id })),
              { session },
            );
          }
        }
      });
    } finally {
      await session.endSession();
    }
  }
}

export const DEMO_USER_ID = 'usr_demo_solis';

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSeedDatabase(): DatabaseSchema {
  const demoPassword = hashPassword('MarketMateDemo!2026');
  const now = '2026-12-01T09:00:00.000Z';

  return {
    users: [
      {
        id: DEMO_USER_ID,
        name: 'Elena Vance',
        email: 'founder@ateliersolis.com',
        role: 'Founder & Creative Director',
        createdAt: now,
        passwordHash: demoPassword.hash,
        passwordSalt: demoPassword.salt,
      },
    ],
    businesses: [
      {
        id: 'biz_solis',
        userId: DEMO_USER_ID,
        name: 'Atelier Solis Botanicals',
        industry: 'Clean Skincare & Home Apothecary',
        tagline: 'Small-batch mineral skincare formulated for calm daily rituals.',
        targetAudience:
          'Design-conscious urban professionals aged 26–44 who value ingredient transparency, refillable stoneware packaging, and unhurried morning routines.',
        brandVoice: 'Editorial, tactile, reassuring, direct — never salesy or exaggerated.',
        website: 'https://ateliersolis.example',
        monthlyRevenueGoal: 48000,
        updatedAt: now,
      },
    ],
    products: [
      {
        id: 'prod_1',
        userId: DEMO_USER_ID,
        name: 'Santal & Neroli Barrier Serum',
        sku: 'SOL-SRM-01',
        category: 'Facial Care',
        price: 78,
        marginPercent: 68,
        description:
          'Lightweight squalane and neroli botanical serum in a refillable cobalt stoneware vessel.',
        keyBenefits: [
          'Restores skin moisture barrier within 14 days',
          'Cold-pressed botanical lipids with zero synthetic fragrance',
          'Refillable glass cartridge reduces packaging waste by 72%',
        ],
        status: 'Active',
        createdAt: now,
      },
      {
        id: 'prod_2',
        userId: DEMO_USER_ID,
        name: 'Hinoki & Cedar Room Mist',
        sku: 'SOL-HOM-04',
        category: 'Home Apothecary',
        price: 46,
        marginPercent: 74,
        description:
          'Distilled Japanese hinoki cypress and Atlas cedar hydrosol for linen and studio spaces.',
        keyBenefits: [
          'Steam-distilled essential hydrosol without aerosol propellants',
          'Safe for natural linen, upholstery, and sunlit rooms',
          'Pairs cleanly with the Ceramic Travel Diffuser',
        ],
        status: 'Active',
        createdAt: now,
      },
      {
        id: 'prod_3',
        userId: DEMO_USER_ID,
        name: 'Evening Ritual Discovery Set',
        sku: 'SOL-SET-02',
        category: 'Gift & Bundles',
        price: 112,
        marginPercent: 64,
        description:
          'Three-piece travel apothecary kit combining cleanser, barrier serum, and cedar mist.',
        keyBenefits: [
          'Ideal first-purchase entry point for new subscribers',
          'Packaged in molded warm-ivory linen presentation box',
          'Includes $20 credit toward first full-size refill',
        ],
        status: 'Active',
        createdAt: now,
      },
    ],
    content: [
      {
        id: 'cnt_1',
        userId: DEMO_USER_ID,
        productId: 'prod_1',
        productName: 'Santal & Neroli Barrier Serum',
        channel: 'Instagram',
        goal: 'Winter Hydration Launch',
        tone: 'Editorial',
        headline: 'Quiet repair for winter-stressed skin.',
        hook: 'Three drops before your morning coffee—zero residue, lasting calm.',
        body: 'Cold air strips lipid balance faster than heavy creams can replace it. Our Santal & Neroli Barrier Serum pairs cold-pressed olive squalane with wild neroli hydrosol inside a refillable cobalt vessel designed to live on your counter, not hidden in a cabinet.',
        cta: 'Explore the 30ml Refillable Vessel',
        hashtags: ['#AtelierSolis', '#BarrierCare', '#RefillableSkincare', '#DailyRitual'],
        reasoning: 'Leads with tactile sensory proof and highlights the refillable design differentiator.',
        status: 'Approved',
        createdAt: '2026-11-28T14:20:00.000Z',
        updatedAt: '2026-11-28T14:20:00.000Z',
      },
      {
        id: 'cnt_2',
        userId: DEMO_USER_ID,
        productId: 'prod_3',
        productName: 'Evening Ritual Discovery Set',
        channel: 'Email Newsletter',
        goal: 'First-Order Conversion',
        tone: 'Conversational',
        headline: 'Try all three formulations before committing to full size.',
        subjectLine: 'Inside the three-step winter counter edit',
        hook: 'Choosing skincare online shouldn’t mean guessing on a 50ml bottle.',
        body: 'The Evening Ritual Discovery Set gives you two full weeks with our gentle clay cleanser, Santal & Neroli Barrier Serum, and Hinoki Room Mist—plus a $20 refill credit tucked inside the box when you find your staple.',
        cta: 'Claim Your Discovery Set',
        hashtags: ['#WinterEdit', '#DiscoverySet'],
        reasoning: 'Reduces first-order friction with a risk-free trial framing and explicit refill credit.',
        status: 'Scheduled',
        createdAt: '2026-12-01T11:10:00.000Z',
        updatedAt: '2026-12-01T11:10:00.000Z',
      },
    ],
    campaigns: [
      {
        id: 'cmp_1',
        userId: DEMO_USER_ID,
        name: 'Winter Barrier Revival',
        objective: 'Drive refillable serum acquisition across social and email',
        productName: 'Santal & Neroli Barrier Serum',
        targetSegment: 'High-Intent Repeat Buyers',
        channels: ['Instagram', 'Email Newsletter', 'Paid Search'],
        budget: 4200,
        spent: 3180,
        attributedRevenue: 14860,
        conversions: 164,
        startDate: '2026-11-18',
        endDate: '2026-12-20',
        status: 'Active',
        deliverables: [
          { id: 'del_1', title: '3-part Instagram studio carousel', channel: 'Instagram', dueDate: '2026-11-22', done: true },
          { id: 'del_2', title: 'Refill benefit founder letter', channel: 'Email Newsletter', dueDate: '2026-11-29', done: true },
          { id: 'del_3', title: 'Branded search exact-match ad set', channel: 'Paid Search', dueDate: '2026-12-08', done: false },
        ],
        createdAt: '2026-11-15T10:00:00.000Z',
      },
      {
        id: 'cmp_2',
        userId: DEMO_USER_ID,
        name: 'Holiday Studio Gifting Edit',
        objective: 'Increase average order value with discovery bundles',
        productName: 'Evening Ritual Discovery Set',
        targetSegment: 'First-Order Explorers',
        channels: ['Instagram', 'LinkedIn', 'Email Newsletter'],
        budget: 3500,
        spent: 1940,
        attributedRevenue: 9840,
        conversions: 89,
        startDate: '2026-12-01',
        endDate: '2026-12-28',
        status: 'Active',
        deliverables: [
          { id: 'del_4', title: 'Corporate studio gifting outreach', channel: 'LinkedIn', dueDate: '2026-12-05', done: true },
          { id: 'del_5', title: 'Shipping cutoff reminder sequence', channel: 'Email Newsletter', dueDate: '2026-12-16', done: false },
        ],
        createdAt: '2026-11-26T16:30:00.000Z',
      },
      {
        id: 'cmp_3',
        userId: DEMO_USER_ID,
        name: 'Q1 Refill Cadence Win-Back',
        objective: 'Re-engage 60-day dormant customers with cartridge reminders',
        productName: 'Santal & Neroli Barrier Serum',
        targetSegment: 'Dormant VIPs',
        channels: ['Email Newsletter'],
        budget: 1400,
        spent: 0,
        attributedRevenue: 0,
        conversions: 0,
        startDate: '2026-12-18',
        endDate: '2027-01-15',
        status: 'Planned',
        deliverables: [
          { id: 'del_6', title: 'Personalized 60-day refill reminder flow', channel: 'Email Newsletter', dueDate: '2026-12-16', done: false },
        ],
        createdAt: '2026-12-02T09:15:00.000Z',
      },
    ],
    campaignMetrics: [
      {
        id: 'metric_demo_1',
        userId: DEMO_USER_ID,
        campaignId: 'cmp_1',
        channel: 'Multi-channel (sample)',
        source: 'sample',
        recordedAt: '2026-12-05T12:00:00.000Z',
        impressions: 24800,
        clicks: 1860,
        sessions: 1420,
        conversions: 164,
        spend: 3180,
        revenue: 14860,
      },
      {
        id: 'metric_demo_2',
        userId: DEMO_USER_ID,
        campaignId: 'cmp_2',
        channel: 'Multi-channel (sample)',
        source: 'sample',
        recordedAt: '2026-12-05T12:00:00.000Z',
        impressions: 15700,
        clicks: 1200,
        sessions: 930,
        conversions: 89,
        spend: 1940,
        revenue: 9840,
      },
    ],
    customers: [
      {
        id: 'cust_1',
        userId: DEMO_USER_ID,
        name: 'Clara Lindqvist',
        email: 'clara.lindqvist@nordicstudio.co',
        city: 'Portland, OR',
        segment: 'High-Intent Repeat Buyers',
        lifecycle: 'VIP',
        lifetimeValue: 642,
        ordersCount: 7,
        lastPurchaseDate: '2026-12-02',
        engagementScore: 94,
      },
      {
        id: 'cust_2',
        userId: DEMO_USER_ID,
        name: 'Marcus Chen',
        email: 'm.chen@atelierarch.com',
        city: 'San Francisco, CA',
        segment: 'High-Intent Repeat Buyers',
        lifecycle: 'VIP',
        lifetimeValue: 518,
        ordersCount: 5,
        lastPurchaseDate: '2026-11-29',
        engagementScore: 88,
      },
      {
        id: 'cust_3',
        userId: DEMO_USER_ID,
        name: 'Sienna Alverez',
        email: 'sienna@alverezdesign.org',
        city: 'Austin, TX',
        segment: 'Home Sanctuary Buyers',
        lifecycle: 'Repeat',
        lifetimeValue: 284,
        ordersCount: 3,
        lastPurchaseDate: '2026-11-21',
        engagementScore: 81,
      },
      {
        id: 'cust_4',
        userId: DEMO_USER_ID,
        name: 'Julian Mercer',
        email: 'jmercer@oakandstone.io',
        city: 'Brooklyn, NY',
        segment: 'Dormant VIPs',
        lifecycle: 'At Risk',
        lifetimeValue: 410,
        ordersCount: 4,
        lastPurchaseDate: '2026-09-14',
        engagementScore: 42,
      },
      {
        id: 'cust_5',
        userId: DEMO_USER_ID,
        name: 'Nadia Kowalski',
        email: 'nadia.k@linenpress.com',
        city: 'Chicago, IL',
        segment: 'First-Order Explorers',
        lifecycle: 'New',
        lifetimeValue: 112,
        ordersCount: 1,
        lastPurchaseDate: '2026-12-04',
        engagementScore: 76,
      },
      {
        id: 'cust_6',
        userId: DEMO_USER_ID,
        name: 'Devon Brooks',
        email: 'devon@brooksinteriors.net',
        city: 'Seattle, WA',
        segment: 'Home Sanctuary Buyers',
        lifecycle: 'Repeat',
        lifetimeValue: 336,
        ordersCount: 4,
        lastPurchaseDate: '2026-11-12',
        engagementScore: 79,
      },
    ],
    segments: [
      {
        id: 'seg_1',
        userId: DEMO_USER_ID,
        name: 'High-Intent Repeat Buyers',
        criteria: '3+ orders and engagement score ≥ 80 in last 90 days',
        customerCount: 142,
        avgLtv: 564,
        recommendedChannel: 'Email Newsletter',
        messagingHook: 'Early access to seasonal stoneware refills and bundled savings.',
        priority: 'High',
        updatedAt: now,
      },
      {
        id: 'seg_2',
        userId: DEMO_USER_ID,
        name: 'Dormant VIPs',
        criteria: 'LTV > $350 with no purchase in past 65+ days',
        customerCount: 48,
        avgLtv: 428,
        recommendedChannel: 'Email Newsletter',
        messagingHook: 'Refill reminder paired with complimentary Hinoki travel mist.',
        priority: 'High',
        updatedAt: now,
      },
      {
        id: 'seg_3',
        userId: DEMO_USER_ID,
        name: 'First-Order Explorers',
        criteria: '1 order in last 30 days, primarily Discovery Set',
        customerCount: 215,
        avgLtv: 118,
        recommendedChannel: 'Instagram',
        messagingHook: 'Apply your $20 Discovery credit toward your full-size serum.',
        priority: 'Medium',
        updatedAt: now,
      },
    ],
    offers: [
      {
        id: 'off_1',
        userId: DEMO_USER_ID,
        title: 'Refill & Room Mist Counter Duo',
        type: 'Bundle',
        code: 'COUNTERDUO',
        discountValue: '15% Bundle Value',
        targetSegment: 'High-Intent Repeat Buyers',
        productName: 'Santal & Neroli Barrier Serum',
        projectedMarginImpact: '+$18 net contribution per order',
        validUntil: '2026-12-31',
        redemptions: 74,
        status: 'Active',
        rationale: 'Pairs high-margin Hinoki mist (74% margin) with core serum to raise AOV without discounting hero SKU.',
        createdAt: now,
      },
      {
        id: 'off_2',
        userId: DEMO_USER_ID,
        title: 'Discovery Credit Conversion',
        type: 'Percentage Off',
        code: 'REFILL20',
        discountValue: '$20 Off Full Size',
        targetSegment: 'First-Order Explorers',
        productName: 'Evening Ritual Discovery Set',
        projectedMarginImpact: '59% blended gross margin retained',
        validUntil: '2027-01-31',
        redemptions: 41,
        status: 'Active',
        rationale: 'Converts trial kit buyers into repeat full-size customers within the 21-day depletion window.',
        createdAt: now,
      },
    ],
    insights: [
      {
        id: 'ins_1',
        userId: DEMO_USER_ID,
        category: 'Retention',
        title: '48 high-value buyers are crossing their 65-day serum depletion window',
        summary:
          'Customers who bought the Santal & Neroli Barrier Serum in September typically reorder between days 58 and 70. Sending a refill-cartridge reminder now captures repeat demand before they switch.',
        evidence: '48 Dormant VIP profiles · $428 average historical LTV · 68% serum gross margin',
        recommendedAction: 'Launch the Q1 Refill Cadence email flow with a complimentary mini mist.',
        impactEstimate: '+$4,100 projected repeat revenue in 21 days',
        status: 'Unread',
        createdAt: '2026-12-06T08:30:00.000Z',
      },
      {
        id: 'ins_2',
        userId: DEMO_USER_ID,
        category: 'Channel Shift',
        title: 'Email newsletters outperform paid social 2.4× on Discovery Set AOV',
        summary:
          'Subscribers reading editorial routine stories convert at higher basket values than cold paid clicks. Reallocating 15% of December ad spend into segmented newsletter drops lowers acquisition cost.',
        evidence: 'Winter Barrier Revival: 4.67× blended ROAS · Email click-to-order rate at 6.2%',
        recommendedAction: 'Create a 2-part founder story sequence in Content Studio for First-Order Explorers.',
        impactEstimate: '-18% blended CAC over next 30 days',
        status: 'Unread',
        createdAt: '2026-12-05T14:15:00.000Z',
      },
      {
        id: 'ins_3',
        userId: DEMO_USER_ID,
        category: 'Pricing',
        title: 'Hinoki & Cedar Room Mist carries 74% margin — ideal bundle anchor',
        summary:
          'Instead of running storewide holiday percentage discounts, pairing Hinoki Mist with Barrier Serum lifts average order value from $78 to $105 while protecting brand equity.',
        evidence: '74% gross margin on Hinoki Mist · 74 redemptions on Counter Duo bundle',
        recommendedAction: 'Promote the Counter Duo bundle on Instagram before December 18 shipping cutoff.',
        impactEstimate: '+$18 net contribution per order',
        status: 'Actioned',
        createdAt: '2026-12-03T11:00:00.000Z',
      },
    ],
    leads: [],
  };
}

function ensureStore(): DatabaseSchema {
  if (cachedStore) {
    return cachedStore;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    cachedStore = seed;
    return seed;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  cachedStore = { ...emptyStore(), ...(JSON.parse(raw) as Partial<DatabaseSchema>) };
  return cachedStore;
}

async function writeStore(data: DatabaseSchema): Promise<void> {
  if (mongoEnabled) {
    throw new Error('A MongoDB write path is missing for this operation.');
  }
  cachedStore = data;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DATA_FILE);
}

async function insertMongoRecord<T extends { id: string }>(
  collection: keyof DatabaseSchema,
  record: T,
): Promise<void> {
  await mongoModels[collection].create([mongoDocument(record) as StoredDocument]);
}

async function updateOwnedMongoRecord<T extends { id: string; userId: string }>(
  collection: keyof DatabaseSchema,
  userId: string,
  id: string,
  patch: Partial<T>,
  errorMessage: string,
): Promise<T> {
  const updated = await mongoModels[collection]
    .findOneAndUpdate(
      { id, userId },
      { $set: { ...patch, id, userId } },
      { new: true, runValidators: true },
    )
    .lean<StoredDocument>()
    .exec();
  const result = fromMongo<T>(updated);
  if (!result) throw new Error(errorMessage);
  return result;
}

async function deleteOwnedMongoRecord(
  collection: keyof DatabaseSchema,
  userId: string,
  id: string,
): Promise<void> {
  await mongoModels[collection].deleteOne({ id, userId });
}

export function sanitizeUser(user: StoredUser): UserAccount {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const normalizedEmail = email.trim().toLowerCase();
  if (mongoEnabled) {
    const user = await mongoModels.users
      .findOne({ email: normalizedEmail })
      .lean<StoredDocument>()
      .exec();
    return fromMongo<StoredUser>(user) ?? undefined;
  }
  const db = ensureStore();
  return db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
}

export async function findUserById(id: string): Promise<StoredUser | undefined> {
  if (mongoEnabled) {
    const user = await mongoModels.users.findOne({ id }).lean<StoredDocument>().exec();
    return fromMongo<StoredUser>(user) ?? undefined;
  }
  const db = ensureStore();
  return db.users.find((u) => u.id === id);
}

export async function createUserAccount(input: {
  name: string;
  email: string;
  password: string;
  businessName?: string;
  industry?: string;
}): Promise<{ user: UserAccount; business: BusinessProfile }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  let localDb: DatabaseSchema | undefined;
  if (mongoEnabled) {
    if (await mongoModels.users.exists({ email: normalizedEmail })) {
      throw new Error('An account with this email already exists.');
    }
  } else {
    localDb = ensureStore();
    if (localDb.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }
  }

  const now = new Date().toISOString();
  const userId = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const { hash, salt } = hashPassword(input.password);

  const newUser: StoredUser = {
    id: userId,
    name: input.name.trim(),
    email: normalizedEmail,
    role: 'Founder',
    createdAt: now,
    passwordHash: hash,
    passwordSalt: salt,
  };

  const newBusiness: BusinessProfile = {
    id: `biz_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    name: input.businessName?.trim() || `${input.name.trim().split(' ')[0]} Studio`,
    industry: input.industry?.trim() || 'Independent Brand',
    tagline: 'Thoughtfully crafted goods for modern everyday customers.',
    targetAudience: 'Design-minded buyers looking for dependable quality and direct brand relationships.',
    brandVoice: 'Clear, grounded, editorial, and helpful.',
    website: '',
    monthlyRevenueGoal: 25000,
    updatedAt: now,
  };

  const starterProduct: Product = {
    id: `prod_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    name: 'Signature Core Offering',
    sku: 'CORE-001',
    category: 'Flagship',
    price: 68,
    marginPercent: 65,
    description: 'Primary flagship product or service ready for campaign creation.',
    keyBenefits: [
      'Crafted with dependable materials',
      'Direct-to-customer onboarding experience',
    ],
    status: 'Active',
    createdAt: now,
  };

  if (mongoEnabled) {
    await mongoose.connection.transaction(async (session) => {
      await mongoModels.users.insertMany([mongoDocument(newUser)], { session });
      await mongoModels.businesses.insertMany([mongoDocument(newBusiness)], { session });
      await mongoModels.products.insertMany([mongoDocument(starterProduct)], { session });
    });
  } else {
    localDb!.users.push(newUser);
    localDb!.businesses.push(newBusiness);
    localDb!.products.push(starterProduct);
    await writeStore(localDb!);
  }

  return { user: sanitizeUser(newUser), business: newBusiness };
}

export async function getWorkspaceForUser(userId: string) {
  if (mongoEnabled) {
    const [userDoc, businessDoc, products, content, campaigns, customers, segments, offers, insights] =
      await Promise.all([
        mongoModels.users.findOne({ id: userId }).lean<StoredDocument>().exec(),
        mongoModels.businesses.findOne({ userId }).lean<StoredDocument>().exec(),
        mongoModels.products.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.content.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.campaigns.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.customers.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.segments.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.offers.find({ userId }).lean<StoredDocument[]>().exec(),
        mongoModels.insights.find({ userId }).lean<StoredDocument[]>().exec(),
      ]);
    const user = fromMongo<StoredUser>(userDoc);
    const business = fromMongo<BusinessProfile>(businessDoc);
    if (!user || !business) return null;
    return {
      user: sanitizeUser(user),
      business,
      products: fromMongoList<Product>(products),
      content: fromMongoList<ContentAsset>(content),
      campaigns: fromMongoList<Campaign>(campaigns),
      customers: fromMongoList<Customer>(customers),
      segments: fromMongoList<CustomerSegment>(segments),
      offers: fromMongoList<Offer>(offers),
      insights: fromMongoList<AIInsight>(insights),
    };
  }

  const db = ensureStore();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;

  const business = db.businesses.find((b) => b.userId === userId);
  return {
    user: sanitizeUser(user),
    business: business!,
    products: db.products.filter((p) => p.userId === userId),
    content: db.content.filter((c) => c.userId === userId),
    campaigns: db.campaigns.filter((c) => c.userId === userId),
    customers: db.customers.filter((c) => c.userId === userId),
    segments: db.segments.filter((s) => s.userId === userId),
    offers: db.offers.filter((o) => o.userId === userId),
    insights: db.insights.filter((i) => i.userId === userId),
  };
}

export async function updateBusinessProfile(userId: string, patch: Partial<BusinessProfile>): Promise<BusinessProfile> {
  if (mongoEnabled) {
    const updated = await mongoModels.businesses
      .findOneAndUpdate(
        { userId },
        { $set: { ...patch, userId, updatedAt: new Date().toISOString() } },
        { new: true, runValidators: true },
      )
      .lean<StoredDocument>()
      .exec();
    const business = fromMongo<BusinessProfile>(updated);
    if (!business) throw new Error('Business profile not found');
    return business;
  }
  const db = ensureStore();
  const idx = db.businesses.findIndex((b) => b.userId === userId);
  if (idx === -1) throw new Error('Business profile not found');
  const updated: BusinessProfile = {
    ...db.businesses[idx],
    ...patch,
    id: db.businesses[idx].id,
    userId,
    updatedAt: new Date().toISOString(),
  };
  db.businesses[idx] = updated;
  await writeStore(db);
  return updated;
}

export async function addProduct(userId: string, input: Omit<Product, 'id' | 'userId' | 'createdAt'>): Promise<Product> {
  const product: Product = {
    ...input,
    id: `prod_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  if (mongoEnabled) {
    await insertMongoRecord('products', product);
    return product;
  }
  const db = ensureStore();
  db.products.unshift(product);
  await writeStore(db);
  return product;
}

export async function updateProduct(userId: string, id: string, patch: Partial<Product>): Promise<Product> {
  if (mongoEnabled) {
    return updateOwnedMongoRecord('products', userId, id, patch, 'Product not found');
  }
  const db = ensureStore();
  const idx = db.products.findIndex((p) => p.id === id && p.userId === userId);
  if (idx === -1) throw new Error('Product not found');
  db.products[idx] = { ...db.products[idx], ...patch, id, userId };
  await writeStore(db);
  return db.products[idx];
}

export async function deleteProduct(userId: string, id: string): Promise<void> {
  if (mongoEnabled) {
    await deleteOwnedMongoRecord('products', userId, id);
    return;
  }
  const db = ensureStore();
  db.products = db.products.filter((p) => !(p.id === id && p.userId === userId));
  await writeStore(db);
}

export async function addContentAsset(userId: string, asset: Omit<ContentAsset, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<ContentAsset> {
  const now = new Date().toISOString();
  const item: ContentAsset = {
    ...asset,
    id: `cnt_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: now,
    updatedAt: now,
  };
  if (mongoEnabled) {
    await insertMongoRecord('content', item);
    return item;
  }
  const db = ensureStore();
  db.content.unshift(item);
  await writeStore(db);
  return item;
}

export async function updateContentAsset(userId: string, id: string, patch: Partial<ContentAsset>): Promise<ContentAsset> {
  if (mongoEnabled) {
    return updateOwnedMongoRecord('content', userId, id, {
      ...patch,
      updatedAt: new Date().toISOString(),
    }, 'Content asset not found');
  }
  const db = ensureStore();
  const idx = db.content.findIndex((c) => c.id === id && c.userId === userId);
  if (idx === -1) throw new Error('Content asset not found');
  db.content[idx] = {
    ...db.content[idx],
    ...patch,
    id,
    userId,
    updatedAt: new Date().toISOString(),
  };
  await writeStore(db);
  return db.content[idx];
}

export async function deleteContentAsset(userId: string, id: string): Promise<void> {
  if (mongoEnabled) {
    await deleteOwnedMongoRecord('content', userId, id);
    return;
  }
  const db = ensureStore();
  db.content = db.content.filter((c) => !(c.id === id && c.userId === userId));
  await writeStore(db);
}

export async function addCampaign(userId: string, input: Omit<Campaign, 'id' | 'userId' | 'createdAt'>): Promise<Campaign> {
  const campaign: Campaign = {
    ...input,
    id: `cmp_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  if (mongoEnabled) {
    await insertMongoRecord('campaigns', campaign);
    return campaign;
  }
  const db = ensureStore();
  db.campaigns.unshift(campaign);
  await writeStore(db);
  return campaign;
}

export async function updateCampaign(userId: string, id: string, patch: Partial<Campaign>): Promise<Campaign> {
  if (mongoEnabled) {
    return updateOwnedMongoRecord('campaigns', userId, id, patch, 'Campaign not found');
  }
  const db = ensureStore();
  const idx = db.campaigns.findIndex((c) => c.id === id && c.userId === userId);
  if (idx === -1) throw new Error('Campaign not found');
  db.campaigns[idx] = { ...db.campaigns[idx], ...patch, id, userId };
  await writeStore(db);
  return db.campaigns[idx];
}

export async function deleteCampaign(userId: string, id: string): Promise<void> {
  if (mongoEnabled) {
    await deleteOwnedMongoRecord('campaigns', userId, id);
    await mongoModels.campaignMetrics.deleteMany({ userId, campaignId: id });
    return;
  }
  const db = ensureStore();
  db.campaigns = db.campaigns.filter((c) => !(c.id === id && c.userId === userId));
  await writeStore(db);
}

export async function addCustomer(userId: string, input: Omit<Customer, 'id' | 'userId'>): Promise<Customer> {
  const customer: Customer = {
    ...input,
    id: `cust_${crypto.randomBytes(5).toString('hex')}`,
    userId,
  };
  if (mongoEnabled) {
    await insertMongoRecord('customers', customer);
    return customer;
  }
  const db = ensureStore();
  db.customers.unshift(customer);
  await writeStore(db);
  return customer;
}

export async function deleteCustomer(userId: string, id: string): Promise<void> {
  if (mongoEnabled) {
    await deleteOwnedMongoRecord('customers', userId, id);
    return;
  }
  const db = ensureStore();
  db.customers = db.customers.filter((c) => !(c.id === id && c.userId === userId));
  await writeStore(db);
}

export async function replaceSegments(userId: string, nextSegments: Array<Omit<CustomerSegment, 'id' | 'userId' | 'updatedAt'>>): Promise<CustomerSegment[]> {
  const now = new Date().toISOString();
  const formatted: CustomerSegment[] = nextSegments.map((seg) => ({
    ...seg,
    id: `seg_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    updatedAt: now,
  }));
  if (mongoEnabled) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await mongoModels.segments.deleteMany({ userId }, { session });
        if (formatted.length > 0) {
          await mongoModels.segments.insertMany(
            formatted.map((segment) => mongoDocument(segment)),
            { session },
          );
        }
      });
    } finally {
      await session.endSession();
    }
    return formatted;
  }
  const db = ensureStore();
  db.segments = [...db.segments.filter((s) => s.userId !== userId), ...formatted];
  await writeStore(db);
  return formatted;
}

export async function addOffer(userId: string, input: Omit<Offer, 'id' | 'userId' | 'createdAt'>): Promise<Offer> {
  const offer: Offer = {
    ...input,
    id: `off_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  if (mongoEnabled) {
    await insertMongoRecord('offers', offer);
    return offer;
  }
  const db = ensureStore();
  db.offers.unshift(offer);
  await writeStore(db);
  return offer;
}

export async function updateOffer(userId: string, id: string, patch: Partial<Offer>): Promise<Offer> {
  if (mongoEnabled) {
    return updateOwnedMongoRecord('offers', userId, id, patch, 'Offer not found');
  }
  const db = ensureStore();
  const idx = db.offers.findIndex((o) => o.id === id && o.userId === userId);
  if (idx === -1) throw new Error('Offer not found');
  db.offers[idx] = { ...db.offers[idx], ...patch, id, userId };
  await writeStore(db);
  return db.offers[idx];
}

export async function deleteOffer(userId: string, id: string): Promise<void> {
  if (mongoEnabled) {
    await deleteOwnedMongoRecord('offers', userId, id);
    return;
  }
  const db = ensureStore();
  db.offers = db.offers.filter((o) => !(o.id === id && o.userId === userId));
  await writeStore(db);
}

export async function prependInsights(userId: string, items: Array<Omit<AIInsight, 'id' | 'userId' | 'createdAt'>>): Promise<AIInsight[]> {
  const now = new Date().toISOString();
  const created: AIInsight[] = items.map((item) => ({
    ...item,
    id: `ins_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: now,
  }));
  if (mongoEnabled) {
    if (created.length > 0) {
      await mongoModels.insights.insertMany(created.map((item) => mongoDocument(item)));
    }
    return created;
  }
  const db = ensureStore();
  db.insights = [...created, ...db.insights];
  await writeStore(db);
  return created;
}

export async function updateInsight(userId: string, id: string, patch: Partial<AIInsight>): Promise<AIInsight> {
  if (mongoEnabled) {
    return updateOwnedMongoRecord('insights', userId, id, patch, 'Insight not found');
  }
  const db = ensureStore();
  const idx = db.insights.findIndex((i) => i.id === id && i.userId === userId);
  if (idx === -1) throw new Error('Insight not found');
  db.insights[idx] = { ...db.insights[idx], ...patch, id, userId };
  await writeStore(db);
  return db.insights[idx];
}

export async function addWaitlistLead(email: string, businessName: string): Promise<WaitlistLead> {
  const lead: WaitlistLead = {
    id: `lead_${crypto.randomBytes(5).toString('hex')}`,
    email: email.trim().toLowerCase(),
    businessName: businessName.trim(),
    createdAt: new Date().toISOString(),
  };
  if (mongoEnabled) {
    await insertMongoRecord('leads', lead);
    return lead;
  }
  const db = ensureStore();
  db.leads.push(lead);
  await writeStore(db);
  return lead;
}

export async function addCampaignMetric(
  userId: string,
  campaignId: string,
  input: Omit<CampaignMetric, 'id' | 'userId' | 'campaignId' | 'recordedAt'>,
): Promise<CampaignMetric> {
  const metric: CampaignMetric = {
    ...input,
    id: `metric_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    campaignId,
    recordedAt: new Date().toISOString(),
  };
  if (mongoEnabled) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const campaign = await mongoModels.campaigns.findOneAndUpdate(
          { id: campaignId, userId },
          {
            $inc: {
              spent: metric.spend,
              attributedRevenue: metric.revenue,
              conversions: metric.conversions,
            },
          },
          { new: true, session },
        );
        if (!campaign) throw new Error('Campaign not found.');
        await mongoModels.campaignMetrics.insertMany([mongoDocument(metric)], { session });
      });
    } finally {
      await session.endSession();
    }
    return metric;
  }
  const db = ensureStore();
  const campaign = db.campaigns.find(
    (entry) => entry.id === campaignId && entry.userId === userId,
  );
  if (!campaign) throw new Error('Campaign not found.');
  campaign.spent += metric.spend;
  campaign.attributedRevenue += metric.revenue;
  campaign.conversions += metric.conversions;
  db.campaignMetrics.unshift(metric);
  await writeStore(db);
  return metric;
}

export async function getCampaignPerformanceSummary(
  userId: string,
): Promise<CampaignPerformanceSummary[]> {
  const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
  let metrics: CampaignMetric[];
  if (mongoEnabled) {
    const records = await mongoModels.campaignMetrics
      .find({ userId, recordedAt: { $gte: cutoff } })
      .lean<StoredDocument[]>()
      .exec();
    metrics = fromMongoList<CampaignMetric>(records);
  } else {
    metrics = ensureStore().campaignMetrics.filter(
      (metric) => metric.userId === userId && metric.recordedAt >= cutoff,
    );
  }

  const summaries = new Map<string, CampaignPerformanceSummary>();
  for (const metric of metrics) {
    const key = `${metric.campaignId}\u0000${metric.channel}\u0000${metric.source}`;
    const summary = summaries.get(key) ?? {
      campaignId: metric.campaignId,
      channel: metric.channel,
      source: metric.source,
      impressions: 0,
      clicks: 0,
      sessions: 0,
      conversions: 0,
      spend: 0,
      revenue: 0,
    };
    summary.impressions += metric.impressions;
    summary.clicks += metric.clicks;
    summary.sessions += metric.sessions;
    summary.conversions += metric.conversions;
    summary.spend += metric.spend;
    summary.revenue += metric.revenue;
    summaries.set(key, summary);
  }
  return [...summaries.values()];
}

export async function computeAnalytics(
  userId: string,
  timeframe: '7D' | '30D' | '90D',
): Promise<AnalyticsPayload> {
  const durationDays = timeframe === '7D' ? 7 : timeframe === '30D' ? 30 : 90;
  const cutoff = new Date(Date.now() - durationDays * 86400000).toISOString();
  let metrics: CampaignMetric[];
  let activeCustomers: number;
  if (mongoEnabled) {
    const [metricDocs, customerCount] = await Promise.all([
      mongoModels.campaignMetrics
        .find({ userId, recordedAt: { $gte: cutoff } })
        .sort({ recordedAt: 1 })
        .lean<StoredDocument[]>()
        .exec(),
      mongoModels.customers.countDocuments({
        userId,
        lastPurchaseDate: { $gte: cutoff.slice(0, 10) },
      }),
    ]);
    metrics = fromMongoList<CampaignMetric>(metricDocs);
    activeCustomers = customerCount;
  } else {
    const db = ensureStore();
    metrics = db.campaignMetrics.filter(
      (metric) => metric.userId === userId && metric.recordedAt >= cutoff,
    );
    activeCustomers = db.customers.filter(
      (customer) =>
        customer.userId === userId && customer.lastPurchaseDate >= cutoff.slice(0, 10),
    ).length;
  }
  const sum = (key: 'impressions' | 'clicks' | 'sessions' | 'conversions' | 'spend' | 'revenue') =>
    metrics.reduce((total, metric) => total + metric[key], 0);

  const impressions = sum('impressions');
  const clicks = sum('clicks');
  const sessions = sum('sessions');
  const conversions = sum('conversions');
  const spend = sum('spend');
  const revenue = sum('revenue');
  const dataSource: AnalyticsPayload['dataSource'] =
    metrics.length === 0
      ? 'none'
      : metrics.every((metric) => metric.source === 'sample')
        ? 'sample'
        : metrics.some((metric) => metric.source === 'sample')
          ? 'mixed'
          : 'recorded';

  const byDate = new Map<string, AnalyticsPayload['series'][number]>();
  const byChannel = new Map<string, AnalyticsPayload['channels'][number]>();
  for (const metric of metrics) {
    const date = metric.recordedAt.slice(0, 10);
    const day = byDate.get(date) ?? { label: date, revenue: 0, spend: 0, leads: 0, conversions: 0 };
    day.revenue += metric.revenue;
    day.spend += metric.spend;
    day.leads += metric.sessions;
    day.conversions += metric.conversions;
    byDate.set(date, day);

    const channel = byChannel.get(metric.channel) ?? {
      channel: metric.channel,
      sessions: 0,
      conversions: 0,
      spend: 0,
      revenue: 0,
      roas: 0,
    };
    channel.sessions += metric.sessions;
    channel.conversions += metric.conversions;
    channel.spend += metric.spend;
    channel.revenue += metric.revenue;
    byChannel.set(metric.channel, channel);
  }

  const channels = [...byChannel.values()].map((channel) => ({
    ...channel,
    roas: channel.spend > 0 ? Number((channel.revenue / channel.spend).toFixed(2)) : 0,
  }));
  const funnel = impressions > 0
    ? [
        { stage: 'Impressions', count: impressions, rate: 100 },
        { stage: 'Clicks', count: clicks, rate: Number(((clicks / impressions) * 100).toFixed(1)) },
        { stage: 'Sessions', count: sessions, rate: Number(((sessions / impressions) * 100).toFixed(1)) },
        { stage: 'Conversions', count: conversions, rate: Number(((conversions / impressions) * 100).toFixed(1)) },
      ]
    : [];

  return {
    timeframe,
    dataSource,
    hasPerformanceData: metrics.length > 0,
    totals: {
      revenue,
      spend,
      roas: spend > 0 ? Number((revenue / spend).toFixed(2)) : 0,
      conversionRate: sessions > 0 ? Number(((conversions / sessions) * 100).toFixed(2)) : 0,
      avgOrderValue: conversions > 0 ? Math.round(revenue / conversions) : 0,
      activeCustomers,
      impressions,
      clicks,
      conversions,
    },
    series: [...byDate.values()].sort((a, b) => a.label.localeCompare(b.label)),
    channels,
    funnel,
  };
}
