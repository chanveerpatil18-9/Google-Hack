import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AIInsight,
  AnalyticsPayload,
  BusinessProfile,
  Campaign,
  ContentAsset,
  Customer,
  CustomerSegment,
  Offer,
  Product,
  UserAccount,
} from '../src/types.ts';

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

interface DatabaseSchema {
  users: StoredUser[];
  businesses: BusinessProfile[];
  products: Product[];
  content: ContentAsset[];
  campaigns: Campaign[];
  customers: Customer[];
  segments: CustomerSegment[];
  offers: Offer[];
  insights: AIInsight[];
  leads: WaitlistLead[];
}

const DATA_DIR = path.resolve(process.env.DATA_DIR?.trim() || path.join(process.cwd(), '.data'));
const DATA_FILE = path.join(DATA_DIR, 'marketmate.json');

let cachedStore: DatabaseSchema | null = null;

export function resetStoreCache(): void {
  cachedStore = null;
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
  cachedStore = JSON.parse(raw) as DatabaseSchema;
  return cachedStore;
}

function writeStore(data: DatabaseSchema): void {
  cachedStore = data;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DATA_FILE);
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

export function findUserByEmail(email: string): StoredUser | undefined {
  const db = ensureStore();
  return db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

export function findUserById(id: string): StoredUser | undefined {
  const db = ensureStore();
  return db.users.find((u) => u.id === id);
}

export function createUserAccount(input: {
  name: string;
  email: string;
  password: string;
  businessName?: string;
  industry?: string;
}): { user: UserAccount; business: BusinessProfile } {
  const db = ensureStore();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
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

  db.users.push(newUser);
  db.businesses.push(newBusiness);
  db.products.push(starterProduct);
  writeStore(db);

  return { user: sanitizeUser(newUser), business: newBusiness };
}

export function getWorkspaceForUser(userId: string) {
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

export function updateBusinessProfile(userId: string, patch: Partial<BusinessProfile>): BusinessProfile {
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
  writeStore(db);
  return updated;
}

export function addProduct(userId: string, input: Omit<Product, 'id' | 'userId' | 'createdAt'>): Product {
  const db = ensureStore();
  const product: Product = {
    ...input,
    id: `prod_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  writeStore(db);
  return product;
}

export function updateProduct(userId: string, id: string, patch: Partial<Product>): Product {
  const db = ensureStore();
  const idx = db.products.findIndex((p) => p.id === id && p.userId === userId);
  if (idx === -1) throw new Error('Product not found');
  db.products[idx] = { ...db.products[idx], ...patch, id, userId };
  writeStore(db);
  return db.products[idx];
}

export function deleteProduct(userId: string, id: string): void {
  const db = ensureStore();
  db.products = db.products.filter((p) => !(p.id === id && p.userId === userId));
  writeStore(db);
}

export function addContentAsset(userId: string, asset: Omit<ContentAsset, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): ContentAsset {
  const db = ensureStore();
  const now = new Date().toISOString();
  const item: ContentAsset = {
    ...asset,
    id: `cnt_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: now,
    updatedAt: now,
  };
  db.content.unshift(item);
  writeStore(db);
  return item;
}

export function updateContentAsset(userId: string, id: string, patch: Partial<ContentAsset>): ContentAsset {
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
  writeStore(db);
  return db.content[idx];
}

export function deleteContentAsset(userId: string, id: string): void {
  const db = ensureStore();
  db.content = db.content.filter((c) => !(c.id === id && c.userId === userId));
  writeStore(db);
}

export function addCampaign(userId: string, input: Omit<Campaign, 'id' | 'userId' | 'createdAt'>): Campaign {
  const db = ensureStore();
  const campaign: Campaign = {
    ...input,
    id: `cmp_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  db.campaigns.unshift(campaign);
  writeStore(db);
  return campaign;
}

export function updateCampaign(userId: string, id: string, patch: Partial<Campaign>): Campaign {
  const db = ensureStore();
  const idx = db.campaigns.findIndex((c) => c.id === id && c.userId === userId);
  if (idx === -1) throw new Error('Campaign not found');
  db.campaigns[idx] = { ...db.campaigns[idx], ...patch, id, userId };
  writeStore(db);
  return db.campaigns[idx];
}

export function deleteCampaign(userId: string, id: string): void {
  const db = ensureStore();
  db.campaigns = db.campaigns.filter((c) => !(c.id === id && c.userId === userId));
  writeStore(db);
}

export function addCustomer(userId: string, input: Omit<Customer, 'id' | 'userId'>): Customer {
  const db = ensureStore();
  const customer: Customer = {
    ...input,
    id: `cust_${crypto.randomBytes(5).toString('hex')}`,
    userId,
  };
  db.customers.unshift(customer);
  writeStore(db);
  return customer;
}

export function deleteCustomer(userId: string, id: string): void {
  const db = ensureStore();
  db.customers = db.customers.filter((c) => !(c.id === id && c.userId === userId));
  writeStore(db);
}

export function replaceSegments(userId: string, nextSegments: Array<Omit<CustomerSegment, 'id' | 'userId' | 'updatedAt'>>): CustomerSegment[] {
  const db = ensureStore();
  const now = new Date().toISOString();
  const formatted: CustomerSegment[] = nextSegments.map((seg) => ({
    ...seg,
    id: `seg_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    updatedAt: now,
  }));
  db.segments = [...db.segments.filter((s) => s.userId !== userId), ...formatted];
  writeStore(db);
  return formatted;
}

export function addOffer(userId: string, input: Omit<Offer, 'id' | 'userId' | 'createdAt'>): Offer {
  const db = ensureStore();
  const offer: Offer = {
    ...input,
    id: `off_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: new Date().toISOString(),
  };
  db.offers.unshift(offer);
  writeStore(db);
  return offer;
}

export function updateOffer(userId: string, id: string, patch: Partial<Offer>): Offer {
  const db = ensureStore();
  const idx = db.offers.findIndex((o) => o.id === id && o.userId === userId);
  if (idx === -1) throw new Error('Offer not found');
  db.offers[idx] = { ...db.offers[idx], ...patch, id, userId };
  writeStore(db);
  return db.offers[idx];
}

export function deleteOffer(userId: string, id: string): void {
  const db = ensureStore();
  db.offers = db.offers.filter((o) => !(o.id === id && o.userId === userId));
  writeStore(db);
}

export function prependInsights(userId: string, items: Array<Omit<AIInsight, 'id' | 'userId' | 'createdAt'>>): AIInsight[] {
  const db = ensureStore();
  const now = new Date().toISOString();
  const created: AIInsight[] = items.map((item) => ({
    ...item,
    id: `ins_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    createdAt: now,
  }));
  db.insights = [...created, ...db.insights];
  writeStore(db);
  return created;
}

export function updateInsight(userId: string, id: string, patch: Partial<AIInsight>): AIInsight {
  const db = ensureStore();
  const idx = db.insights.findIndex((i) => i.id === id && i.userId === userId);
  if (idx === -1) throw new Error('Insight not found');
  db.insights[idx] = { ...db.insights[idx], ...patch, id, userId };
  writeStore(db);
  return db.insights[idx];
}

export function addWaitlistLead(email: string, businessName: string): WaitlistLead {
  const db = ensureStore();
  const lead: WaitlistLead = {
    id: `lead_${crypto.randomBytes(5).toString('hex')}`,
    email: email.trim().toLowerCase(),
    businessName: businessName.trim(),
    createdAt: new Date().toISOString(),
  };
  db.leads.push(lead);
  writeStore(db);
  return lead;
}

export function computeAnalytics(userId: string, timeframe: '7D' | '30D' | '90D'): AnalyticsPayload {
  const db = ensureStore();
  const campaigns = db.campaigns.filter((c) => c.userId === userId);
  const customers = db.customers.filter((c) => c.userId === userId);

  const totalCampaignRevenue = campaigns.reduce((sum, c) => sum + c.attributedRevenue, 0);
  const totalCampaignSpend = campaigns.reduce((sum, c) => sum + c.spent, 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);

  const baseRevenue = totalCampaignRevenue > 0 ? totalCampaignRevenue : 12400;
  const baseSpend = totalCampaignSpend > 0 ? totalCampaignSpend : 3200;
  const multiplier = timeframe === '7D' ? 0.28 : timeframe === '30D' ? 1 : 2.65;

  const revenue = Math.round(baseRevenue * multiplier);
  const spend = Math.round(baseSpend * multiplier);
  const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

  const totalOrders = customers.reduce((s, c) => s + c.ordersCount, 0) || 12;
  const totalLtv = customers.reduce((s, c) => s + c.lifetimeValue, 0) || 2400;
  const avgOrderValue = Math.round(totalLtv / totalOrders);

  const labels =
    timeframe === '7D'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : timeframe === '30D'
      ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6']
      : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const weights =
    timeframe === '7D'
      ? [0.11, 0.13, 0.12, 0.15, 0.18, 0.17, 0.14]
      : [0.12, 0.15, 0.14, 0.19, 0.18, 0.22];

  const series = labels.map((label, idx) => {
    const w = weights[idx] ?? 0.15;
    const rev = Math.round(revenue * w);
    const sp = Math.round(spend * (w * 0.96 + 0.008));
    const conv = Math.max(4, Math.round((totalConversions || 80) * multiplier * w));
    return {
      label,
      revenue: rev,
      spend: sp,
      leads: conv * 5,
      conversions: conv,
    };
  });

  const channels = [
    {
      channel: 'Email Newsletter',
      sessions: Math.round(4200 * multiplier),
      conversions: Math.round(118 * multiplier),
      spend: Math.round(spend * 0.18),
      revenue: Math.round(revenue * 0.42),
      roas: spend > 0 ? Number(((revenue * 0.42) / (spend * 0.18)).toFixed(2)) : 0,
    },
    {
      channel: 'Instagram Organic & Paid',
      sessions: Math.round(7800 * multiplier),
      conversions: Math.round(86 * multiplier),
      spend: Math.round(spend * 0.44),
      revenue: Math.round(revenue * 0.34),
      roas: spend > 0 ? Number(((revenue * 0.34) / (spend * 0.44)).toFixed(2)) : 0,
    },
    {
      channel: 'Paid Search',
      sessions: Math.round(2900 * multiplier),
      conversions: Math.round(49 * multiplier),
      spend: Math.round(spend * 0.28),
      revenue: Math.round(revenue * 0.17),
      roas: spend > 0 ? Number(((revenue * 0.17) / (spend * 0.28)).toFixed(2)) : 0,
    },
    {
      channel: 'LinkedIn & Direct',
      sessions: Math.round(1650 * multiplier),
      conversions: Math.round(22 * multiplier),
      spend: Math.round(spend * 0.10),
      revenue: Math.round(revenue * 0.07),
      roas: spend > 0 ? Number(((revenue * 0.07) / (spend * 0.10)).toFixed(2)) : 0,
    },
  ];

  const totalSessions = channels.reduce((s, c) => s + c.sessions, 0);
  const totalChannelConv = channels.reduce((s, c) => s + c.conversions, 0);

  return {
    timeframe,
    totals: {
      revenue,
      spend,
      roas,
      conversionRate: Number(((totalChannelConv / Math.max(totalSessions, 1)) * 100).toFixed(2)),
      avgOrderValue,
      activeCustomers: Math.max(customers.length, 405),
    },
    series,
    channels,
    funnel: [
      { stage: 'Campaign Reach', count: Math.round(totalSessions * 3.4), rate: 100 },
      { stage: 'Site Sessions', count: totalSessions, rate: 29.4 },
      { stage: 'Product Engaged', count: Math.round(totalSessions * 0.34), rate: 34.0 },
      { stage: 'Orders Completed', count: totalChannelConv, rate: Number(((totalChannelConv / Math.max(totalSessions, 1)) * 100).toFixed(1)) },
    ],
  };
}
