import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CartItem,
  ContactInquiry,
  DiscountCode,
  Order,
  Product,
  ReturnRequest,
  SampleReview,
  SavedAddress,
  SavedPaymentMethod,
  StoreSettings,
  UserAccount,
  WhatsAppLog,
} from '../src/types.ts';
import {
  INITIAL_DISCOUNT_CODES,
  INITIAL_PRODUCTS,
  INITIAL_SAMPLE_REVIEWS,
  INITIAL_SEED_ORDERS,
  INITIAL_SETTINGS,
} from '../src/data/catalog.ts';

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  consentAccepted?: boolean;
  consentTimestamp?: string;
  marketingOptIn?: boolean;
  marketingOptInAt?: string;
  savedAddresses: SavedAddress[];
  savedPaymentMethods: SavedPaymentMethod[];
  savedCart: CartItem[];
  savedWishlist: string[];
  createdAt: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function toPublicUser(user: StoredUser): UserAccount {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    consentAccepted: user.consentAccepted,
    consentTimestamp: user.consentTimestamp,
    marketingOptIn: user.marketingOptIn,
    marketingOptInAt: user.marketingOptInAt,
    savedAddresses: user.savedAddresses,
    savedPaymentMethods: user.savedPaymentMethods,
    savedCart: user.savedCart,
    savedWishlist: user.savedWishlist,
    createdAt: user.createdAt,
  };
}

export interface StoreDatabase {
  nextOrderSeq: number;
  settings: StoreSettings;
  products: Product[];
  discountCodes: DiscountCode[];
  orders: Order[];
  users: StoredUser[];
  whatsappLogs: WhatsAppLog[];
  returnRequests: ReturnRequest[];
  contactInquiries: ContactInquiry[];
  newsletterSubscribers: NewsletterSubscriber[];
  sampleReviews: SampleReview[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'store.json');

function createInitialDatabase(): StoreDatabase {
  const onlineGatewayConfigured = Boolean(
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET && process.env.PAYMENT_GATEWAY_PROVIDER
  );

  return {
    nextOrderSeq: 1004,
    settings: {
      ...INITIAL_SETTINGS,
      whatsappBusinessNumber:
        process.env.WHATSAPP_BUSINESS_NUMBER || INITIAL_SETTINGS.whatsappBusinessNumber,
      onlineGatewayConfigured,
      onlineGatewayProvider: process.env.PAYMENT_GATEWAY_PROVIDER || '',
    },
    products: structuredClone(INITIAL_PRODUCTS),
    discountCodes: structuredClone(INITIAL_DISCOUNT_CODES),
    orders: structuredClone(INITIAL_SEED_ORDERS),
    users: [
      {
        id: 'user-demo-ayesha',
        fullName: 'Ayesha Siddiqui',
        email: 'ayesha@example.pk',
        phone: '03004412890',
        passwordHash: hashPassword('Treasure2026!'),
        savedAddresses: [
          {
            id: 'addr-demo-1',
            label: 'Home — DHA Phase 5',
            fullName: 'Ayesha Siddiqui',
            phone: '03004412890',
            whatsapp: '03004412890',
            address: 'House 14-B, Street 6, DHA Phase 5',
            city: 'Lahore',
            province: 'Punjab',
            postalCode: '54792',
            isDefault: true,
          },
        ],
        savedPaymentMethods: [
          {
            id: 'pm-demo-1',
            method: 'jazzcash',
            label: 'Personal JazzCash',
            accountName: 'Ayesha Siddiqui',
            accountIdentifier: '0300-4412890',
            isDefault: true,
          },
          {
            id: 'pm-demo-2',
            method: 'cod',
            label: 'Cash on Delivery',
            isDefault: false,
          },
        ],
        savedCart: [],
        savedWishlist: ['prod-lapis-bracelet'],
        createdAt: '2026-10-01T10:00:00Z',
      },
    ],
    whatsappLogs: [],
    returnRequests: [],
    contactInquiries: [],
    newsletterSubscribers: [],
    sampleReviews: structuredClone(INITIAL_SAMPLE_REVIEWS),
  };
}

let cachedDb: StoreDatabase | null = null;

export function getDb(): StoreDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    cachedDb = initial;
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    cachedDb = JSON.parse(raw) as StoreDatabase;
    const initial = createInitialDatabase();
    let migrated = false;

    if (!Array.isArray(cachedDb.users)) {
      cachedDb.users = initial.users;
      migrated = true;
    }

    // Refresh seeded product galleries cleanly to remove any legacy shared crafting/hero placeholders
    const LEGACY_SHARED_ASSETS = [
      'editorial_brand_craft_1794915710938.jpg',
      'hero_gemstone_atelier_1794915707350.jpg',
      'jewellery_gift_box_detail_1794999409097.jpg',
    ];
    for (const prod of cachedDb.products) {
      const seedMatch = initial.products.find((sp) => sp.id === prod.id);
      if (seedMatch) {
        const hasLegacyShared =
          Array.isArray(prod.images) &&
          prod.images.some((img) => LEGACY_SHARED_ASSETS.some((legacy) => img.includes(legacy)));
        if (prod.isDemoSample && (!Array.isArray(prod.images) || prod.images.length < 2 || hasLegacyShared)) {
          prod.images = seedMatch.images;
          prod.description = seedMatch.description;
          prod.sizes = seedMatch.sizes;
          migrated = true;
        }
        if (!prod.sizeGuide && seedMatch.sizeGuide) {
          prod.sizeGuide = seedMatch.sizeGuide;
          migrated = true;
        }
        if (!prod.usageAndMeaning && seedMatch.usageAndMeaning) {
          prod.usageAndMeaning = seedMatch.usageAndMeaning;
          migrated = true;
        }
      }
    }

    // Append any newly expanded catalog products missing from persisted store.json
    const existingIds = new Set(cachedDb.products.map((p) => p.id));
    for (const seedProd of initial.products) {
      if (!existingIds.has(seedProd.id)) {
        cachedDb.products.push(seedProd);
        migrated = true;
      }
    }

    // Ensure PAYPAK50 discount code is available
    if (!cachedDb.discountCodes.some((c) => c.code === 'PAYPAK50')) {
      const paypakSeed = initial.discountCodes.find((c) => c.code === 'PAYPAK50');
      if (paypakSeed) {
        cachedDb.discountCodes.unshift(paypakSeed);
        migrated = true;
      }
    }

    if (migrated) {
      saveDb(cachedDb);
    }

    // Ensure onlineGatewayConfigured reflects runtime env vars
    cachedDb.settings.onlineGatewayConfigured = Boolean(
      process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET && process.env.PAYMENT_GATEWAY_PROVIDER
    );
    cachedDb.settings.onlineGatewayProvider = process.env.PAYMENT_GATEWAY_PROVIDER || '';
    return cachedDb;
  } catch {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    cachedDb = initial;
    return cachedDb;
  }
}

export function saveDb(db: StoreDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = db;
}
