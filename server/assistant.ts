import type { Request, Response } from 'express';
import type { ChatCartItemInput, ChatHistoryTurn } from '../src/types.ts';
import {
  generateStoreAssistantReply,
  performVerifiedOrderLookup as engineOrderLookup,
  recommendProductsFromStore as engineRecommendProducts,
} from '../src/utils/assistantEngine.ts';
import { getDb } from './store.ts';

interface RateBucket {
  count: number;
  resetAt: number;
}

class SlidingWindowLimiter {
  private buckets = new Map<string, RateBucket>();
  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  consume(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const existing = this.buckets.get(key);
    if (!existing || now > existing.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      if (this.buckets.size > 2000) {
        for (const [k, v] of this.buckets.entries()) {
          if (now > v.resetAt) this.buckets.delete(k);
        }
      }
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

const chatRateLimiter = new SlidingWindowLimiter(45, 60_000);
const orderLookupLimiter = new SlidingWindowLimiter(6, 15 * 60_000);

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getKnowledgeSnapshot() {
  const db = getDb();
  return {
    products: db.products,
    settings: db.settings,
    discountCodes: db.discountCodes,
    orders: db.orders,
    users: db.users,
  };
}

export function recommendProductsFromStore(params: {
  recipient?: string;
  intention?: string;
  budget?: string;
  query?: string;
}) {
  return engineRecommendProducts(getKnowledgeSnapshot(), params);
}

export async function handleOrderLookupRequest(
  req: Request,
  res: Response,
  userId: string | null
): Promise<void> {
  const rate = orderLookupLimiter.consume(getClientIp(req));
  if (!rate.allowed) {
    res.status(429).json({
      verified: false,
      error: `Too many order verification attempts. Please wait about ${rate.retryAfterSeconds} seconds before trying again.`,
    });
    return;
  }

  const { orderId, phone } = req.body as { orderId?: string; phone?: string };
  if (!orderId || typeof orderId !== 'string') {
    res.status(400).json({ error: 'Please enter your Order ID (e.g. AT-1001).' });
    return;
  }

  const result = engineOrderLookup(getKnowledgeSnapshot(), {
    orderId,
    phone: typeof phone === 'string' ? phone : '',
    userId,
  });

  if (!result.ok) {
    res.status(result.statusCode).json({
      verified: false,
      needsVerification: Boolean(result.needsVerification),
      error: result.error,
    });
    return;
  }
  res.json({ verified: true, order: result.order });
}

function sendSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function handleChatRequest(
  req: Request,
  res: Response,
  userId: string | null
): Promise<void> {
  const clientIp = getClientIp(req);
  const rate = chatRateLimiter.consume(clientIp);
  if (!rate.allowed) {
    res.status(429).json({
      error: `Too many chat requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
    });
    return;
  }

  const body = req.body as {
    message?: unknown;
    history?: unknown;
    cartItems?: unknown;
    couponCode?: unknown;
    stream?: unknown;
  };

  if (typeof body.message !== 'string' || !body.message.trim()) {
    res.status(400).json({ error: 'Please enter a message before sending.' });
    return;
  }

  const cleanMessage = body.message.trim();
  if (cleanMessage.length > 1000) {
    res.status(400).json({
      error: 'Message is too long. Please keep inquiries under 1,000 characters.',
    });
    return;
  }

  const sanitizedHistory: ChatHistoryTurn[] = [];
  if (Array.isArray(body.history)) {
    for (const entry of body.history.slice(-14)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if ((e.role !== 'user' && e.role !== 'model') || typeof e.text !== 'string') continue;
      const text = e.text.trim().slice(0, 1500);
      if (!text) continue;
      const recIds = Array.isArray(e.recommendedProductIds)
        ? e.recommendedProductIds.filter((x): x is string => typeof x === 'string').slice(0, 5)
        : undefined;
      sanitizedHistory.push({
        role: e.role,
        text,
        recommendedProductIds: recIds,
      });
    }
  }

  const cartItems: ChatCartItemInput[] = Array.isArray(body.cartItems)
    ? body.cartItems
        .slice(0, 30)
        .filter((item): item is ChatCartItemInput => Boolean(item && typeof item === 'object'))
    : [];

  const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim() : undefined;

  const payload = generateStoreAssistantReply(getKnowledgeSnapshot(), {
    message: cleanMessage,
    history: sanitizedHistory,
    cartItems,
    couponCode,
    userId,
  });

  const wantsStream =
    body.stream !== false &&
    (!req.headers.accept ||
      req.headers.accept.includes('text/event-stream') ||
      req.headers.accept.includes('*/*'));

  if (!wantsStream) {
    res.json(payload);
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const words = payload.text.split(/(\s+)/);
  const chunkSize = 6;
  for (let i = 0; i < words.length; i += chunkSize) {
    const piece = words.slice(i, i + chunkSize).join('');
    if (piece) {
      sendSseEvent(res, 'delta', { text: piece });
    }
  }

  sendSseEvent(res, 'metadata', payload);
  sendSseEvent(res, 'done', { ok: true });
  res.end();
}
