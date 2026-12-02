import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  CartItem,
  CustomerInfo,
  DiscountCode,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  SavedAddress,
  SavedPaymentMethod,
} from './src/types.ts';
import {
  getDb,
  hashPassword,
  saveDb,
  toPublicUser,
  verifyPassword,
  type StoredUser,
} from './server/store.ts';
import { dispatchWhatsAppNotification } from './server/whatsapp.ts';
import {
  handleChatRequest,
  handleOrderLookupRequest,
  recommendProductsFromStore,
} from './server/assistant.ts';
import {
  deleteLocalUploadByUrl,
  ensureUploadDirs,
  getUploadLimits,
  isCloudinaryConfigured,
  validateAndStoreMedia,
  type MediaKind,
} from './server/mediaStorage.ts';

const PORT = 3000;
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ash-treasures-admin-2026';
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET ||
  crypto.createHash('sha256').update(`ash-treasures-${ADMIN_PASSWORD}`).digest('hex');

function signAdminToken(expiresAt: number): string {
  const payload = `admin:${expiresAt}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

function verifyAdminToken(token?: string): boolean {
  if (!token) return false;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 3 || parts[0] !== 'admin') return false;
    const expiresAt = Number(parts[1]);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${parts[0]}:${parts[1]}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(parts[2]), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  if (!verifyAdminToken(bearerToken)) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to the store admin dashboard.' });
    return;
  }
  next();
}

function signUserToken(userId: string, expiresAt: number): string {
  const payload = `user:${userId}:${expiresAt}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

function verifyUserToken(token?: string): string | null {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 4 || parts[0] !== 'user') return null;
    const userId = parts[1];
    const expiresAt = Number(parts[2]);
    if (!userId || !Number.isFinite(expiresAt) || Date.now() > expiresAt) return null;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${parts[0]}:${parts[1]}:${parts[2]}`)
      .digest('hex');
    if (
      parts[3].length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(parts[3]), Buffer.from(expectedSig))
    ) {
      return null;
    }
    return userId;
  } catch {
    return null;
  }
}

function extractUserId(req: Request): string | null {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  return verifyUserToken(bearerToken);
}

interface AuthedRequest extends Request {
  userId?: string;
}

function requireUser(req: AuthedRequest, res: Response, next: NextFunction): void {
  const userId = extractUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Please sign in to access your account.' });
    return;
  }
  req.userId = userId;
  next();
}

function mergeCartItems(existing: CartItem[], incoming: CartItem[]): CartItem[] {
  const merged = [...existing];
  for (const item of incoming) {
    if (!item || !item.productId) continue;
    const idx = merged.findIndex(
      (m) =>
        m.productId === item.productId &&
        m.selectedSize === item.selectedSize &&
        m.selectedColor === item.selectedColor
    );
    if (idx > -1) {
      merged[idx] = {
        ...merged[idx],
        quantity: Math.min(25, Math.max(merged[idx].quantity, item.quantity)),
      };
    } else {
      merged.push({ ...item, quantity: Math.max(1, Math.min(25, item.quantity || 1)) });
    }
  }
  return merged;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function computeDiscount(subtotal: number, coupon?: DiscountCode): number {
  if (!coupon || !coupon.active) return 0;
  if (subtotal < coupon.minOrderAmount) return 0;
  if (coupon.type === 'percentage') {
    return Math.min(subtotal, Math.round((subtotal * coupon.value) / 100));
  }
  return Math.min(subtotal, coupon.value);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  ensureUploadDirs();
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  // Public bootstrap data
  app.get('/api/bootstrap', (_req, res) => {
    const db = getDb();
    res.json({
      settings: db.settings,
      products: db.products,
      sampleReviews: db.sampleReviews,
      activeCouponsCount: db.discountCodes.filter((c) => c.active).length,
    });
  });

  app.get('/api/products', (req, res) => {
    const db = getDb();
    const { category, gemstone, collection, q } = req.query;
    let items = [...db.products];
    if (typeof category === 'string' && category) {
      items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (typeof gemstone === 'string' && gemstone) {
      items = items.filter((p) => p.gemstone.toLowerCase() === gemstone.toLowerCase());
    }
    if (typeof collection === 'string' && collection) {
      items = items.filter((p) => p.collection === collection);
    }
    if (typeof q === 'string' && q.trim()) {
      const needle = q.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          p.gemstone.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle) ||
          p.shortDescription.toLowerCase().includes(needle)
      );
    }
    res.json({ products: items });
  });

  app.get('/api/products/:slug', (req, res) => {
    const db = getDb();
    const product = db.products.find((p) => p.slug === req.params.slug || p.id === req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const related = db.products
      .filter(
        (p) => p.id !== product.id && (p.gemstone === product.gemstone || p.category === product.category)
      )
      .slice(0, 4);
    res.json({ product, related });
  });

  // Validate discount code
  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: 'Please enter a discount code.' });
      return;
    }
    const db = getDb();
    const found = db.discountCodes.find(
      (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.active
    );
    if (!found) {
      res.status(404).json({ error: 'Invalid or expired discount code.' });
      return;
    }
    const numericSubtotal = Number(subtotal) || 0;
    if (numericSubtotal < found.minOrderAmount) {
      res.status(400).json({
        error: `Code ${found.code} requires a minimum order of Rs. ${found.minOrderAmount.toLocaleString('en-PK')}.`,
      });
      return;
    }
    const discountAmount = computeDiscount(numericSubtotal, found);
    res.json({
      coupon: found,
      discountAmount,
    });
  });

  // Store-Native Website Database Recommender (no external API required)
  app.post('/api/ai/recommend', (req, res) => {
    const { recipient, intention, budget, query } = req.body as {
      recipient?: string;
      intention?: string;
      budget?: string;
      query?: string;
    };
    const result = recommendProductsFromStore({ recipient, intention, budget, query });
    res.json(result);
  });

  // Multilingual Ash & Treasures AI Shopping Assistant (SSE streaming + tools)
  app.post('/api/chat', async (req, res) => {
    const userId = extractUserId(req);
    await handleChatRequest(req, res, userId);
  });

  // Rate-limited Verified Order Lookup for AI Assistant
  app.post('/api/chat/order-lookup', async (req, res) => {
    const userId = extractUserId(req);
    await handleOrderLookupRequest(req, res, userId);
  });

  // ---------------- CUSTOMER AUTH & ACCOUNT ----------------
  app.post('/api/auth/register', (req, res) => {
    const {
      fullName,
      email,
      phone,
      password,
      consentAccepted,
      marketingOptIn,
      guestCart,
      guestWishlist,
    } = req.body as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      consentAccepted?: boolean;
      marketingOptIn?: boolean;
      guestCart?: CartItem[];
      guestWishlist?: string[];
    };

    if (!fullName?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({
        error: 'Please enter your full name, a valid email, and a password of at least 6 characters.',
      });
      return;
    }

    if (consentAccepted !== true) {
      res.status(400).json({
        error: 'Please accept our Terms & Conditions and Privacy Policy to create an account.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const agreedToMarketing = marketingOptIn === true;

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 10)}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || '',
      passwordHash: hashPassword(password),
      consentAccepted: true,
      consentTimestamp: nowIso,
      marketingOptIn: agreedToMarketing,
      marketingOptInAt: agreedToMarketing ? nowIso : undefined,
      savedAddresses: [],
      savedPaymentMethods: [],
      savedCart: Array.isArray(guestCart) ? mergeCartItems([], guestCart) : [],
      savedWishlist: Array.isArray(guestWishlist) ? Array.from(new Set(guestWishlist)) : [],
      createdAt: nowIso,
    };

    db.users.unshift(newUser);
    if (
      agreedToMarketing &&
      !db.newsletterSubscribers.some((s) => s.email.toLowerCase() === normalizedEmail)
    ) {
      db.newsletterSubscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email: normalizedEmail,
        subscribedAt: nowIso,
      });
    }
    saveDb(db);

    const token = signUserToken(newUser.id, Date.now() + 1000 * 60 * 60 * 24 * 30);
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
      orders: [],
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password, guestCart, guestWishlist } = req.body as {
      email?: string;
      password?: string;
      guestCart?: CartItem[];
      guestWishlist?: string[];
    };

    if (!email?.trim() || !password) {
      res.status(400).json({ error: 'Please enter both email and password.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    let changed = false;
    if (Array.isArray(guestCart) && guestCart.length > 0) {
      user.savedCart = mergeCartItems(user.savedCart, guestCart);
      changed = true;
    }
    if (Array.isArray(guestWishlist) && guestWishlist.length > 0) {
      user.savedWishlist = Array.from(new Set([...user.savedWishlist, ...guestWishlist]));
      changed = true;
    }
    if (changed) saveDb(db);

    const orders = db.orders.filter(
      (o) =>
        o.userId === user.id ||
        (o.customer.email && o.customer.email.toLowerCase() === user.email.toLowerCase()) ||
        (user.phone && o.customer.phone === user.phone)
    );

    const token = signUserToken(user.id, Date.now() + 1000 * 60 * 60 * 24 * 30);
    res.json({
      token,
      user: toPublicUser(user),
      orders,
    });
  });

  app.get('/api/auth/me', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    const orders = db.orders.filter(
      (o) =>
        o.userId === user.id ||
        (o.customer.email && o.customer.email.toLowerCase() === user.email.toLowerCase()) ||
        (user.phone && o.customer.phone === user.phone)
    );
    res.json({ user: toPublicUser(user), orders });
  });

  app.put('/api/account/profile', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { fullName, phone, marketingOptIn } = req.body as {
      fullName?: string;
      phone?: string;
      marketingOptIn?: boolean;
    };
    if (fullName?.trim()) user.fullName = fullName.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (typeof marketingOptIn === 'boolean') {
      const normalizedEmail = user.email.trim().toLowerCase();
      user.marketingOptIn = marketingOptIn;
      user.marketingOptInAt = marketingOptIn
        ? user.marketingOptInAt || new Date().toISOString()
        : undefined;
      if (marketingOptIn) {
        if (!db.newsletterSubscribers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
          db.newsletterSubscribers.unshift({
            id: `sub-${crypto.randomUUID().slice(0, 8)}`,
            email: normalizedEmail,
            subscribedAt: new Date().toISOString(),
          });
        }
      } else {
        db.newsletterSubscribers = db.newsletterSubscribers.filter(
          (s) => s.email.toLowerCase() !== normalizedEmail
        );
      }
    }
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.put('/api/account/cart', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { cart, wishlist } = req.body as { cart?: CartItem[]; wishlist?: string[] };
    if (Array.isArray(cart)) user.savedCart = cart;
    if (Array.isArray(wishlist)) user.savedWishlist = wishlist;
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/account/addresses', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const body = req.body as Partial<SavedAddress>;
    if (!body.fullName?.trim() || !body.phone?.trim() || !body.address?.trim() || !body.city?.trim()) {
      res.status(400).json({ error: 'Please complete name, phone, street address, and city.' });
      return;
    }
    const makeDefault = body.isDefault || user.savedAddresses.length === 0;
    if (makeDefault) {
      user.savedAddresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    const addr: SavedAddress = {
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      label: body.label?.trim() || `${body.city.trim()} Address`,
      fullName: body.fullName.trim(),
      phone: body.phone.trim(),
      whatsapp: body.whatsapp?.trim() || body.phone.trim(),
      address: body.address.trim(),
      city: body.city.trim(),
      province: body.province?.trim() || 'Punjab',
      postalCode: body.postalCode?.trim() || undefined,
      isDefault: makeDefault,
    };
    user.savedAddresses.unshift(addr);
    saveDb(db);
    res.status(201).json({ address: addr, user: toPublicUser(user) });
  });

  app.put('/api/account/addresses/:id', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const addr = user.savedAddresses.find((a) => a.id === req.params.id);
    if (!addr) {
      res.status(404).json({ error: 'Address not found.' });
      return;
    }
    const patch = req.body as Partial<SavedAddress>;
    if (patch.isDefault) {
      user.savedAddresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    Object.assign(addr, {
      ...patch,
      id: addr.id,
    });
    saveDb(db);
    res.json({ address: addr, user: toPublicUser(user) });
  });

  app.delete('/api/account/addresses/:id', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.savedAddresses = user.savedAddresses.filter((a) => a.id !== req.params.id);
    if (user.savedAddresses.length > 0 && !user.savedAddresses.some((a) => a.isDefault)) {
      user.savedAddresses[0].isDefault = true;
    }
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/account/payment-methods', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const body = req.body as Partial<SavedPaymentMethod>;
    if (!body.method || !['cod', 'bank_transfer', 'jazzcash', 'easypaisa'].includes(body.method)) {
      res.status(400).json({ error: 'Please select a valid payment method type.' });
      return;
    }
    const makeDefault = body.isDefault || user.savedPaymentMethods.length === 0;
    if (makeDefault) {
      user.savedPaymentMethods.forEach((pm) => {
        pm.isDefault = false;
      });
    }
    const pm: SavedPaymentMethod = {
      id: `pm-${crypto.randomUUID().slice(0, 8)}`,
      method: body.method,
      label:
        body.label?.trim() ||
        (body.method === 'cod'
          ? 'Cash on Delivery'
          : body.method === 'bank_transfer'
          ? 'Bank Transfer'
          : body.method === 'jazzcash'
          ? 'JazzCash Wallet'
          : 'Easypaisa Wallet'),
      accountName: body.accountName?.trim() || undefined,
      accountIdentifier: body.accountIdentifier?.trim() || undefined,
      isDefault: makeDefault,
    };
    user.savedPaymentMethods.unshift(pm);
    saveDb(db);
    res.status(201).json({ paymentMethod: pm, user: toPublicUser(user) });
  });

  app.put('/api/account/payment-methods/:id', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const pm = user.savedPaymentMethods.find((p) => p.id === req.params.id);
    if (!pm) {
      res.status(404).json({ error: 'Saved payment method not found.' });
      return;
    }
    const patch = req.body as Partial<SavedPaymentMethod>;
    if (patch.isDefault) {
      user.savedPaymentMethods.forEach((p) => {
        p.isDefault = false;
      });
    }
    Object.assign(pm, { ...patch, id: pm.id });
    saveDb(db);
    res.json({ paymentMethod: pm, user: toPublicUser(user) });
  });

  app.delete('/api/account/payment-methods/:id', requireUser, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.savedPaymentMethods = user.savedPaymentMethods.filter((p) => p.id !== req.params.id);
    if (
      user.savedPaymentMethods.length > 0 &&
      !user.savedPaymentMethods.some((p) => p.isDefault)
    ) {
      user.savedPaymentMethods[0].isDefault = true;
    }
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  // Create order & trigger server-side WhatsApp Cloud API notification
  app.post('/api/orders', async (req, res) => {
    const body = req.body as {
      customer?: CustomerInfo;
      items?: Array<{
        productId: string;
        quantity: number;
        selectedSize: string;
        selectedColor: string;
      }>;
      discountCode?: string;
      paymentMethod?: PaymentMethod;
      paymentReference?: string;
    };

    const customer = body.customer;
    if (
      !customer ||
      !customer.fullName?.trim() ||
      !customer.phone?.trim() ||
      !customer.whatsapp?.trim() ||
      !customer.address?.trim() ||
      !customer.city?.trim() ||
      !customer.province?.trim()
    ) {
      res.status(400).json({ error: 'Please complete all required delivery details.' });
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    const db = getDb();
    const paymentMethod: PaymentMethod = body.paymentMethod || 'cod';
    if (!db.settings.enabledPaymentMethods.includes(paymentMethod)) {
      if (paymentMethod === 'online_gateway' && !db.settings.onlineGatewayConfigured) {
        res.status(400).json({
          error:
            'Online payment gateway is not configured with live merchant credentials yet. Please choose Cash on Delivery, Bank Transfer, JazzCash, or Easypaisa.',
        });
        return;
      }
      res.status(400).json({ error: 'Selected payment method is currently unavailable.' });
      return;
    }

    if (paymentMethod === 'online_gateway' && !db.settings.onlineGatewayConfigured) {
      res.status(400).json({
        error:
          'Online payment gateway requires live merchant configuration on the server. Simulated online payments are disabled.',
      });
      return;
    }

    const verifiedItems: OrderItem[] = [];
    for (const reqItem of body.items) {
      const product = db.products.find((p) => p.id === reqItem.productId);
      if (!product) {
        res.status(400).json({ error: 'One or more products in your bag are no longer available.' });
        return;
      }
      const qty = Math.max(1, Math.min(25, Math.floor(Number(reqItem.quantity) || 1)));
      if (product.stock < qty) {
        res.status(400).json({
          error: `Insufficient stock for ${product.name}. Only ${product.stock} available.`,
        });
        return;
      }
      verifiedItems.push({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        gemstone: product.gemstone,
        quantity: qty,
        unitPrice: product.price,
        lineTotal: product.price * qty,
        selectedSize: reqItem.selectedSize || product.sizes[0] || 'Standard',
        selectedColor: reqItem.selectedColor || product.colors[0] || 'Natural',
        image: product.images[0] || '',
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0);

    let appliedCoupon: DiscountCode | undefined;
    let discountAmount = 0;
    if (body.discountCode?.trim()) {
      appliedCoupon = db.discountCodes.find(
        (c) => c.code.toUpperCase() === body.discountCode!.trim().toUpperCase() && c.active
      );
      if (appliedCoupon) {
        discountAmount = computeDiscount(subtotal, appliedCoupon);
        if (discountAmount > 0) {
          appliedCoupon.usageCount += 1;
        }
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const shippingFee =
      discountedSubtotal >= db.settings.freeShippingThreshold ? 0 : db.settings.shippingFee;
    const total = discountedSubtotal + shippingFee;

    // Decrement product inventory
    for (const item of verifiedItems) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    }

    const orderSeq = db.nextOrderSeq++;
    const orderNumber = `AT-${orderSeq}`;
    const now = new Date().toISOString();

    const paymentStatus: PaymentStatus =
      paymentMethod === 'cod' ? 'pending' : 'awaiting_verification';

    const activeUserId = extractUserId(req) || undefined;

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 10)}`,
      orderNumber,
      userId: activeUserId,
      customer: {
        fullName: customer.fullName.trim(),
        phone: customer.phone.trim(),
        whatsapp: customer.whatsapp.trim(),
        email: customer.email?.trim() || undefined,
        address: customer.address.trim(),
        city: customer.city.trim(),
        province: customer.province.trim(),
        postalCode: customer.postalCode?.trim() || undefined,
        orderNotes: customer.orderNotes?.trim() || undefined,
      },
      items: verifiedItems,
      subtotal,
      discountCode: discountAmount > 0 && appliedCoupon ? appliedCoupon.code : undefined,
      discountAmount,
      shippingFee,
      total,
      paymentMethod,
      paymentStatus,
      paymentReference: body.paymentReference?.trim() || undefined,
      status: 'pending',
      whatsappNotificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(newOrder);
    if (activeUserId) {
      const activeUser = db.users.find((u) => u.id === activeUserId);
      if (activeUser) {
        activeUser.savedCart = [];
      }
    }
    saveDb(db);

    // For COD & manual transfers, immediately dispatch WhatsApp Cloud API notification.
    // For online_gateway, notification waits until verified payment webhook/confirmation.
    let whatsappLog = null;
    if (paymentMethod !== 'online_gateway') {
      whatsappLog = await dispatchWhatsAppNotification(newOrder);
    }

    const updatedDb = getDb();
    const savedOrder = updatedDb.orders.find((o) => o.id === newOrder.id) || newOrder;

    res.status(201).json({
      order: savedOrder,
      whatsappLog,
    });
  });

  app.get('/api/orders/:orderNumber', (req, res) => {
    const db = getDb();
    const order = db.orders.find(
      (o) => o.orderNumber.toUpperCase() === req.params.orderNumber.toUpperCase() || o.id === req.params.orderNumber
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order, settings: db.settings });
  });

  // Real payment verification hook (no simulated payment approvals)
  app.post('/api/payments/verify', async (req, res) => {
    const webhookSecret = process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(501).json({
        error:
          'Online payment verification is disabled because no real PAYMENT_GATEWAY_WEBHOOK_SECRET is configured.',
      });
      return;
    }
    const signature = req.headers['x-payment-signature'];
    if (typeof signature !== 'string') {
      res.status(401).json({ error: 'Missing payment verification signature.' });
      return;
    }
    const payload = JSON.stringify(req.body);
    const expected = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
    if (
      signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ) {
      res.status(403).json({ error: 'Invalid payment signature.' });
      return;
    }

    const { orderNumber, transactionId, verifiedPaid } = req.body as {
      orderNumber?: string;
      transactionId?: string;
      verifiedPaid?: boolean;
    };

    const db = getDb();
    const order = db.orders.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (verifiedPaid) {
      order.paymentStatus = 'paid';
      order.paymentReference = transactionId;
      order.status = 'confirmed';
      order.updatedAt = new Date().toISOString();
      saveDb(db);
      await dispatchWhatsAppNotification(order);
    } else {
      order.paymentStatus = 'failed';
      order.updatedAt = new Date().toISOString();
      saveDb(db);
    }

    res.json({ order });
  });

  // 14-day Return & Exchange request submission
  app.post('/api/returns', (req, res) => {
    const { orderNumber, customerName, phone, email, itemDetails, reason, resolutionType } =
      req.body as {
        orderNumber?: string;
        customerName?: string;
        phone?: string;
        email?: string;
        itemDetails?: string;
        reason?: string;
        resolutionType?: 'refund' | 'exchange';
      };

    if (!orderNumber?.trim() || !customerName?.trim() || !phone?.trim() || !reason?.trim()) {
      res.status(400).json({ error: 'Please provide your Order ID, name, phone, and return reason.' });
      return;
    }

    const db = getDb();
    const newReq = {
      id: `ret-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber: orderNumber.trim().toUpperCase(),
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email?.trim() || undefined,
      itemDetails: itemDetails?.trim() || 'Specified in order',
      reason: reason.trim(),
      resolutionType: resolutionType === 'exchange' ? ('exchange' as const) : ('refund' as const),
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    db.returnRequests.unshift(newReq);
    saveDb(db);
    res.status(201).json({ returnRequest: newReq });
  });

  // Contact form submission
  app.post('/api/contact', (req, res) => {
    const { name, phone, email, subject, message } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    if (!name?.trim() || !phone?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Please complete your name, phone number, and message.' });
      return;
    }
    const db = getDb();
    const inquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email?.trim() || undefined,
      subject: subject?.trim() || 'General Boutique Inquiry',
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    db.contactInquiries.unshift(inquiry);
    saveDb(db);
    res.status(201).json({ inquiry });
  });

  // Newsletter subscription
  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = getDb();
    const normalized = email.trim().toLowerCase();
    const exists = db.newsletterSubscribers.some((s) => s.email === normalized);
    if (!exists) {
      db.newsletterSubscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email: normalized,
        subscribedAt: new Date().toISOString(),
      });
      saveDb(db);
    }
    res.status(201).json({ subscribed: true, email: normalized });
  });

  // ---------------- ADMIN AUTH & DASHBOARD API ----------------
  app.post('/api/admin/login', (req, res) => {
    const { password } = req.body as { password?: string };
    if (!password || password !== ADMIN_PASSWORD) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const expiresAt = Date.now() + 1000 * 60 * 60 * 12; // 12h
    const token = signAdminToken(expiresAt);
    res.json({ token, expiresAt });
  });

  app.get('/api/admin/session', requireAdmin, (_req, res) => {
    res.json({ authenticated: true });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();
    res.json({
      orders: db.orders,
      products: db.products,
      discountCodes: db.discountCodes,
      settings: db.settings,
      whatsappLogs: db.whatsappLogs,
      returnRequests: db.returnRequests,
      contactInquiries: db.contactInquiries,
      newsletterSubscribers: db.newsletterSubscribers,
      envStatus: {
        whatsappCloudApiConfigured: Boolean(
          process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
        ),
        whatsappPhoneNumberIdSet: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
        whatsappBusinessNumber:
          process.env.WHATSAPP_BUSINESS_NUMBER || db.settings.whatsappBusinessNumber,
        onlineGatewayConfigured: db.settings.onlineGatewayConfigured,
        maxVideoUploadMb: getUploadLimits().maxVideoMb,
        maxImageUploadMb: getUploadLimits().maxImageMb,
        mediaStorageProvider: isCloudinaryConfigured() ? 'cloudinary' : 'local',
      },
    });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const { status, paymentStatus } = req.body as {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
    };
    const db = getDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (status) order.status = status;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    order.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ order });
  });

  app.post('/api/admin/whatsapp-logs/:id/retry', requireAdmin, async (req, res) => {
    const db = getDb();
    const log = db.whatsappLogs.find((l) => l.id === req.params.id);
    if (!log) {
      res.status(404).json({ error: 'Notification log not found.' });
      return;
    }
    const order = db.orders.find((o) => o.id === log.orderId);
    if (!order) {
      res.status(404).json({ error: 'Associated order not found.' });
      return;
    }
    const updatedLog = await dispatchWhatsAppNotification(order, log.id);
    res.json({ log: updatedLog });
  });

  app.post('/api/admin/orders/:id/resend-whatsapp', requireAdmin, async (req, res) => {
    const db = getDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const log = await dispatchWhatsAppNotification(order);
    res.json({ log });
  });

  // Upload image (base64 data URL legacy compatibility)
  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'No image data provided.' });
      return;
    }
    const match = /^data:image\/(png|jpe?g|webp);base64,(.+)$/i.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Unsupported image format. Use PNG, JPG, or WebP.' });
      return;
    }
    try {
      const buffer = Buffer.from(match[2], 'base64');
      const stored = await validateAndStoreMedia({
        buffer,
        filename: filename || `gemstone.${match[1]}`,
        declaredMime: `image/${match[1].toLowerCase() === 'jpg' ? 'jpeg' : match[1].toLowerCase()}`,
        kind: 'image',
      });
      res.status(201).json(stored);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
    }
  });

  // Streaming binary upload for product videos (MP4, WebM, MOV) and images (PNG, JPG, WebP)
  app.post('/api/admin/upload-media', requireAdmin, async (req, res) => {
    const rawKind = String(req.headers['x-media-kind'] || req.query.kind || '').toLowerCase();
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    const kind: MediaKind =
      rawKind === 'video' || contentType.startsWith('video/') ? 'video' : 'image';

    const limits = getUploadLimits();
    const maxBytes = kind === 'video' ? limits.maxVideoBytes : limits.maxImageBytes;
    const maxMb = kind === 'video' ? limits.maxVideoMb : limits.maxImageMb;

    const declaredLength = Number(req.headers['content-length'] || 0);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      res.status(413).json({
        error: `File exceeds maximum allowed size of ${maxMb} MB.`,
      });
      return;
    }

    const rawHeaderFilename = String(req.headers['x-file-name'] || '');
    let decodedFilename = rawHeaderFilename;
    try {
      decodedFilename = decodeURIComponent(rawHeaderFilename);
    } catch {
      // use raw string if not percent-encoded
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let abortedForSize = false;

    await new Promise<void>((resolve) => {
      req.on('data', (chunk: Buffer) => {
        if (abortedForSize) return;
        totalBytes += chunk.length;
        if (totalBytes > maxBytes) {
          abortedForSize = true;
          chunks.length = 0;
          resolve();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve());
      req.on('error', () => resolve());
    });

    if (abortedForSize) {
      res.status(413).json({
        error: `File exceeds maximum allowed size of ${maxMb} MB.`,
      });
      return;
    }

    try {
      const buffer = Buffer.concat(chunks);
      const stored = await validateAndStoreMedia({
        buffer,
        filename: decodedFilename || (kind === 'video' ? 'model-video.mp4' : 'gemstone-photo.jpg'),
        declaredMime: contentType,
        kind,
      });
      res.status(201).json(stored);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Media upload failed.' });
    }
  });

  // Delete an uploaded local media asset safely
  app.delete('/api/admin/upload-media', requireAdmin, async (req, res) => {
    const { url } = req.body as { url?: string };
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'Media URL is required.' });
      return;
    }
    try {
      const deleted = await deleteLocalUploadByUrl(url);
      res.json({ deleted });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not delete media.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Partial<Product>;
    if (!body.name?.trim() || !body.category || !body.gemstone || !body.price) {
      res.status(400).json({ error: 'Product name, category, gemstone, and price are required.' });
      return;
    }
    const db = getDb();
    const baseSlug = slugify(body.slug || body.name);
    const uniqueSlug = db.products.some((p) => p.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const cleanVideoUrl = typeof body.videoUrl === 'string' && body.videoUrl.trim() ? body.videoUrl.trim() : undefined;
    const cleanThumbUrl =
      typeof body.videoThumbnailUrl === 'string' && body.videoThumbnailUrl.trim()
        ? body.videoThumbnailUrl.trim()
        : undefined;

    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      slug: uniqueSlug,
      name: body.name.trim(),
      category: body.category,
      collection: body.collection || 'women',
      gemstone: body.gemstone,
      price: Number(body.price),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      rating: Number(body.rating) || 4.9,
      reviewCount: Number(body.reviewCount) || 1,
      images:
        Array.isArray(body.images) && body.images.length > 0
          ? body.images
          : ['/src/assets/images/hero_gemstone_atelier_1794915707350.jpg'],
      videoUrl: cleanVideoUrl,
      videoThumbnailUrl: cleanVideoUrl ? cleanThumbUrl : undefined,
      videoType: cleanVideoUrl ? body.videoType || 'mp4' : undefined,
      videoAspectRatio: cleanVideoUrl ? body.videoAspectRatio || '9:16' : undefined,
      mediaOrder: Array.isArray(body.mediaOrder) ? body.mediaOrder : undefined,
      shortDescription: body.shortDescription?.trim() || `${body.gemstone} crafted piece`,
      description: body.description?.trim() || body.shortDescription?.trim() || '',
      sizes:
        Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : ['Standard'],
      colors:
        Array.isArray(body.colors) && body.colors.length > 0 ? body.colors : ['Natural'],
      stock: Number.isFinite(Number(body.stock)) ? Number(body.stock) : 10,
      isBestseller: Boolean(body.isBestseller),
      provenance: body.provenance || {
        origin: 'Authentic Natural Deposit',
        mohsHardness: '6.0 – 6.5 Mohs',
        treatment: 'Natural Untreated',
        craftNote: 'Hand-finished by Ash & Treasures artisans',
      },
      materialAndCare:
        body.materialAndCare || 'Wipe gently with a soft dry cloth after wear.',
      isDemoSample: false,
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newProduct);
    saveDb(db);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = db.products[idx];
    const patch = req.body as Partial<Product>;

    const nextVideoUrl =
      patch.videoUrl !== undefined
        ? typeof patch.videoUrl === 'string' && patch.videoUrl.trim()
          ? patch.videoUrl.trim()
          : undefined
        : existing.videoUrl;

    const nextVideoThumb =
      nextVideoUrl === undefined
        ? undefined
        : patch.videoThumbnailUrl !== undefined
        ? typeof patch.videoThumbnailUrl === 'string' && patch.videoThumbnailUrl.trim()
          ? patch.videoThumbnailUrl.trim()
          : undefined
        : existing.videoThumbnailUrl;

    db.products[idx] = {
      ...existing,
      ...patch,
      price: patch.price !== undefined ? Number(patch.price) : existing.price,
      originalPrice:
        patch.originalPrice !== undefined
          ? patch.originalPrice
            ? Number(patch.originalPrice)
            : undefined
          : existing.originalPrice,
      stock: patch.stock !== undefined ? Number(patch.stock) : existing.stock,
      videoUrl: nextVideoUrl,
      videoThumbnailUrl: nextVideoThumb,
      videoType: nextVideoUrl ? patch.videoType ?? existing.videoType ?? 'mp4' : undefined,
      videoAspectRatio: nextVideoUrl
        ? patch.videoAspectRatio ?? existing.videoAspectRatio ?? '9:16'
        : undefined,
      mediaOrder: Array.isArray(patch.mediaOrder)
        ? patch.mediaOrder.filter((m) => (nextVideoUrl ? true : m.type !== 'video'))
        : existing.mediaOrder,
      isDemoSample: patch.isDemoSample ?? false,
    };
    saveDb(db);
    res.json({ product: db.products[idx] });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const target = db.products.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.products = db.products.filter((p) => p.id !== req.params.id);
    saveDb(db);

    // Clean up local uploaded video/thumbnail if not referenced by any remaining product
    const remainingUrls = new Set(
      db.products.flatMap((p) => [...p.images, p.videoUrl || '', p.videoThumbnailUrl || ''])
    );
    if (target.videoUrl && !remainingUrls.has(target.videoUrl)) {
      deleteLocalUploadByUrl(target.videoUrl).catch(() => undefined);
    }
    if (target.videoThumbnailUrl && !remainingUrls.has(target.videoThumbnailUrl)) {
      deleteLocalUploadByUrl(target.videoThumbnailUrl).catch(() => undefined);
    }

    res.json({ deleted: true });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const { code, type, value, minOrderAmount, description } = req.body as Partial<DiscountCode>;
    if (!code?.trim() || !value) {
      res.status(400).json({ error: 'Coupon code and value are required.' });
      return;
    }
    const db = getDb();
    const normalized = code.trim().toUpperCase();
    if (db.discountCodes.some((c) => c.code === normalized)) {
      res.status(409).json({ error: 'This discount code already exists.' });
      return;
    }
    const coupon: DiscountCode = {
      id: `disc-${crypto.randomUUID().slice(0, 8)}`,
      code: normalized,
      type: type === 'fixed' ? 'fixed' : 'percentage',
      value: Number(value),
      minOrderAmount: Number(minOrderAmount) || 0,
      active: true,
      usageCount: 0,
      description: description?.trim() || `${normalized} Store Offer`,
    };
    db.discountCodes.unshift(coupon);
    saveDb(db);
    res.status(201).json({ coupon });
  });

  app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const coupon = db.discountCodes.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const { active } = req.body as { active?: boolean };
    if (typeof active === 'boolean') coupon.active = active;
    saveDb(db);
    res.json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.discountCodes = db.discountCodes.filter((c) => c.id !== req.params.id);
    saveDb(db);
    res.json({ deleted: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const db = getDb();
    const patch = req.body;
    db.settings = {
      ...db.settings,
      ...patch,
      freeShippingThreshold:
        patch.freeShippingThreshold !== undefined
          ? Number(patch.freeShippingThreshold)
          : db.settings.freeShippingThreshold,
      shippingFee:
        patch.shippingFee !== undefined ? Number(patch.shippingFee) : db.settings.shippingFee,
      returnWindowDays:
        patch.returnWindowDays !== undefined
          ? Number(patch.returnWindowDays)
          : db.settings.returnWindowDays,
      // Online gateway remains strictly driven by server env config
      onlineGatewayConfigured: Boolean(
        process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET && process.env.PAYMENT_GATEWAY_PROVIDER
      ),
    };
    saveDb(db);
    res.json({ settings: db.settings });
  });

  app.patch('/api/admin/returns/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const ret = db.returnRequests.find((r) => r.id === req.params.id);
    if (!ret) {
      res.status(404).json({ error: 'Return request not found.' });
      return;
    }
    const { status } = req.body as { status?: 'pending' | 'approved' | 'completed' | 'rejected' };
    if (status) ret.status = status;
    saveDb(db);
    res.json({ returnRequest: ret });
  });

  // Dynamic SEO Sitemap & Robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = getDb();
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = [
      '/',
      '/shop',
      '/jewellery',
      '/mens-collection',
      '/womens-collection',
      '/stone-art',
      '/about',
      '/contact',
      '/shipping-policy',
      '/return-policy',
      '/privacy-policy',
      '/terms',
    ];
    const urls = [
      ...staticRoutes.map(
        (route) =>
          `<url><loc>${baseUrl}${route}</loc><changefreq>weekly</changefreq><priority>${
            route === '/' ? '1.0' : '0.8'
          }</priority></url>`
      ),
      ...db.products.map(
        (p) =>
          `<url><loc>${baseUrl}/product/${p.slug}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`
      ),
    ].join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
      );
  });

  // Vite Dev Middleware or Static Production Build
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ash & Treasures server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
