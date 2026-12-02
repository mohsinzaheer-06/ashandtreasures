import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Maximize2,
  MessageSquareHeart,
  Minus,
  PackageSearch,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { INITIAL_DISCOUNT_CODES } from '../data/catalog';
import { getLocalOrders, getLocalUsers, safeFetchJson } from '../utils/api';
import {
  generateStoreAssistantReply,
  performVerifiedOrderLookup,
} from '../utils/assistantEngine';
import type {
  ChatCartActionProposal,
  ChatCartSummary,
  ChatHistoryTurn,
  ChatVerifiedOrderSummary,
  Product,
} from '../types';

export interface ChatUiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  products?: Product[];
  cartProposal?: ChatCartActionProposal;
  cartSummary?: ChatCartSummary;
  showCheckoutAction?: boolean;
  verifiedOrder?: ChatVerifiedOrderSummary;
  needsOrderVerification?: boolean;
  humanSupportSummary?: string;
  isError?: boolean;
  isStreaming?: boolean;
}

export const WELCOME_MESSAGE_TEXT = `Welcome to Ash & Treasures! ✨

I'm your personal gemstone and jewellery shopping assistant.

Whether you're looking for a beautiful bracelet, a meaningful gift, or something unique, I'm here to help you discover your perfect treasure.`;

export const QUICK_QUESTIONS: string[] = [
  'Explore Product Range & Prices',
  'What Is Stone Art & Gua Sha For?',
  'How to Buy & Promo Codes',
  'Find a Gift Under Rs. 5,000',
  "Shop Men's Collection",
  'Discover Lapis Lazuli',
  'Track My Order',
  'Talk to Customer Support',
];

const SESSION_STORAGE_KEY = 'ash_treasures_ai_session_v1';

export function GemstoneAssistantMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7.5 3.5H16.5L21 8.5L12 20.5L3 8.5L7.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3 8.5H21M7.5 3.5L9.2 8.5L12 20.5L14.8 8.5L16.5 3.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </svg>
  );
}

function hasUrduScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

function nowTimestamp(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderInlineBold(line: string) {
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{seg}</span>;
  });
}

function FormattedChatText({ text, isUser }: { text: string; isUser: boolean }) {
  const cleanedText = isUser
    ? text
    : text.replace(/```(?:json)?[\s\S]*?```/g, '').replace(/\{\s*"productIds"\s*:\s*\[[^\]]*\]\s*\}/g, '').trim();
  const rtl = hasUrduScript(cleanedText);
  const lines = cleanedText.split('\n');

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`text-[13.5px] sm:text-sm break-words space-y-1.5 ${
        rtl ? 'text-right leading-[1.85]' : 'text-left leading-relaxed'
      } ${isUser ? 'text-white' : 'text-[#252525]'}`}
    >
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" aria-hidden="true" />;
        }
        if (/^[-•*]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                  isUser ? 'bg-[#B69A65]' : 'bg-[#263B32]'
                }`}
              />
              <span className="flex-1 min-w-0">{renderInlineBold(trimmed.replace(/^[-•*]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

function ChatProductCard({
  product,
  onNavigate,
  onAddedToCart,
}: {
  product: Product;
  onNavigate: () => void;
  onAddedToCart: (product: Product, size: string) => void;
}) {
  const { addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [justAdded, setJustAdded] = useState(false);

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAdd = () => {
    if (product.stock <= 0) return;
    addToCart(product, 1, selectedSize, product.colors[0] || 'Natural', false);
    setJustAdded(true);
    onAddedToCart(product, selectedSize);
    window.setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <div className="bg-white border border-[#E8DDCC] rounded-xl overflow-hidden flex flex-col sm:flex-row gap-2.5 p-2.5 shadow-xs min-w-0">
      <Link
        to={`/product/${product.slug}`}
        onClick={onNavigate}
        className="w-full sm:w-24 aspect-[4/3] sm:aspect-square rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0"
      >
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover"
        />
      </Link>

      <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#57534E]">
            <span className="truncate">
              {product.gemstone} · {product.category}
            </span>
            <span
              className={`shrink-0 font-semibold ${
                product.stock <= 0
                  ? 'text-[#ba1a1a]'
                  : product.stock <= 5
                  ? 'text-[#725B2C]'
                  : 'text-[#263B32]'
              }`}
            >
              {product.stock <= 0
                ? 'Out of Stock'
                : product.stock <= 5
                ? `Only ${product.stock} left`
                : 'In Stock'}
            </span>
          </div>

          <Link
            to={`/product/${product.slug}`}
            onClick={onNavigate}
            className="font-serif text-sm font-semibold text-[#263B32] hover:underline line-clamp-1 mt-0.5 block"
          >
            {product.name}
          </Link>

          <p className="text-[11px] text-[#57534E] line-clamp-2 leading-snug mt-0.5">
            {product.shortDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-sm font-semibold text-[#263B32]">
              {formatPKR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-[11px] text-[#57534E] line-through">
                  {formatPKR(product.originalPrice)}
                </span>
                <span className="text-[10px] font-semibold text-[#725B2C]">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          {product.sizes.length > 1 && (
            <select
              aria-label={`Select size for ${product.name}`}
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="h-7 px-2 rounded-md border border-[#E8DDCC] bg-[#FCF9F3] text-[11px] font-medium text-[#252525] max-w-[140px]"
            >
              {product.sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#263B32] text-white text-[11px] font-semibold hover:bg-[#10251D] disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#B69A65]" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 text-[#B69A65]" />
                <span>{product.stock > 0 ? 'Add to Cart' : 'Unavailable'}</span>
              </>
            )}
          </button>

          <Link
            to={`/product/${product.slug}`}
            onClick={onNavigate}
            className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] hover:border-[#B69A65] text-[11px] font-semibold text-[#263B32] inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <span>View Product</span>
            <ArrowRight className="w-3 h-3 text-[#B69A65]" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function InlineOrderVerificationCard({
  onVerified,
}: {
  onVerified: (order: ChatVerifiedOrderSummary) => void;
}) {
  const { authToken, products, settings, user } = useStore();
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await safeFetchJson<{
        verified?: boolean;
        order?: ChatVerifiedOrderSummary;
        error?: string;
      }>('/api/chat/order-lookup', {
        method: 'POST',
        headers,
        body: JSON.stringify({ orderId: orderId.trim(), phone: phone.trim() }),
      });

      if (res.isStaticFallback) {
        const lookup = performVerifiedOrderLookup(
          {
            products,
            settings,
            discountCodes: INITIAL_DISCOUNT_CODES,
            orders: getLocalOrders(),
            users: getLocalUsers(),
          },
          { orderId: orderId.trim(), phone: phone.trim(), userId: user?.id || null }
        );
        if (!lookup.ok) {
          setError(lookup.error);
          return;
        }
        onVerified(lookup.order);
        return;
      }

      if (!res.ok || !res.data?.verified || !res.data?.order) {
        setError(res.error || 'Could not verify those order details.');
        return;
      }
      onVerified(res.data.order);
    } catch {
      setError('Network error checking order status. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E8DDCC] rounded-xl p-3 space-y-2.5"
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#263B32]">
        <ShieldCheck className="w-4 h-4 text-[#B69A65]" />
        <span>Verify Order Details</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          required
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Order ID (e.g. AT-1001)"
          className="h-9 px-2.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs text-[#252525] focus:outline-none focus:border-[#B69A65]"
        />
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Registered Phone (0300...)"
          className="h-9 px-2.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs text-[#252525] focus:outline-none focus:border-[#B69A65]"
        />
      </div>
      {error && <p className="text-[11px] text-[#ba1a1a] leading-snug">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[36px] rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5"
      >
        <PackageSearch className="w-3.5 h-3.5 text-[#B69A65]" />
        <span>{submitting ? 'Verifying...' : 'Check Verified Order Status'}</span>
      </button>
    </form>
  );
}

function VerifiedOrderSummaryCard({ order }: { order: ChatVerifiedOrderSummary }) {
  return (
    <div className="bg-white border border-[#E8DDCC] rounded-xl p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E8DDCC]/70">
        <span className="font-serif text-sm font-semibold text-[#263B32]">
          Order {order.orderNumber}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#725B2C]">
          {order.orderStatus}
        </span>
      </div>
      <div className="space-y-1 text-[11.5px] text-[#57534E]">
        <p>
          <strong className="text-[#263B32]">Date:</strong>{' '}
          {new Date(order.orderDate).toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </p>
        <p>
          <strong className="text-[#263B32]">Payment:</strong> {order.paymentStatus.replace('_', ' ')} (
          {order.paymentMethod.toUpperCase()})
        </p>
        <p>
          <strong className="text-[#263B32]">Delivery Status:</strong> {order.deliveryStatus}
        </p>
      </div>
      <div className="pt-1.5 border-t border-[#E8DDCC]/70 space-y-1">
        {order.itemsSummary.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#252525] truncate">
              {item.quantity} × {item.name} ({item.selectedSize})
            </span>
            <span className="font-semibold text-[#263B32] tabular-nums shrink-0">
              {formatPKR(item.lineTotal)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-1 text-xs font-semibold text-[#263B32] tabular-nums">
          <span>Order Total</span>
          <span>{formatPKR(order.total)}</span>
        </div>
      </div>
    </div>
  );
}

interface AiShoppingAssistantProps {
  minimized: boolean;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
}

export function AiShoppingAssistant({
  minimized,
  onMinimize,
  onRestore,
  onClose,
}: AiShoppingAssistantProps) {
  const {
    products,
    cart,
    appliedCoupon,
    settings,
    authToken,
    user,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    setCartOpen,
  } = useStore();
  const navigate = useNavigate();

  const createWelcomeMessage = (): ChatUiMessage => ({
    id: 'msg-welcome',
    role: 'assistant',
    text: WELCOME_MESSAGE_TEXT,
    timestamp: nowTimestamp(),
  });

  const [messages, setMessages] = useState<ChatUiMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatUiMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) => ({ ...m, isStreaming: false }));
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [createWelcomeMessage()];
  });

  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore quota
    }
  }, [messages]);

  useEffect(() => {
    if (!minimized && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, statusLabel, minimized]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !minimized) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [minimized, onClose]);

  const buildWhatsAppSupportUrl = useCallback(
    (customSummary?: string) => {
      const cleanPhone = settings.whatsappBusinessNumber.replace(/[^0-9]/g, '') || '923001234567';
      const lastCustomerMsg = [...messages].reverse().find((m) => m.role === 'user')?.text;
      const summaryText =
        customSummary ||
        (lastCustomerMsg
          ? `Hello Ash & Treasures, I was chatting with your AI Assistant and would like to talk to a human advisor. My question: "${lastCustomerMsg.slice(
              0,
              220
            )}"`
          : 'Hello Ash & Treasures, I would like to speak with a human gemstone advisor for assistance.');
      return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(summaryText)}`;
    },
    [messages, settings.whatsappBusinessNumber]
  );

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    setSending(false);
    setStatusLabel('');
    setMessages([createWelcomeMessage()]);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  };

  const handleSendMessage = useCallback(
    async (textToSend?: string) => {
      const clean = (textToSend ?? inputValue).trim();
      if (!clean || sending) return;

      if (!textToSend) setInputValue('');

      const userMsg: ChatUiMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: clean,
        timestamp: nowTimestamp(),
      };

      const assistantPlaceholderId = `ast-${Date.now() + 1}`;
      const assistantPlaceholder: ChatUiMessage = {
        id: assistantPlaceholderId,
        role: 'assistant',
        text: '',
        timestamp: nowTimestamp(),
        isStreaming: true,
      };

      const historyPayload: ChatHistoryTurn[] = messages
        .filter((m) => m.id !== 'msg-welcome' && !m.isError && m.text.trim())
        .slice(-14)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text,
          recommendedProductIds: m.products?.map((p) => p.id),
        }));

      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setSending(true);
      setStatusLabel('Connecting to Ash & Treasures consultant...');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        };
        if (authToken) headers.Authorization = `Bearer ${authToken}`;

        const cartPayload = cart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedSize: i.selectedSize,
          selectedColor: i.selectedColor,
        }));

        const runClientFallback = () => {
          const payload = generateStoreAssistantReply(
            {
              products,
              settings,
              discountCodes: INITIAL_DISCOUNT_CODES,
              orders: getLocalOrders(),
              users: getLocalUsers(),
            },
            {
              message: clean,
              history: historyPayload,
              cartItems: cartPayload,
              couponCode: appliedCoupon?.code,
              userId: user?.id || null,
            }
          );
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholderId
                ? {
                    ...m,
                    text: payload.text,
                    products: payload.products.length > 0 ? payload.products : undefined,
                    cartProposal: payload.cartProposal || undefined,
                    cartSummary: payload.cartSummary || undefined,
                    showCheckoutAction: payload.showCheckoutAction,
                    verifiedOrder: payload.verifiedOrder || undefined,
                    needsOrderVerification: payload.needsOrderVerification,
                    humanSupportSummary: payload.humanSupportSummary || undefined,
                    isStreaming: false,
                  }
                : m
            )
          );
        };

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            message: clean,
            history: historyPayload,
            cartItems: cartPayload,
            couponCode: appliedCoupon?.code,
            stream: true,
          }),
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const isStaticHtmlOrMissing =
          res.status === 404 || res.status === 405 || contentType.includes('text/html');

        if (isStaticHtmlOrMissing) {
          runClientFallback();
          return;
        }

        if (!res.ok) {
          let errText = 'Unable to reach Ash & Treasures AI Assistant right now.';
          if (contentType.includes('application/json')) {
            try {
              const errJson = await res.json();
              if (errJson.error) errText = errJson.error;
            } catch {
              // ignore
            }
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholderId
                ? {
                    ...m,
                    text: errText,
                    isError: true,
                    isStreaming: false,
                    humanSupportSummary: clean,
                  }
                : m
            )
          );
          return;
        }

        if (!contentType.includes('text/event-stream') || !res.body) {
          if (!contentType.includes('application/json')) {
            runClientFallback();
            return;
          }
          const data = await res.json();
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholderId
                ? {
                    ...m,
                    text: data.text || '',
                    products: data.products,
                    cartProposal: data.cartProposal,
                    cartSummary: data.cartSummary,
                    showCheckoutAction: Boolean(data.showCheckoutAction),
                    verifiedOrder: data.verifiedOrder,
                    needsOrderVerification: Boolean(data.needsOrderVerification),
                    humanSupportSummary: data.humanSupportSummary || undefined,
                    isStreaming: false,
                  }
                : m
            )
          );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processEventBlock = (block: string) => {
          const lines = block.split('\n');
          let eventType = 'message';
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;
          const rawJson = dataLines.join('\n');
          try {
            const parsed = JSON.parse(rawJson);
            if (eventType === 'status' && typeof parsed.label === 'string') {
              setStatusLabel(parsed.label);
            } else if (eventType === 'delta' && typeof parsed.text === 'string') {
              setStatusLabel('');
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, text: m.text + parsed.text }
                    : m
                )
              );
            } else if (eventType === 'metadata') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        text: m.text.trim() ? m.text : parsed.text || '',
                        products: Array.isArray(parsed.products) ? parsed.products : undefined,
                        cartProposal: parsed.cartProposal || undefined,
                        cartSummary: parsed.cartSummary || undefined,
                        showCheckoutAction: Boolean(parsed.showCheckoutAction),
                        verifiedOrder: parsed.verifiedOrder || undefined,
                        needsOrderVerification: Boolean(parsed.needsOrderVerification),
                        humanSupportSummary: parsed.humanSupportSummary || undefined,
                        isStreaming: false,
                      }
                    : m
                )
              );
            } else if (eventType === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        text: parsed.error || 'Could not complete request.',
                        isError: true,
                        isStreaming: false,
                        humanSupportSummary: clean,
                      }
                    : m
                )
              );
            }
          } catch {
            // ignore malformed frame
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';
          for (const block of blocks) {
            if (block.trim()) processEventBlock(block);
          }
        }
        if (buffer.trim()) processEventBlock(buffer);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        const payload = generateStoreAssistantReply(
          {
            products,
            settings,
            discountCodes: INITIAL_DISCOUNT_CODES,
            orders: getLocalOrders(),
            users: getLocalUsers(),
          },
          {
            message: clean,
            history: historyPayload,
            cartItems: cart.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              selectedSize: i.selectedSize,
              selectedColor: i.selectedColor,
            })),
            couponCode: appliedCoupon?.code,
            userId: user?.id || null,
          }
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantPlaceholderId
              ? {
                  ...m,
                  text: payload.text,
                  products: payload.products.length > 0 ? payload.products : undefined,
                  cartProposal: payload.cartProposal || undefined,
                  cartSummary: payload.cartSummary || undefined,
                  showCheckoutAction: payload.showCheckoutAction,
                  verifiedOrder: payload.verifiedOrder || undefined,
                  needsOrderVerification: payload.needsOrderVerification,
                  humanSupportSummary: payload.humanSupportSummary || undefined,
                  isStreaming: false,
                }
              : m
          )
        );
      } finally {
        setSending(false);
        setStatusLabel('');
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantPlaceholderId ? { ...m, isStreaming: false } : m))
        );
      }
    },
    [inputValue, sending, messages, authToken, cart, appliedCoupon?.code, products, settings, user?.id]
  );

  const handleConfirmProposal = (messageId: string, proposal: ChatCartActionProposal) => {
    const { product, actionType, quantity, selectedSize, selectedColor } = proposal;
    if (actionType === 'add') {
      if (product.stock < quantity) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            role: 'assistant',
            text: `Sorry, only ${product.stock} unit(s) of ${product.name} are available right now.`,
            timestamp: nowTimestamp(),
            isError: true,
          },
        ]);
        return;
      }
      addToCart(product, quantity, selectedSize, selectedColor, false);
    } else if (actionType === 'update') {
      updateCartQuantity(product.id, selectedSize, selectedColor, quantity);
    } else if (actionType === 'remove') {
      removeFromCart(product.id, selectedSize, selectedColor);
    }

    const confirmText =
      actionType === 'add'
        ? `Certainly! I've added ${quantity} × ${product.name} (${selectedSize}) to your shopping cart.`
        : actionType === 'update'
        ? `Updated ${product.name} (${selectedSize}) quantity to ${quantity} in your shopping cart.`
        : `Removed ${product.name} (${selectedSize}) from your shopping cart.`;

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === messageId && m.cartProposal
          ? { ...m, cartProposal: { ...m.cartProposal, status: 'confirmed' as const } }
          : m
      ),
      {
        id: `cnf-${Date.now()}`,
        role: 'assistant',
        text: confirmText,
        timestamp: nowTimestamp(),
        showCheckoutAction: actionType !== 'remove',
      },
    ]);
  };

  const handleCancelProposal = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.cartProposal
          ? { ...m, cartProposal: { ...m.cartProposal, status: 'cancelled' as const } }
          : m
      )
    );
  };

  const handleProductAddedFromCard = (product: Product, size: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `add-${Date.now()}`,
        role: 'assistant',
        text: `Certainly! I've added ${product.name} (${size}) to your shopping cart.`,
        timestamp: nowTimestamp(),
        showCheckoutAction: true,
      },
    ]);
  };

  const handleVerifiedOrderResult = (messageId: string, order: ChatVerifiedOrderSummary) => {
    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === messageId ? { ...m, needsOrderVerification: false } : m
      ),
      {
        id: `ord-${Date.now()}`,
        role: 'assistant',
        text: `Verified details for Order ${order.orderNumber}:`,
        timestamp: nowTimestamp(),
        verifiedOrder: order,
      },
    ]);
  };

  const showWelcomeQuickReplies = useMemo(() => messages.length <= 1, [messages.length]);

  if (minimized) {
    return (
      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 sm:bottom-5 sm:right-5 z-[60]">
        <div className="flex items-center gap-1 bg-[#263B32] text-white border border-[#B69A65]/60 rounded-full pl-3.5 pr-1.5 py-1 shadow-xl">
          <button
            type="button"
            onClick={onRestore}
            className="flex items-center gap-2 text-xs font-semibold hover:text-[#E8DDCC] transition-colors min-h-[40px]"
          >
            <GemstoneAssistantMark className="w-4 h-4 text-[#B69A65]" />
            <span>Ash &amp; Treasures AI</span>
            <Maximize2 className="w-3.5 h-3.5 text-[#E8DDCC]" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#E8DDCC] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      role="dialog"
      aria-modal="true"
      aria-label="Ash & Treasures AI Assistant"
      className="fixed inset-2 sm:inset-auto sm:bottom-5 sm:right-5 z-[60] sm:w-[420px] max-w-[calc(100vw-1rem)] sm:max-w-[calc(100vw-2.5rem)] h-[calc(100dvh-1rem)] sm:h-[min(680px,calc(100dvh-2.5rem))] bg-[#F8F5EF] border border-[#E8DDCC] rounded-2xl boutique-shadow flex flex-col overflow-hidden"
    >
      {/* Header */}
      <header className="bg-[#263B32] text-white shrink-0 border-b border-[#B69A65]/30">
        <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#10251D] border border-[#B69A65]/50 flex items-center justify-center text-[#B69A65] shrink-0">
              <GemstoneAssistantMark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-sm sm:text-base font-medium leading-tight truncate">
                Ash &amp; Treasures AI
              </h2>
              <p className="text-[11px] text-[#E8DDCC]/90 truncate">
                Gemstone Jewellery Advisor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handleClearChat}
              title="Clear chat"
              aria-label="Clear chat conversation"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#E8DDCC] hover:text-white hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onMinimize}
              title="Minimize chat"
              aria-label="Minimize chat"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#E8DDCC] hover:text-white hover:bg-white/10 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close chat"
              aria-label="Close chat"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#E8DDCC] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dedicated Human WhatsApp Support Strip */}
        <div className="bg-[#10251D] px-3.5 sm:px-4 py-2 flex items-center justify-between gap-2 border-t border-white/10">
          <span className="text-[11px] text-[#E8DDCC]/85 truncate">
            Direct WhatsApp or custom quote?
          </span>
          <a
            href={buildWhatsAppSupportUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[30px] px-2.5 py-1 rounded-md bg-[#263B32] hover:bg-[#1a3a2d] border border-[#B69A65]/50 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquareHeart className="w-3.5 h-3.5 text-[#B69A65]" />
            <span>Talk to a Human</span>
          </a>
        </div>
      </header>

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 space-y-4 bg-[#F8F5EF]"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}
            >
              {/* Bubble */}
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                  isUser
                    ? 'bg-[#263B32] text-white rounded-br-sm'
                    : msg.isError
                    ? 'bg-[#ffdad6]/60 border border-[#ba1a1a]/25 text-[#252525] rounded-bl-sm'
                    : 'bg-white border border-[#E8DDCC] text-[#252525] rounded-bl-sm shadow-xs'
                }`}
              >
                {msg.text ? (
                  <FormattedChatText text={msg.text} isUser={isUser} />
                ) : (
                  <div className="flex items-center gap-1.5 py-1" aria-label="Assistant is typing">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B69A65] animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B69A65] animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B69A65] animate-bounce" />
                  </div>
                )}

                <div
                  className={`mt-1 text-[10px] tabular-nums ${
                    isUser ? 'text-[#E8DDCC]/80 text-right' : 'text-[#57534E]'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>

              {/* Interactive Product Cards */}
              {!isUser && msg.products && msg.products.length > 0 && (
                <div className="w-full space-y-2">
                  {msg.products.map((product) => (
                    <ChatProductCard
                      key={product.id}
                      product={product}
                      onNavigate={() => {
                        if (window.innerWidth < 640) onMinimize();
                      }}
                      onAddedToCart={handleProductAddedFromCard}
                    />
                  ))}
                </div>
              )}

              {/* Server-Validated Cart Action Confirmation Card */}
              {!isUser && msg.cartProposal && (
                <div className="w-full bg-white border border-[#B69A65]/60 rounded-xl p-3 space-y-2.5 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                      <SafeImage
                        src={msg.cartProposal.product.images[0]}
                        alt={msg.cartProposal.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#725B2C]">
                        {msg.cartProposal.actionType === 'add'
                          ? 'Confirm Add to Bag'
                          : msg.cartProposal.actionType === 'update'
                          ? 'Confirm Quantity Update'
                          : 'Confirm Item Removal'}
                      </p>
                      <p className="font-serif text-sm font-medium text-[#263B32] leading-snug">
                        {msg.cartProposal.summaryText}
                      </p>
                    </div>
                  </div>

                  {msg.cartProposal.status === 'confirmed' ? (
                    <div className="text-xs font-semibold text-[#263B32] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#263B32]" />
                      <span>Completed — shopping cart updated</span>
                    </div>
                  ) : msg.cartProposal.status === 'cancelled' ? (
                    <p className="text-xs text-[#57534E]">Action cancelled — bag unchanged.</p>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmProposal(msg.id, msg.cartProposal!)}
                        className="flex-1 min-h-[36px] px-3 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D] transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        {msg.cartProposal.actionType === 'remove' ? (
                          <Trash2 className="w-3.5 h-3.5 text-[#B69A65]" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-[#B69A65]" />
                        )}
                        <span>
                          {msg.cartProposal.actionType === 'remove'
                            ? 'Confirm Remove'
                            : 'Confirm & Update Cart'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelProposal(msg.id)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#57534E] hover:text-[#263B32]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Server-Verified Cart Summary Card */}
              {!isUser && msg.cartSummary && (
                <div className="w-full bg-white border border-[#E8DDCC] rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-semibold text-[#263B32] pb-1.5 border-b border-[#E8DDCC]/70">
                    <span>Shopping Bag Summary ({msg.cartSummary.itemCount})</span>
                    <span className="tabular-nums">{formatPKR(msg.cartSummary.total)}</span>
                  </div>
                  {msg.cartSummary.items.length === 0 ? (
                    <p className="text-[#57534E]">Your bag is currently empty.</p>
                  ) : (
                    <div className="space-y-1">
                      {msg.cartSummary.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between gap-2 text-[11.5px]">
                          <span className="truncate text-[#252525]">
                            {item.quantity} × {item.name} ({item.selectedSize})
                          </span>
                          <span className="tabular-nums font-medium text-[#263B32] shrink-0">
                            {formatPKR(item.lineTotal)}
                          </span>
                        </div>
                      ))}
                      <p className="text-[11px] text-[#57534E] pt-1">
                        {msg.cartSummary.shippingFee === 0
                          ? 'Free nationwide shipping unlocked'
                          : `Add ${formatPKR(
                              msg.cartSummary.remainingForFreeShipping
                            )} more for free shipping (current shipping: ${formatPKR(
                              msg.cartSummary.shippingFee
                            )})`}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Verified Order Card */}
              {!isUser && msg.verifiedOrder && (
                <div className="w-full">
                  <VerifiedOrderSummaryCard order={msg.verifiedOrder} />
                </div>
              )}

              {/* Inline Order Verification Mini-Form */}
              {!isUser && msg.needsOrderVerification && (
                <div className="w-full">
                  <InlineOrderVerificationCard
                    onVerified={(order) => handleVerifiedOrderResult(msg.id, order)}
                  />
                </div>
              )}

              {/* Quick Cart / Checkout Navigation */}
              {!isUser && msg.showCheckoutAction && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onMinimize();
                      setCartOpen(true);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E8DDCC] bg-white hover:border-[#B69A65] text-xs font-semibold text-[#263B32]"
                  >
                    View Shopping Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMinimize();
                      navigate('/checkout');
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#263B32] text-white hover:bg-[#10251D] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                  </button>
                </div>
              )}

              {/* Talk to a Human WhatsApp Escalation Card */}
              {!isUser && msg.humanSupportSummary && (
                <a
                  href={buildWhatsAppSupportUrl(msg.humanSupportSummary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#263B32] text-white border border-[#B69A65]/50 hover:bg-[#10251D] transition-colors flex items-center justify-between gap-2 text-xs font-semibold"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-[#B69A65] shrink-0" />
                    <span>Talk to a Human on WhatsApp</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#E8DDCC] shrink-0" />
                </a>
              )}
            </div>
          );
        })}

        {/* Status Indicator During Tool Lookup */}
        {sending && statusLabel && (
          <div className="text-[11px] font-medium text-[#725B2C] px-1">{statusLabel}</div>
        )}

        {/* Quick Questions Prompt Grid */}
        {showWelcomeQuickReplies && !sending && (
          <div className="pt-1 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
              Suggested Questions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-[#E8DDCC] hover:border-[#B69A65] hover:bg-[#FCF9F3] text-xs font-medium text-[#263B32] text-left transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Input Composer */}
      <div className="bg-white border-t border-[#E8DDCC] p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            ref={inputRef}
            rows={1}
            maxLength={1000}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Ask about gemstones, gifts, or orders..."
            aria-label="Message Ash & Treasures AI Assistant"
            className="flex-1 min-w-0 max-h-28 px-3 py-2.5 rounded-xl border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm text-[#252525] placeholder:text-[#57534E]/75 resize-none focus:outline-none focus:border-[#B69A65]"
          />
          <button
            type="submit"
            disabled={sending || !inputValue.trim()}
            aria-label="Send message"
            className="w-11 h-11 rounded-xl bg-[#263B32] text-white hover:bg-[#10251D] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4 text-[#B69A65]" />
          </button>
        </form>
        <div className="flex items-center justify-between gap-2 mt-1.5 px-0.5 text-[10.5px] text-[#57534E]">
          <span>Live prices &amp; stock from Ash &amp; Treasures</span>
          <a
            href={buildWhatsAppSupportUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#263B32] hover:underline whitespace-nowrap"
          >
            Talk to a Human
          </a>
        </div>
      </div>
    </motion.div>
  );
}
