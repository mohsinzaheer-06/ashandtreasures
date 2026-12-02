import type { Order, UserAccount } from '../types';
import { INITIAL_SEED_ORDERS } from '../data/catalog';

const LOCAL_ORDERS_KEY = 'ash_treasures_local_orders_v1';
const LOCAL_USERS_KEY = 'ash_treasures_local_users_v1';

export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  isJson: boolean;
  isStaticFallback: boolean;
  data: T | null;
  error?: string;
}

/**
 * Safely calls an API endpoint and detects when a static CDN (like Vercel without a running backend)
 * returns 404 or an HTML SPA fallback page instead of JSON. Never throws JSON SyntaxError.
 */
export async function safeFetchJson<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeJsonResult<T>> {
  try {
    const res = await fetch(input, init);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');

    if (!isJson) {
      return {
        ok: false,
        status: res.status,
        isJson: false,
        isStaticFallback: res.status === 404 || res.status === 405 || contentType.includes('text/html'),
        data: null,
        error: 'Backend endpoint unavailable in static hosting mode.',
      };
    }

    const parsed = (await res.json()) as T & { error?: string };
    return {
      ok: res.ok,
      status: res.status,
      isJson: true,
      isStaticFallback: false,
      data: parsed,
      error: !res.ok && parsed && typeof parsed === 'object' ? parsed.error : undefined,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      isJson: false,
      isStaticFallback: true,
      data: null,
      error: 'Unable to reach backend server.',
    };
  }
}

export function getLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const custom = Array.isArray(parsed) ? (parsed as Order[]) : [];
    const seen = new Set(custom.map((o) => o.orderNumber));
    return [...custom, ...INITIAL_SEED_ORDERS.filter((o) => !seen.has(o.orderNumber))];
  } catch {
    return [...INITIAL_SEED_ORDERS];
  }
}

export function saveLocalOrder(order: Order): void {
  try {
    const existing = getLocalOrders().filter(
      (o) => !INITIAL_SEED_ORDERS.some((seed) => seed.orderNumber === o.orderNumber)
    );
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify([order, ...existing].slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }
}

export function findLocalOrderByNumber(orderNumber?: string): Order | null {
  if (!orderNumber) return null;
  const clean = orderNumber.trim().toUpperCase();
  return (
    getLocalOrders().find(
      (o) => o.orderNumber.toUpperCase() === clean || o.id.toUpperCase() === clean
    ) || null
  );
}

export interface LocalStoredUser extends UserAccount {
  password: string;
}

const DEFAULT_LOCAL_DEMO_USER: LocalStoredUser = {
  id: 'user-demo-ayesha',
  fullName: 'Ayesha Siddiqui',
  email: 'ayesha@example.pk',
  phone: '03004412890',
  password: 'Treasure2026!',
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
};

export function getLocalUsers(): LocalStoredUser[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? (parsed as LocalStoredUser[]) : [];
    if (!list.some((u) => u.email.toLowerCase() === DEFAULT_LOCAL_DEMO_USER.email)) {
      return [DEFAULT_LOCAL_DEMO_USER, ...list];
    }
    return list;
  } catch {
    return [DEFAULT_LOCAL_DEMO_USER];
  }
}

export function saveLocalUsers(users: LocalStoredUser[]): void {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
}
