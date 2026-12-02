import type {
  CartItem,
  ChatCartActionProposal,
  ChatCartItemInput,
  ChatCartSummary,
  ChatHistoryTurn,
  ChatVerifiedOrderSummary,
  DiscountCode,
  Order,
  OrderStatus,
  Product,
  StoreSettings,
} from '../types';

export interface MinimalUserRecord {
  id: string;
  phone: string;
}

export interface StoreKnowledgeSnapshot {
  products: Product[];
  settings: StoreSettings;
  discountCodes: DiscountCode[];
  orders: Order[];
  users: MinimalUserRecord[];
}

export type DetectedLanguage = 'urdu' | 'roman_urdu' | 'english';

function createProposalId(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return `prop-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `prop-${Math.random().toString(36).slice(2, 10)}`;
}

const ROMAN_URDU_HINT_WORDS = new Set([
  'kya',
  'kia',
  'mujhe',
  'mujhay',
  'mujh',
  'aap',
  'ap',
  'ke',
  'ki',
  'ka',
  'ko',
  'hai',
  'hain',
  'han',
  'chahiye',
  'chaheye',
  'chahye',
  'dikha',
  'dikhain',
  'dikhao',
  'dein',
  'den',
  'rupay',
  'rupees',
  'rupai',
  'hazaar',
  'hazar',
  'kam',
  'zyada',
  'ziada',
  'koi',
  'acha',
  'achi',
  'achay',
  'behtareen',
  'mardon',
  'khawateen',
  'biwi',
  'behn',
  'bhai',
  'shukriya',
  'meharbani',
  'paas',
  'pas',
  'qimat',
  'qeemat',
  'kitne',
  'kitni',
  'kitna',
  'mera',
  'meri',
  'mere',
  'wapis',
  'wapsi',
  'bataen',
  'batain',
  'batao',
  'salam',
  'assalam',
  'walaikum',
  'tohfa',
  'kaise',
  'khareed',
  'mangwa',
  'pehla',
  'doosra',
  'teesra',
]);

export function detectLanguage(text: string): DetectedLanguage {
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
    return 'urdu';
  }
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  let matches = 0;
  for (const token of tokens) {
    if (ROMAN_URDU_HINT_WORDS.has(token)) matches += 1;
  }
  if (matches >= 2 || (tokens.length <= 5 && matches >= 1)) {
    return 'roman_urdu';
  }
  return 'english';
}

function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

function normalizePakistanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92') && digits.length >= 12) {
    return digits.slice(-10);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return digits.slice(1);
  }
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

function computeDiscount(subtotal: number, coupon?: DiscountCode): number {
  if (!coupon || !coupon.active) return 0;
  if (subtotal < coupon.minOrderAmount) return 0;
  if (coupon.type === 'percentage') {
    return Math.min(subtotal, Math.round((subtotal * coupon.value) / 100));
  }
  return Math.min(subtotal, coupon.value);
}

const DELIVERY_MILESTONE: Record<OrderStatus, string> = {
  pending: 'Order received — awaiting confirmation before dispatch.',
  confirmed: 'Confirmed — inspecting & gift-packing your pieces at our Lahore atelier.',
  processing: 'Preparing for courier handover with cushioned protective packaging.',
  shipped: 'Dispatched via insured nationwide courier service.',
  delivered: 'Delivered to recipient.',
  cancelled: 'Order cancelled.',
};

export function performVerifiedOrderLookup(
  snapshot: StoreKnowledgeSnapshot,
  params: {
    orderId: string;
    phone?: string;
    userId?: string | null;
  }
):
  | { ok: true; order: ChatVerifiedOrderSummary }
  | {
      ok: false;
      statusCode: number;
      needsVerification?: boolean;
      error: string;
    } {
  const cleanOrderId = params.orderId.trim().toUpperCase();
  if (!cleanOrderId || cleanOrderId.length > 40) {
    return {
      ok: false,
      statusCode: 400,
      needsVerification: true,
      error: 'Please provide a valid Order ID (for example, AT-1001).',
    };
  }

  const order = snapshot.orders.find(
    (o) => o.orderNumber.toUpperCase() === cleanOrderId || o.id.toUpperCase() === cleanOrderId
  );

  const normalizedInputPhone = normalizePakistanPhone(params.phone || '');
  const isOwnerByAccount = Boolean(
    params.userId &&
      order &&
      (order.userId === params.userId ||
        (() => {
          const usr = snapshot.users.find((u) => u.id === params.userId);
          if (!usr) return false;
          const userPhone = normalizePakistanPhone(usr.phone);
          return (
            Boolean(userPhone) &&
            (userPhone === normalizePakistanPhone(order.customer.phone) ||
              userPhone === normalizePakistanPhone(order.customer.whatsapp))
          );
        })())
  );

  if (!isOwnerByAccount && (!normalizedInputPhone || normalizedInputPhone.length < 9)) {
    return {
      ok: false,
      statusCode: 400,
      needsVerification: true,
      error:
        'For your privacy and security, please provide both your Order ID and the registered phone number used when placing the order.',
    };
  }

  if (!order) {
    return {
      ok: false,
      statusCode: 404,
      needsVerification: true,
      error:
        'We could not verify an order matching that Order ID and phone number. Please double-check both details or speak with our team on WhatsApp.',
    };
  }

  const orderPhone = normalizePakistanPhone(order.customer.phone);
  const orderWhatsapp = normalizePakistanPhone(order.customer.whatsapp);
  const phoneMatches =
    Boolean(normalizedInputPhone) &&
    (normalizedInputPhone === orderPhone || normalizedInputPhone === orderWhatsapp);

  if (!isOwnerByAccount && !phoneMatches) {
    return {
      ok: false,
      statusCode: 404,
      needsVerification: true,
      error:
        'We could not verify an order matching that Order ID and phone number. Please double-check both details or speak with our team on WhatsApp.',
    };
  }

  return {
    ok: true,
    order: {
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      deliveryStatus: DELIVERY_MILESTONE[order.status] || 'In transit',
      estimatedDeliveryText: snapshot.settings.estimatedDeliveryText,
      itemsSummary: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        lineTotal: item.lineTotal,
      })),
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      shippingFee: order.shippingFee,
      total: order.total,
    },
  };
}

export function buildAuthoritativeCartSummary(
  snapshot: StoreKnowledgeSnapshot,
  cartItemsInput: ChatCartItemInput[],
  couponCode?: string
): ChatCartSummary {
  const normalizedItems: ChatCartSummary['items'] = [];

  for (const raw of cartItemsInput) {
    if (!raw || typeof raw.productId !== 'string') continue;
    const product = snapshot.products.find(
      (p) => p.id === raw.productId || p.slug === raw.productId
    );
    if (!product) continue;
    const quantity = Math.max(1, Math.min(25, Math.floor(Number(raw.quantity) || 1)));
    const selectedSize =
      raw.selectedSize && product.sizes.includes(raw.selectedSize)
        ? raw.selectedSize
        : product.sizes[0] || 'Standard';
    const selectedColor =
      raw.selectedColor && product.colors.includes(raw.selectedColor)
        ? raw.selectedColor
        : product.colors[0] || 'Natural';

    normalizedItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      gemstone: product.gemstone,
      image: product.images[0] || '',
      quantity,
      unitPrice: product.price,
      lineTotal: product.price * quantity,
      selectedSize,
      selectedColor,
      inStock: product.stock >= quantity,
      availableStock: product.stock,
    });
  }

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const coupon = couponCode?.trim()
    ? snapshot.discountCodes.find(
        (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.active
      )
    : undefined;
  const discountAmount = computeDiscount(subtotal, coupon);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    normalizedItems.length === 0
      ? 0
      : discountedSubtotal >= snapshot.settings.freeShippingThreshold
      ? 0
      : snapshot.settings.shippingFee;
  const remainingForFreeShipping = Math.max(
    0,
    snapshot.settings.freeShippingThreshold - discountedSubtotal
  );

  return {
    itemCount: normalizedItems.reduce((sum, i) => sum + i.quantity, 0),
    items: normalizedItems,
    subtotal,
    discountCode: discountAmount > 0 && coupon ? coupon.code : undefined,
    discountAmount,
    shippingFee,
    freeShippingThreshold: snapshot.settings.freeShippingThreshold,
    remainingForFreeShipping,
    total: discountedSubtotal + shippingFee,
  };
}

const SEARCH_SYNONYM_MAP: Array<[RegExp, string[]]> = [
  [/\b(neela|nila|blue|azure|royal|sky|cobalt|نازلی|نیلا)\b/i, ['lapis lazuli', 'chalcedony', 'k2', 'blue']],
  [/\b(hara|sabz|green|forest|emerald|سبز|ہرا)\b/i, ['jade', 'green jasper', 'nephrite', 'gua sha']],
  [/\b(laal|lal|red|terracotta|surkh|لال|سرخ)\b/i, ['red jasper', 'terracotta']],
  [/\b(gulabi|pink|lilac|purple|jamni|rose|گلابی)\b/i, ['kunzite', 'lilac']],
  [/\b(mard|mardon|men|mens|man|him|husband|bhai|father|abbu|boyfriend|groom|مرد)\b/i, ['men']],
  [/\b(aurat|khawateen|women|womens|woman|her|wife|biwi|behn|mother|ammi|girlfriend|bride|خواتین)\b/i, ['women']],
  [/\b(haath|kalai|bracelet|bracelets|kangan|kara|wrist|بریسلٹ)\b/i, ['bracelet', 'beads']],
  [/\b(gala|haar|necklace|necklaces|chain|locket|pendant|pendants|ہار)\b/i, ['necklace', 'pendant']],
  [/\b(kaan|kan|earring|earrings|jhumka|topas|tops|drop|بالیاں)\b/i, ['earring']],
  [/\b(angoothi|anguthi|ring|rings|challa|signet|انگوٹھی)\b/i, ['ring', 'signet']],
  [/\b(beads|bead|tasbih|loose|strand)\b/i, ['beads', 'bracelet']],
  [/\b(sajawat|decor|desk|home|office|sculpture|obelisk|monolith|stone art|wellness|gua sha|guasha|facial|massage|palm|bookend|coaster|سجاوٹ)\b/i, ['stone-art', 'gua sha', 'sculpture', 'obelisk']],
];

interface ParsedFilters {
  collection?: 'women' | 'men' | 'stone-art' | 'unisex';
  categoryKeywords: string[];
  gemstoneKeywords: string[];
  maxPricePKR?: number;
  minPricePKR?: number;
  wantsRange?: boolean;
}

function parseQueryFilters(message: string): ParsedFilters {
  const lower = message.toLowerCase();
  const filters: ParsedFilters = {
    categoryKeywords: [],
    gemstoneKeywords: [],
  };

  if (/\b(men|mens|men's|mard|mardon|him|husband|brother|bhai|father|abbu|boyfriend|groom|مرد)\b/i.test(message)) {
    filters.collection = 'men';
  } else if (/\b(women|womens|women's|khawateen|aurat|her|wife|biwi|mother|ammi|sister|behn|girlfriend|bride|خواتین)\b/i.test(message)) {
    filters.collection = 'women';
  } else if (/\b(stone[\s-]?art|gua[\s-]?sha|guasha|obelisk|sculpture|decor|desk|interior|monolith|coaster|bookend)\b/i.test(message)) {
    filters.collection = 'stone-art';
  }

  if (/\b(bracelet|bracelets|بریسلٹ|kalai|kangan|cuff)\b/i.test(message)) filters.categoryKeywords.push('bracelet');
  if (/\b(necklace|necklaces|haar|ہار|choker)\b/i.test(message)) filters.categoryKeywords.push('necklace');
  if (/\b(pendant|pendants|locket)\b/i.test(message)) filters.categoryKeywords.push('pendant');
  if (/\b(earring|earrings|tops|drop|studs|hoops|بالیاں)\b/i.test(message)) filters.categoryKeywords.push('earring');
  if (/\b(ring|rings|signet|angoothi|anguthi|انگوٹھی)\b/i.test(message)) filters.categoryKeywords.push('ring');
  if (/\b(bead|beads|strand|tasbih)\b/i.test(message)) filters.categoryKeywords.push('bead');
  if (/\b(gua[\s-]?sha|guasha|facial|roller)\b/i.test(message)) filters.categoryKeywords.push('gua sha');
  if (/\b(stone[\s-]?art|obelisk|sculpture|desk|monolith|decor|coaster|bookend|palm stone)\b/i.test(message)) filters.categoryKeywords.push('stone art');

  if (/lapis|lazuli|لاپس/i.test(message)) filters.gemstoneKeywords.push('lapis lazuli');
  if (/nephrite|jade|جیڈ/i.test(message)) filters.gemstoneKeywords.push('nephrite jade');
  if (/\bk2\b|azurite|karakoram/i.test(message)) filters.gemstoneKeywords.push('k2 jasper');
  if (/chalcedony|turkish blue/i.test(message)) filters.gemstoneKeywords.push('chalcedony');
  if (/red jasper|terracotta/i.test(message)) filters.gemstoneKeywords.push('red jasper');
  if (/green jasper/i.test(message)) filters.gemstoneKeywords.push('green jasper');
  if (/kunzite|lilac/i.test(message)) filters.gemstoneKeywords.push('kunzite');
  if (/jasper/i.test(message) && filters.gemstoneKeywords.length === 0) filters.gemstoneKeywords.push('jasper');

  const normalizedNumText = lower.replace(/(\d),(\d{3})/g, '$1$2');
  const betweenMatch = normalizedNumText.match(/(?:between|from)\s*(?:rs\.?|pkr)?\s*(\d+(?:\.\d+)?)\s*(k|hazar|hazaar)?\s*(?:and|to|-)\s*(?:rs\.?|pkr)?\s*(\d+(?:\.\d+)?)\s*(k|hazar|hazaar)?/i);
  if (betweenMatch) {
    const low = Number(betweenMatch[1]) * (betweenMatch[2] ? 1000 : 1);
    const high = Number(betweenMatch[3]) * (betweenMatch[4] ? 1000 : 1);
    if (Number.isFinite(low) && Number.isFinite(high)) {
      filters.minPricePKR = Math.min(low, high);
      filters.maxPricePKR = Math.max(low, high);
    }
  } else {
    const maxMatch =
      normalizedNumText.match(/(?:under|below|less than|within|max|up to|upto|budget(?: of| is)?|around)\s*(?:rs\.?|pkr)?\s*(\d+(?:\.\d+)?)\s*(k|hazar|hazaar)?/i) ||
      normalizedNumText.match(/(?:rs\.?|pkr)?\s*(\d+(?:\.\d+)?)\s*(k|hazar|hazaar|rupay|rupees)?\s*(?:se\s*kam|say\s*kam|se\s*neeche|ke\s*andar|سے\s*کم|تک)/i);
    if (maxMatch) {
      const val = Number(maxMatch[1]) * (maxMatch[2] && /^(k|hazar|hazaar)/i.test(maxMatch[2]) ? 1000 : 1);
      if (Number.isFinite(val) && val > 100) {
        filters.maxPricePKR = val;
      }
    } else if (/تین ہزار|3\s*ہزار/.test(message)) {
      filters.maxPricePKR = 3000;
    } else if (/پانچ ہزار|5\s*ہزار/.test(message)) {
      filters.maxPricePKR = 5000;
    }
  }

  filters.wantsRange = /\b(range|price range|prices|cost|starting from|how much|collections?|categories|what do you sell|explore|catalogue|catalog|bestsellers?)\b/i.test(
    lower
  );

  return filters;
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'what',
  'which',
  'who',
  'how',
  'do',
  'does',
  'did',
  'you',
  'your',
  'have',
  'has',
  'for',
  'to',
  'of',
  'in',
  'on',
  'with',
  'and',
  'or',
  'this',
  'that',
  'it',
  'its',
  'me',
  'my',
  'can',
  'i',
  'tell',
  'about',
  'more',
  'show',
  'find',
  'want',
  'looking',
  'need',
  'please',
  'buy',
  'order',
  'add',
  'cart',
  'bag',
  'price',
  'details',
  'detail',
  'used',
  'use',
  'range',
  'any',
  'some',
  'best',
  'good',
  'product',
  'products',
  'piece',
  'pieces',
  'item',
  'items',
  'one',
  'first',
  'second',
  'third',
  'last',
  'under',
  'below',
  'from',
]);

function searchWebsiteCatalog(
  snapshot: StoreKnowledgeSnapshot,
  message: string,
  filters: ParsedFilters,
  limit = 5
): {
  matches: Product[];
  lowestHigherBudget: Product[];
  allCategoryPool: Product[];
} {
  const expandedTerms = new Set<string>();

  const words = message
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  for (const w of words) expandedTerms.add(w);
  for (const [pattern, synonyms] of SEARCH_SYNONYM_MAP) {
    if (pattern.test(message)) {
      for (const syn of synonyms) expandedTerms.add(syn);
    }
  }

  let pool = snapshot.products.filter((p) => {
    if (filters.collection) {
      const col = p.collection.toLowerCase();
      const match =
        col === filters.collection ||
        (filters.collection === 'men' && col === 'unisex') ||
        (filters.collection === 'women' && col === 'unisex');
      if (!match) return false;
    }
    if (filters.categoryKeywords.length > 0) {
      const cat = p.category.toLowerCase();
      const nameLower = p.name.toLowerCase();
      const hit = filters.categoryKeywords.some(
        (kw) =>
          cat.includes(kw) ||
          nameLower.includes(kw) ||
          (kw === 'pendant' && cat.includes('necklace')) ||
          (kw === 'stone art' && (cat.includes('stone art') || cat.includes('gua sha')))
      );
      if (!hit) return false;
    }
    if (filters.gemstoneKeywords.length > 0) {
      const gem = p.gemstone.toLowerCase();
      const hit = filters.gemstoneKeywords.some((kw) => gem.includes(kw));
      if (!hit) return false;
    }
    return true;
  });

  if (
    pool.length === 0 &&
    (filters.collection || filters.categoryKeywords.length > 0 || filters.gemstoneKeywords.length > 0)
  ) {
    pool = snapshot.products.filter((p) => {
      if (filters.gemstoneKeywords.length > 0) {
        if (!filters.gemstoneKeywords.some((kw) => p.gemstone.toLowerCase().includes(kw))) return false;
      }
      if (filters.categoryKeywords.length > 0) {
        const cat = p.category.toLowerCase();
        if (!filters.categoryKeywords.some((kw) => cat.includes(kw))) return false;
      }
      return true;
    });
  }

  const scoreProduct = (p: Product): number => {
    let score = p.isBestseller ? 0.5 : 0;
    const gem = p.gemstone.toLowerCase();
    const name = p.name.toLowerCase();
    const cat = p.category.toLowerCase();
    const desc = [
      p.shortDescription,
      p.description,
      p.provenance?.origin || '',
      p.usageAndMeaning?.howToUse || '',
      p.usageAndMeaning?.symbolismMeaning || '',
      ...p.colors,
    ]
      .join(' ')
      .toLowerCase();

    for (const term of expandedTerms) {
      if (gem.includes(term)) score += 6;
      else if (name.includes(term)) score += 5;
      else if (cat.includes(term)) score += 4;
      else if (desc.includes(term)) score += 1.5;
    }
    return score;
  };

  if (
    expandedTerms.size > 0 &&
    filters.categoryKeywords.length === 0 &&
    filters.gemstoneKeywords.length === 0 &&
    !filters.collection
  ) {
    const scored = pool
      .map((p) => ({ product: p, score: scoreProduct(p) }))
      .filter((x) => x.score >= 1.5)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.product.isBestseller) - Number(a.product.isBestseller) ||
          a.product.price - b.product.price
      );
    if (scored.length > 0) {
      pool = scored.map((s) => s.product);
    } else {
      pool = [...pool].sort(
        (a, b) => Number(b.isBestseller) - Number(a.isBestseller) || a.price - b.price
      );
    }
  } else {
    pool = [...pool].sort((a, b) => scoreProduct(b) - scoreProduct(a) || a.price - b.price);
  }

  const budgetFiltered = pool.filter((p) => {
    if (filters.maxPricePKR !== undefined && p.price > filters.maxPricePKR) return false;
    if (filters.minPricePKR !== undefined && p.price < filters.minPricePKR) return false;
    return true;
  });

  const matches = budgetFiltered.slice(0, limit);
  const lowestHigherBudget =
    matches.length === 0 ? [...pool].sort((a, b) => a.price - b.price).slice(0, 3) : [];

  return { matches, lowestHigherBudget, allCategoryPool: pool };
}

function getPreviouslyRecommendedProducts(
  snapshot: StoreKnowledgeSnapshot,
  history: ChatHistoryTurn[]
): Product[] {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const ids = history[i]?.recommendedProductIds;
    if (Array.isArray(ids) && ids.length > 0) {
      const resolved = ids
        .map((id) => snapshot.products.find((p) => p.id === id || p.slug === id))
        .filter((p): p is Product => Boolean(p));
      if (resolved.length > 0) return resolved;
    }
  }
  return [];
}

function resolveProductReference(
  snapshot: StoreKnowledgeSnapshot,
  message: string,
  history: ChatHistoryTurn[]
): Product | undefined {
  const lower = message.toLowerCase();

  let bestProduct: Product | undefined;
  let bestScore = 0;

  for (const p of snapshot.products) {
    let score = 0;
    const pName = p.name.toLowerCase();
    const pSlug = p.slug.toLowerCase();
    if (lower.includes(p.id.toLowerCase()) || lower.includes(pSlug) || lower.includes(pName)) {
      score += 20;
    } else {
      const nameTokens = pName
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
      for (const tok of nameTokens) {
        if (lower.includes(tok)) score += 3;
      }
      if (lower.includes(p.gemstone.toLowerCase())) score += 4;
      if (lower.includes(p.category.toLowerCase())) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestProduct = p;
    }
  }
  if (bestProduct && bestScore >= 6) {
    return bestProduct;
  }

  const prevProducts = getPreviouslyRecommendedProducts(snapshot, history);
  if (prevProducts.length > 0) {
    if (/\b(first|1st|pehla|pehli)\b/i.test(lower)) return prevProducts[0];
    if (/\b(second|2nd|doosra|doosri|dusra|dusri)\b/i.test(lower))
      return prevProducts[1] || prevProducts[0];
    if (/\b(third|3rd|teesra|teesri)\b/i.test(lower)) return prevProducts[2] || prevProducts[0];
    if (/\b(fourth|4th|chautha)\b/i.test(lower)) return prevProducts[3] || prevProducts[0];
    if (/\b(last|akhri)\b/i.test(lower)) return prevProducts[prevProducts.length - 1];
    if (/\b(cheapest|lowest|sabse sasta|sasta)\b/i.test(lower)) {
      return [...prevProducts].sort((a, b) => a.price - b.price)[0];
    }
    if (/\b(this|it|that one|yeh|ye|isko|ise|isay)\b/i.test(lower) || prevProducts.length === 1) {
      return prevProducts[0];
    }
  }

  return bestScore >= 4 ? bestProduct : undefined;
}

function extractRequestedSize(message: string, product: Product): string {
  const lower = message.toLowerCase();
  for (const size of product.sizes) {
    const sLower = size.toLowerCase();
    if (lower.includes(sLower)) return size;
    const prefix = sLower.split('(')[0].trim();
    if (
      prefix.length >= 2 &&
      new RegExp(`\\b${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower)
    ) {
      return size;
    }
    const mmOrInch = sLower.match(/(\d+(?:\.\d+)?)\s*(?:"|mm)/);
    if (mmOrInch && lower.includes(mmOrInch[1])) {
      return size;
    }
  }
  return product.sizes[0] || 'Standard';
}

function extractRequestedQuantity(message: string): number {
  const match =
    message.match(/\b(?:qty|quantity|set|make|update(?:\s+to)?|add|buy)\s*(\d{1,2})\b/i) ||
    message.match(/\b(\d{1,2})\s*(?:pcs?|pieces?|units?|items?)\b/i);
  if (match) {
    return Math.max(1, Math.min(25, Number(match[1])));
  }
  if (/\b(two|do)\b/i.test(message)) return 2;
  if (/\b(three|teen)\b/i.test(message)) return 3;
  return 1;
}

export interface AssistantResponsePayload {
  text: string;
  language: DetectedLanguage;
  products: Product[];
  cartProposal: ChatCartActionProposal | null;
  cartSummary: ChatCartSummary | null;
  showCheckoutAction: boolean;
  verifiedOrder: ChatVerifiedOrderSummary | null;
  needsOrderVerification: boolean;
  humanSupportSummary: string | null;
}

function formatProductDetailsReply(
  product: Product,
  lang: DetectedLanguage,
  focus: 'all' | 'usage' | 'size' | 'care'
): string {
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;
  const priceLine =
    product.originalPrice && product.originalPrice > product.price
      ? `${formatPKR(product.price)} *(was ${formatPKR(product.originalPrice)} — save ${discountPct}%)*`
      : formatPKR(product.price);
  const stockLine =
    product.stock <= 0
      ? 'Currently out of stock'
      : product.stock <= 5
      ? `In stock (${product.stock} left)`
      : `In stock (${product.stock} available)`;

  const header =
    lang === 'urdu'
      ? `**${product.name}** (${product.gemstone} · ${product.category})`
      : lang === 'roman_urdu'
      ? `**${product.name}** (${product.gemstone} · ${product.category}) ki mukammal tafseelat:`
      : `Here are the full details for **${product.name}** (${product.gemstone} · ${product.category}):`;

  const lines: string[] = [
    header,
    '',
    `- **Price:** ${priceLine}`,
    `- **Availability:** ${stockLine}`,
    `- **Available Sizes:** ${product.sizes.join(', ')}`,
    `- **Finish / Color:** ${product.colors.join(', ')}`,
    `- **Origin & Hardness:** ${product.provenance?.origin || 'Natural Mineral Deposit'} · ${
      product.provenance?.mohsHardness || '6.0 Mohs'
    } (${product.provenance?.treatment || 'Natural'})`,
  ];

  if (focus === 'all' || focus === 'usage') {
    if (product.usageAndMeaning) {
      lines.push('');
      lines.push(`**What It Is For & How to Use:**`);
      lines.push(`- ${product.usageAndMeaning.howToUse}`);
      lines.push(`- **Symbolism & Heritage:** ${product.usageAndMeaning.symbolismMeaning}`);
      lines.push(`- **Styling / Placement:** ${product.usageAndMeaning.placementOrStyling}`);
    } else {
      lines.push('');
      lines.push(product.description);
    }
  }

  if (focus === 'all' || focus === 'size') {
    if (product.sizeGuide) {
      lines.push('');
      lines.push(`**Size & Fit Guide:** ${product.sizeGuide}`);
    }
  }

  if (focus === 'all' || focus === 'care') {
    lines.push('');
    lines.push(`**Material & Care:** ${product.materialAndCare}`);
  }

  lines.push('');
  lines.push(
    lang === 'urdu'
      ? 'آپ نیچے دیے گئے کارڈ پر **Add to Bag** دبا کر یا مجھے **"Add this to my cart"** کہہ کر اسے بیگ میں شامل کر سکتے ہیں۔'
      : lang === 'roman_urdu'
      ? 'Aap neechay card par **Add to Bag** click kar sakte hain ya mujhe **"Add this to my cart"** bol dein to main size ke sath cart mein tayar kar doon ga.'
      : 'You can click **Add to Bag** on the card below or tell me **"Add this to my cart"** (with your preferred size) and I will prepare it for you.'
  );

  return lines.join('\n');
}

function composeCatalogRangeReply(
  snapshot: StoreKnowledgeSnapshot,
  lang: DetectedLanguage,
  filters: ParsedFilters,
  attachProducts = false
): AssistantResponsePayload {
  const inStock = snapshot.products.filter((p) => p.stock > 0);
  const { matches, lowestHigherBudget, allCategoryPool } = searchWebsiteCatalog(
    snapshot,
    [filters.collection || '', ...filters.categoryKeywords, ...filters.gemstoneKeywords].join(' '),
    filters,
    4
  );

  const poolForPrices =
    allCategoryPool.length > 0 ? allCategoryPool : inStock.length > 0 ? inStock : snapshot.products;
  const prices = poolForPrices.map((p) => p.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const categories = Array.from(new Set(poolForPrices.map((p) => p.category)));
  const gemstones = Array.from(new Set(poolForPrices.map((p) => p.gemstone)));
  const activeCoupons = snapshot.discountCodes.filter((c) => c.active);

  const displayed = attachProducts
    ? matches.length > 0
      ? matches
      : lowestHigherBudget.length > 0
      ? lowestHigherBudget
      : inStock.slice(0, 3)
    : [];

  if (lang === 'urdu') {
    return {
      text: [
        `**Ash & Treasures** کے کلیکشن میں قدرتی قیمتی پتھروں کے زیورات اور اسٹون آرٹ **${formatPKR(minPrice)}** سے **${formatPKR(maxPrice)}** تک دستیاب ہیں (**${poolForPrices.length}** منفرد ڈیزائن).`,
        '',
        `- **کیٹیگریز:** ${categories.join('، ')}`,
        `- **قدرتی جواہرات:** ${gemstones.join('، ')}`,
        `- **شپنگ:** ${formatPKR(snapshot.settings.freeShippingThreshold)} سے اوپر کے آرڈرز پر مفت شپنگ`,
        activeCoupons.length > 0
          ? `- **پرومو کوڈز:** ${activeCoupons.map((c) => `**${c.code}** (${c.description})`).join(' · ')}`
          : '',
        '',
        attachProducts
          ? 'نیچے موجود آئٹمز دیکھیں یا بتائیں آپ کو کون سا اسٹائل یا سائز پسند ہے!'
          : 'آپ بتائیں کس کے لیے دیکھ رہے ہیں (خواتین، مرد حضرات، یا گوا شا / اسٹون آرٹ) اور آپ کا بجٹ کیا ہے؟',
      ]
        .filter(Boolean)
        .join('\n'),
      language: lang,
      products: displayed,
      cartProposal: null,
      cartSummary: null,
      showCheckoutAction: false,
      verifiedOrder: null,
      needsOrderVerification: false,
      humanSupportSummary: null,
    };
  }

  if (lang === 'roman_urdu') {
    return {
      text: [
        `**Ash & Treasures** mein authentic natural gemstone jewellery aur stone art ki **${poolForPrices.length}** pieces ki range **${formatPKR(minPrice)}** se **${formatPKR(maxPrice)}** tak hai.`,
        '',
        `- **Categories:** ${categories.join(', ')}`,
        `- **Gemstones:** ${gemstones.join(', ')}`,
        `- **Delivery:** ${formatPKR(snapshot.settings.freeShippingThreshold)} se upar orders par **Free Nationwide Shipping**`,
        activeCoupons.length > 0
          ? `- **Active Promo Codes:** ${activeCoupons.map((c) => `**${c.code}** (${c.description})`).join(' · ')}`
          : '',
        '',
        attachProducts
          ? 'Neechay matches dekh lein ya batayein kis stone ya budget par focus karna hai!'
          : 'Batayein aap kis ke liye dekh rahe hain (men, women, ya gift / stone art) aur kis price range mein options dikhaoon?',
      ]
        .filter(Boolean)
        .join('\n'),
      language: lang,
      products: displayed,
      cartProposal: null,
      cartSummary: null,
      showCheckoutAction: false,
      verifiedOrder: null,
      needsOrderVerification: false,
      humanSupportSummary: null,
    };
  }

  return {
    text: [
      `Our **Ash & Treasures** collection spans **${formatPKR(minPrice)}** to **${formatPKR(maxPrice)}** across **${poolForPrices.length}** handcrafted natural stone pieces.`,
      '',
      `- **Categories:** ${categories.join(', ')}`,
      `- **Natural Gemstones:** ${gemstones.join(', ')}`,
      `- **Delivery & Returns:** Free shipping over ${formatPKR(snapshot.settings.freeShippingThreshold)} (${formatPKR(snapshot.settings.shippingFee)} standard) & ${snapshot.settings.returnWindowDays}-day returns`,
      activeCoupons.length > 0
        ? `- **Active Offers:** ${activeCoupons.map((c) => `**${c.code}** (${c.description})`).join(' · ')}`
        : '',
      '',
      attachProducts
        ? 'Here are the top pieces matching that—let me know which style, gemstone, or size you’d like to explore further.'
        : 'Which category or gemstone catches your eye (for example: bracelets, necklaces, pendants, rings, earrings, or Gua Sha & stone art), and do you have a target budget in mind?',
    ]
      .filter(Boolean)
      .join('\n'),
    language: lang,
    products: displayed,
    cartProposal: null,
    cartSummary: null,
    showCheckoutAction: false,
    verifiedOrder: null,
    needsOrderVerification: false,
    humanSupportSummary: null,
  };
}

function mergeDiscoveryContext(
  snapshot: StoreKnowledgeSnapshot,
  message: string,
  history: ChatHistoryTurn[]
): { effectiveMessage: string; mergedFilters: ParsedFilters } {
  const currentFilters = parseQueryFilters(message);
  const lower = message.toLowerCase().trim();
  const prevProducts = getPreviouslyRecommendedProducts(snapshot, history);

  if (prevProducts.length === 0 && history.length > 0) {
    const recentUserTurns = history
      .filter((t) => t.role === 'user')
      .slice(-3)
      .map((t) => t.text);

    for (let i = recentUserTurns.length - 1; i >= 0; i -= 1) {
      const pf = parseQueryFilters(recentUserTurns[i]);
      if (currentFilters.maxPricePKR === undefined && pf.maxPricePKR !== undefined) {
        currentFilters.maxPricePKR = pf.maxPricePKR;
      }
      if (currentFilters.minPricePKR === undefined && pf.minPricePKR !== undefined) {
        currentFilters.minPricePKR = pf.minPricePKR;
      }
      if (!currentFilters.collection && pf.collection) {
        currentFilters.collection = pf.collection;
      }
      if (currentFilters.categoryKeywords.length === 0 && pf.categoryKeywords.length > 0) {
        currentFilters.categoryKeywords = [...pf.categoryKeywords];
      }
      if (currentFilters.gemstoneKeywords.length === 0 && pf.gemstoneKeywords.length > 0) {
        currentFilters.gemstoneKeywords = [...pf.gemstoneKeywords];
      }
    }

    if (/^(?:yes|yeah|yep|sure|okay|ok|please|show me|show|haan|ji|bilkul|dikha dein|dikhao)\b/i.test(lower)) {
      const lastModel = [...history].reverse().find((t) => t.role === 'model');
      const contextStr = `${recentUserTurns.join(' ')} ${lastModel?.text || ''}`;
      const ctxFilters = parseQueryFilters(contextStr);
      if (!currentFilters.collection && ctxFilters.collection) currentFilters.collection = ctxFilters.collection;
      if (currentFilters.categoryKeywords.length === 0 && ctxFilters.categoryKeywords.length > 0) {
        currentFilters.categoryKeywords = ctxFilters.categoryKeywords;
      }
      if (currentFilters.gemstoneKeywords.length === 0 && ctxFilters.gemstoneKeywords.length > 0) {
        currentFilters.gemstoneKeywords = ctxFilters.gemstoneKeywords;
      }
      return { effectiveMessage: contextStr, mergedFilters: currentFilters };
    }
  }

  return { effectiveMessage: message, mergedFilters: currentFilters };
}

export function generateStoreAssistantReply(
  snapshot: StoreKnowledgeSnapshot,
  params: {
    message: string;
    history: ChatHistoryTurn[];
    cartItems: ChatCartItemInput[];
    couponCode?: string;
    userId: string | null;
  }
): AssistantResponsePayload {
  const { message, history, cartItems, couponCode, userId } = params;
  const lang = detectLanguage(message);
  const lower = message.toLowerCase().trim();

  const emptyBase = (
    text: string,
    overrides: Partial<AssistantResponsePayload> = {}
  ): AssistantResponsePayload => ({
    text,
    language: lang,
    products: [],
    cartProposal: null,
    cartSummary: null,
    showCheckoutAction: false,
    verifiedOrder: null,
    needsOrderVerification: false,
    humanSupportSummary: null,
    ...overrides,
  });

  // 1. Greeting — ask what the customer wants first (never blast product cards!)
  if (
    /^(?:hi|hello|hey|hii+|helo|salam|assalam(?:\s*o?\s*alaikum)?|assalamu\s*alaikum|aoa|slm|good\s*(?:morning|afternoon|evening)|how\s*are\s*you|kya\s*haal\s*hai|kaise\s*hain)\b[!.?\s]*$/i.test(
      lower
    )
  ) {
    return emptyBase(
      lang === 'roman_urdu'
        ? `Assalam-o-Alaikum! **Ash & Treasures** mein khush aamdeed.\n\nAap aaj kis cheez ki talash mein hain? Maslan:\n- Apne liye ya kisi ke gift ke liye gemstone jewellery\n- Carved stone art ya facial Gua Sha\n- Product details, sizing, promo codes, ya order tracking\n\nApni pasand, category ya budget batayein—main usi hisaab se guide karoon ga!`
        : lang === 'urdu'
        ? `وعلیکم السلام! **Ash & Treasures** میں خوش آمدید۔\n\nآج آپ کس چیز کی تلاش میں ہیں؟\n- اپنے لیے یا تحفے کے لیے قدرتی جواہرات کے زیورات\n- اسٹون آرٹ یا گوا شا (Gua Sha)\n- پروڈکٹ کی تفصیل، سائز، پرومو کوڈز یا آرڈر ٹریکنگ\n\nاپنی پسند یا بجٹ بتائیں تاکہ میں آپ کی درست رہنمائی کر سکوں۔`
        : `Hello and welcome to **Ash & Treasures**! I’m your personal boutique advisor.\n\nWhat can I help you discover today? For instance, tell me:\n- Whether you’re shopping for yourself, a gift (men’s or women’s), or stone art / Gua Sha\n- Any favourite gemstone, jewellery style, or target budget in PKR\n- Or ask about sizing, how to buy, promo codes, or an existing order.`
    );
  }

  // 2. Human / WhatsApp Support Escalation
  if (
    /\b(talk to (?:a )?human|customer support|live agent|real person|whatsapp|complaint|custom size|custom order|advisor|representative|insaan|rabta)\b/i.test(
      lower
    ) &&
    !/\b(track|order status|at-\d+)\b/i.test(lower)
  ) {
    const text =
      lang === 'urdu'
        ? `یقیناً! آپ نیچے دیے گئے **Talk to a Human on WhatsApp** بٹن کے ذریعے ہمارے لاہور ایٹیلیئر کے مشیر سے براہِ راست رابطہ کر سکتے ہیں۔\n\n- **واٹس ایپ / فون:** ${snapshot.settings.supportPhoneDisplay}\n- **ای میل:** ${snapshot.settings.supportEmail}`
        : lang === 'roman_urdu'
        ? `Bilkul! Aap neechay **Talk to a Human on WhatsApp** button par click kar ke hamaray boutique advisor se seedha baat kar sakte hain (custom sizing, gift advice ya kisi bhi madad ke liye).\n\n- **WhatsApp / Phone:** ${snapshot.settings.supportPhoneDisplay}\n- **Email:** ${snapshot.settings.supportEmail}`
        : `Of course! Click **Talk to a Human on WhatsApp** below to message our boutique team directly for bespoke sizing, gift curation, or personal assistance.\n\n- **WhatsApp / Phone:** ${snapshot.settings.supportPhoneDisplay}\n- **Email:** ${snapshot.settings.supportEmail}`;
    return emptyBase(text, { humanSupportSummary: message });
  }

  // 3. Order Tracking & Verification
  const orderIdMatch = message.match(/\b(AT-\d+)\b/i);
  const phoneMatch = message.match(/(?:\+?92|0)3\d{2}[\s-]?\d{7}\b/);
  if (
    orderIdMatch ||
    /\b(track(?: my)? order|order status|where is my order|mera order|order check)\b/i.test(lower)
  ) {
    let orderId = orderIdMatch ? orderIdMatch[1].toUpperCase() : '';
    let phone = phoneMatch ? phoneMatch[0] : '';

    if (!orderId || !phone) {
      for (let i = history.length - 1; i >= Math.max(0, history.length - 4); i -= 1) {
        const hText = history[i]?.text || '';
        if (!orderId) {
          const m = hText.match(/\b(AT-\d+)\b/i);
          if (m) orderId = m[1].toUpperCase();
        }
        if (!phone) {
          const pm = hText.match(/(?:\+?92|0)3\d{2}[\s-]?\d{7}\b/);
          if (pm) phone = pm[0];
        }
      }
    }

    if (!orderId) {
      return emptyBase(
        lang === 'urdu'
          ? 'اپنے آرڈر کا اسٹیٹس چیک کرنے کے لیے نیچے اپنا **Order ID** (مثلاً AT-1001) اور رجسٹرڈ **فون نمبر** درج کریں۔'
          : lang === 'roman_urdu'
          ? 'Apna order track karne ke liye neechay apna **Order ID** (maslan AT-1001) aur registered **phone number** darj karein.'
          : 'To check your live order status securely, please enter your **Order ID** (e.g. AT-1001) and registered **phone number** in the verification card below.',
        { needsOrderVerification: true }
      );
    }

    const lookup = performVerifiedOrderLookup(snapshot, { orderId, phone, userId });
    if (!lookup.ok) {
      return emptyBase(lookup.error, { needsOrderVerification: Boolean(lookup.needsVerification) });
    }

    return emptyBase(
      lang === 'urdu'
        ? `آرڈر **${lookup.order.orderNumber}** کی تصدیق شدہ تفصیلات نیچے موجود ہیں:`
        : lang === 'roman_urdu'
        ? `Order **${lookup.order.orderNumber}** ki verified tafseelat neechay mojood hain:`
        : `Here is the verified live status for order **${lookup.order.orderNumber}**:`,
      { verifiedOrder: lookup.order }
    );
  }

  // 4. View Cart Summary
  if (
    /\b(show|view|check|what(?:'s| is) in)\b.*\b(cart|bag)\b/i.test(lower) ||
    /^(?:cart|bag|my cart|my bag|mera cart)$/i.test(lower)
  ) {
    const summary = buildAuthoritativeCartSummary(snapshot, cartItems, couponCode);
    if (summary.itemCount === 0) {
      return emptyBase(
        'Your shopping bag is currently empty. Tell me what you’re looking for—such as a bracelet, pendant, ring, Gua Sha set, or a budget range—and I’ll help you pick the right piece!',
        { cartSummary: summary }
      );
    }
    return emptyBase(
      `You currently have **${summary.itemCount} item(s)** in your shopping bag totaling **${formatPKR(summary.total)}**.`,
      {
        cartSummary: summary,
        showCheckoutAction: true,
      }
    );
  }

  // 5. Add / Update / Remove Cart Action
  const wantsRemoveFromCart = /\b(remove|delete|drop|hata|nikal)\b.*\b(cart|bag|order)?\b/i.test(lower);
  const wantsUpdateCart = /\b(update|change|set)\b.*\b(quantity|qty|to \d+)\b/i.test(lower);
  const wantsAddToCart =
    /\b(add\b.*\b(?:cart|bag)|put\b.*\b(?:cart|bag)|add (?:this|it|the|first|second|third|one)|cart mein|bag mein|add kr|add kar)\b/i.test(
      lower
    ) ||
    (/\b(buy|order|get)\b/i.test(lower) &&
      /\b(this|it|first|second|third|1st|2nd|3rd|one|ring|bracelet|necklace|pendant|earring|gua sha|obelisk|sculpture)\b/i.test(
        lower
      ) &&
      !/\b(how to buy|how do i buy|how can i buy|how to order|how does)\b/i.test(lower));

  if (wantsRemoveFromCart || wantsUpdateCart || wantsAddToCart) {
    const targetProduct = resolveProductReference(snapshot, message, history);
    if (!targetProduct) {
      return emptyBase(
        'Which specific piece would you like to add to your bag? Tell me the gemstone, style (e.g. Lapis Lazuli bracelet or Men’s Signet Ring), or your budget and I will help you pick first.'
      );
    }

    const quantity = extractRequestedQuantity(message);
    const selectedSize = extractRequestedSize(message, targetProduct);
    const selectedColor = targetProduct.colors[0] || 'Natural';

    if (wantsRemoveFromCart) {
      const existing = cartItems.find((c) => c.productId === targetProduct.id);
      if (!existing) {
        return emptyBase(`**${targetProduct.name}** is not currently in your shopping bag.`);
      }
      const lineSize = existing.selectedSize || selectedSize;
      const lineColor = existing.selectedColor || selectedColor;
      return emptyBase(
        `I've prepared a confirmation below to remove **${targetProduct.name}** (${lineSize}) from your shopping bag.`,
        {
          cartProposal: {
            proposalId: createProposalId(),
            actionType: 'remove',
            product: targetProduct,
            quantity: 0,
            selectedSize: lineSize,
            selectedColor: lineColor,
            summaryText: `Remove ${targetProduct.name} (${lineSize}) from your shopping bag`,
            status: 'pending',
          },
        }
      );
    }

    if (wantsUpdateCart) {
      const existing = cartItems.find((c) => c.productId === targetProduct.id);
      if (!existing) {
        return emptyBase(
          `**${targetProduct.name}** isn't in your shopping bag yet—would you like me to prepare an **Add to Bag** confirmation for it?`
        );
      }
      if (targetProduct.stock < quantity) {
        return emptyBase(
          `Only **${targetProduct.stock}** unit(s) of **${targetProduct.name}** are currently available in stock.`
        );
      }
      const lineSize = existing.selectedSize || selectedSize;
      const lineColor = existing.selectedColor || selectedColor;
      return emptyBase(
        `I've prepared a confirmation below to update **${targetProduct.name}** (${lineSize}) to quantity **${quantity}**.`,
        {
          cartProposal: {
            proposalId: createProposalId(),
            actionType: 'update',
            product: targetProduct,
            quantity,
            selectedSize: lineSize,
            selectedColor: lineColor,
            summaryText: `Update ${targetProduct.name} (${lineSize}) to ${quantity} — ${formatPKR(
              targetProduct.price * quantity
            )}`,
            status: 'pending',
          },
        }
      );
    }

    if (targetProduct.stock <= 0) {
      const alternatives = snapshot.products
        .filter(
          (p) =>
            p.id !== targetProduct.id &&
            p.stock > 0 &&
            (p.category === targetProduct.category || p.gemstone === targetProduct.gemstone)
        )
        .slice(0, 3);
      return emptyBase(
        `**${targetProduct.name}** is currently out of stock. Here are similar available pieces you may love:`,
        { products: alternatives }
      );
    }
    if (targetProduct.stock < quantity) {
      return emptyBase(
        `Only **${targetProduct.stock}** unit(s) of **${targetProduct.name}** are currently in stock.`,
        { products: [targetProduct] }
      );
    }

    return emptyBase(
      lang === 'roman_urdu'
        ? `Zaroor! Maine **${quantity} × ${targetProduct.name}** (${selectedSize}) aapke bag mein add karne ke liye tayar kar diya hai. Neeche **Confirm** par click karein.`
        : lang === 'urdu'
        ? `جی ضرور! میں نے **${targetProduct.name}** (${selectedSize}) آپ کے بیگ میں شامل کرنے کے لیے کارڈ تیار کر دیا ہے۔ براہِ کرم نیچے **Confirm** پر کلک کریں۔`
        : `Certainly! I've prepared **${quantity} × ${targetProduct.name}** (${selectedSize} · ${formatPKR(
            targetProduct.price * quantity
          )}) for your shopping bag. Click **Confirm** below to add it.`,
      {
        cartProposal: {
          proposalId: createProposalId(),
          actionType: 'add',
          product: targetProduct,
          quantity,
          selectedSize,
          selectedColor,
          summaryText: `Add ${quantity} × ${targetProduct.name} (${selectedSize}) — ${formatPKR(
            targetProduct.price * quantity
          )}`,
          status: 'pending',
        },
      }
    );
  }

  // 6. Checkout Intent
  if (
    /\b(proceed to checkout|go to checkout|checkout now|checkout)\b/i.test(lower) &&
    !/promo|discount|paypak/i.test(lower)
  ) {
    const summary = buildAuthoritativeCartSummary(snapshot, cartItems, couponCode);
    if (summary.itemCount === 0) {
      return emptyBase(
        'Your shopping bag is currently empty! Tell me what kind of piece or budget you’re looking for and I’ll help you choose before we head to Checkout.'
      );
    }
    return emptyBase(
      `Your shopping bag has **${summary.itemCount} item(s)** totaling **${formatPKR(summary.total)}**. Click **Proceed to Checkout** below to enter delivery details and apply promo codes:`,
      {
        cartSummary: summary,
        showCheckoutAction: true,
      }
    );
  }

  // 7. How to Buy, Promo Codes & Payment Methods
  if (
    /\b(how to buy|how do i buy|how can i buy|how to order|how to purchase|buying guide|promo|coupon|discount|paypak|offer|payment method|cash on delivery|\bcod\b|jazzcash|easypaisa|bank transfer|kaise khareed|kaise mangwa)\b/i.test(
      lower
    )
  ) {
    const activeCoupons = snapshot.discountCodes.filter((c) => c.active);
    const lines = [
      `**How to Buy from Ash & Treasures (Step-by-Step):**`,
      '',
      `- **1. Pick Your Piece & Size:** Browse or tell me your preferred style, gemstone, or budget and I'll narrow down the exact options for your size.`,
      `- **2. Add to Bag & Apply Promo Code:** Proceed to Checkout and enter any active promo code:`,
      ...activeCoupons.map(
        (c) => `  - **${c.code}** — ${c.description} *(min. order ${formatPKR(c.minOrderAmount)})*`
      ),
      `- **3. Choose Payment:** Cash on Delivery (COD), JazzCash, Easypaisa, or Bank Transfer (Meezan Bank).`,
      `- **4. Nationwide Delivery:** Free shipping on orders **${formatPKR(snapshot.settings.freeShippingThreshold)}+** (${formatPKR(snapshot.settings.shippingFee)} standard), delivered in ${snapshot.settings.estimatedDeliveryText}.`,
      '',
      'Would you like help choosing a piece to get started?',
    ];

    return emptyBase(lines.join('\n'), {
      showCheckoutAction: cartItems.length > 0,
    });
  }

  // 8. Return & Exchange Policy
  if (/\b(return|returns|exchange|refund|warranty|guarantee|wapis|wapsi|واپسی|تبدیلی)\b/i.test(lower)) {
    const text =
      lang === 'urdu'
        ? `**Ash & Treasures کی ${snapshot.settings.returnWindowDays} دن کی واپسی اور تبدیلی پالیسی:**\n\n- **${snapshot.settings.returnWindowDays} دن کے اندر واپسی/تبدیلی:** ڈیلیوری کے ${snapshot.settings.returnWindowDays} دنوں میں غیر استعمال شدہ اور اصل باکس، پاؤچ اور پروویننس کارڈ کے ساتھ آئٹم واپس یا تبدیل کیا جا سکتا ہے۔\n- **مکمل ریفنڈ:** اہل واپسی پر قابلِ واپسی پروڈکٹ کی رقم کا مکمل ریفنڈ بغیر کسی کٹوتی کے دیا جاتا ہے۔\n- **خراب یا غلط آئٹم:** خراب یا غلط آئٹم موصول ہونے پر واپسی شپنگ Ash & Treasures برداشت کرتا ہے۔`
        : lang === 'roman_urdu'
        ? `**Ash & Treasures ki ${snapshot.settings.returnWindowDays}-Day Return & Exchange Policy:**\n\n- **${snapshot.settings.returnWindowDays} din ki wapsi:** Delivery ke ${snapshot.settings.returnWindowDays} din ke andar unused aur original Ash & Treasures box/pouch aur provenance card ke sath return ya exchange karwa sakte hain.\n- **Full Refund:** Eligible returns par refundable product amount ka mukammal refund bina kisi katoti ke diya jata hai.\n- **Wrong ya Damaged Item:** Agar koi damaged ya ghalat piece mile to return shipping Ash & Treasures khud cover karta hai.`
        : `**Ash & Treasures ${snapshot.settings.returnWindowDays}-Day Return & Exchange Policy:**\n\n- **${snapshot.settings.returnWindowDays}-Day Window:** Unused, unworn pieces in their original Ash & Treasures box/pouch with provenance card may be returned or exchanged within ${snapshot.settings.returnWindowDays} days of delivery.\n- **Full Refund:** Eligible returns receive a full refund of the refundable product amount with zero deduction.\n- **Damaged or Incorrect Items:** Return shipping is covered by Ash & Treasures.`;
    return emptyBase(text);
  }

  // 9. Shipping & Delivery
  if (/\b(shipping|delivery|courier|lahore|karachi|islamabad|nationwide|charges|fee|days|kitne din)\b/i.test(lower)) {
    return emptyBase(
      `**Nationwide Shipping Across Pakistan:**\n\n- **Free Shipping:** Automatically applied on orders of **${formatPKR(snapshot.settings.freeShippingThreshold)}** or more.\n- **Standard Delivery Fee:** **${formatPKR(snapshot.settings.shippingFee)}** on orders below ${formatPKR(snapshot.settings.freeShippingThreshold)}.\n- **Delivery Time:** ${snapshot.settings.estimatedDeliveryText} (Punjab, Sindh, ICT, KPK, Balochistan, GB & AJK).`
    );
  }

  // 10. Comparative Follow-ups on Shown Items
  const prevProducts = getPreviouslyRecommendedProducts(snapshot, history);
  if (
    prevProducts.length > 0 &&
    /\b(cheaper|cheapest|lowest|most expensive|highest|compare|difference|in stock|available|sizes?)\b/i.test(lower) &&
    !parseQueryFilters(message).gemstoneKeywords.length &&
    !parseQueryFilters(message).categoryKeywords.length
  ) {
    if (/\b(cheaper|cheapest|lowest|sasta)\b/i.test(lower)) {
      const sorted = [...prevProducts].sort((a, b) => a.price - b.price);
      const cheapest = sorted[0];
      return emptyBase(
        `Out of those pieces, **${cheapest.name}** is the most affordable at **${formatPKR(cheapest.price)}** (${cheapest.stock > 0 ? `${cheapest.stock} in stock` : 'out of stock'}). Would you like its sizing or care details, or to add it to your bag?`,
        { products: [cheapest] }
      );
    }
    if (/\b(expensive|highest|mehenga)\b/i.test(lower)) {
      const sorted = [...prevProducts].sort((a, b) => b.price - a.price);
      const top = sorted[0];
      return emptyBase(
        `Out of those pieces, **${top.name}** is **${formatPKR(top.price)}** (${top.provenance?.origin || 'Natural Origin'}, ${top.stock} in stock).`,
        { products: [top] }
      );
    }
    const targeted = resolveProductReference(snapshot, message, history);
    if (targeted) {
      return emptyBase(
        formatProductDetailsReply(targeted, lang, /\bsizes?\b/i.test(lower) ? 'size' : 'all'),
        { products: [targeted] }
      );
    }
  }

  const { effectiveMessage, mergedFilters } = mergeDiscoveryContext(snapshot, message, history);
  const explicitTarget = resolveProductReference(snapshot, message, history);
  const wantsToShowItems = /\b(show|view|see|display|dikha|dikhao|dikhain)\b/i.test(lower);

  // 11. Range Overview — answer range & ask clarifying question first
  if (mergedFilters.wantsRange && !wantsToShowItems && !explicitTarget) {
    return composeCatalogRangeReply(snapshot, lang, mergedFilters, false);
  }

  // 12. Educational / Usage / Meaning / Sizing / Care Queries
  const asksDetails =
    /\b(what is (?:it|this|that|stone art|gua sha|lapis|jade|jasper|kunzite|chalcedony|k2).*for|what (?:is it|are they|are stone arts?) (?:used )?for|how to use|how do you use|how to wear|meaning|symbolism|benefits?|purpose|details?|tell me (?:more )?about|provenance|origin|mohs|hardness|authentic|real|care|clean|sizing|size guide|fit)\b/i.test(
      lower
    );

  if (asksDetails) {
    if (
      (mergedFilters.categoryKeywords.length > 0 ||
        mergedFilters.gemstoneKeywords.length > 0 ||
        mergedFilters.collection === 'stone-art') &&
      (/\b(stone[\s-]?art|gua[\s-]?sha|sculptures?|obelisks?|jewellery|bracelets?|rings?)\b/i.test(lower) ||
        !explicitTarget) &&
      !wantsToShowItems
    ) {
      const { matches } = searchWebsiteCatalog(snapshot, effectiveMessage, mergedFilters, 3);
      if (matches.length > 0) {
        const focusText = matches
          .map((p) => {
            const u = p.usageAndMeaning;
            return u
              ? `**${p.name} (${formatPKR(p.price)})**\n- **How to Use / Style:** ${u.howToUse}\n- **Meaning:** ${u.symbolismMeaning}`
              : `**${p.name} (${formatPKR(p.price)})**\n- ${p.shortDescription}`;
          })
          .join('\n\n');

        return emptyBase(
          `${focusText}\n\nWould you like me to pull up the product cards for these so you can view photos, sizes, or add one to your bag?`
        );
      }
    }

    if (explicitTarget) {
      const focus: 'all' | 'usage' | 'size' | 'care' = /\b(size|sizing|fit|wrist|inch|mm)\b/i.test(lower)
        ? 'size'
        : /\b(care|clean|wash|maintain)\b/i.test(lower)
        ? 'care'
        : /\b(for|use|wear|meaning|symbolism|benefit)\b/i.test(lower)
        ? 'usage'
        : 'all';
      return emptyBase(formatProductDetailsReply(explicitTarget, lang, focus), {
        products: [explicitTarget],
      });
    }
  }

  // 13. Broad Shopping / Gift Intent — ASK clarifying questions first
  const hasSpecificAnchor =
    Boolean(explicitTarget) ||
    Boolean(mergedFilters.collection) ||
    mergedFilters.categoryKeywords.length > 0 ||
    mergedFilters.gemstoneKeywords.length > 0 ||
    wantsToShowItems;

  const isBroadShoppingQuery =
    /\b(gift|gifts|present|tohfa|jewellery|jewelry|stone art|something|anything|help me|recommend|suggest|looking for|want to buy|need)\b/i.test(
      lower
    ) && !hasSpecificAnchor;

  if (isBroadShoppingQuery) {
    const budgetNote =
      mergedFilters.maxPricePKR !== undefined
        ? ` under **${formatPKR(mergedFilters.maxPricePKR)}**`
        : '';
    return emptyBase(
      lang === 'roman_urdu'
        ? `Main aap ke liye${budgetNote} behtareen piece chunnay mein madad kar sakta hoon!\n\nPehle yeh 2 choti baatein batayein taake main bilkul sahi options dikhaoon:\n- Yeh kis ke liye hai (**Men**, **Women**, ya **Home / Stone Art**)?\n- Kaunsa style pasand aayega (**Bracelet**, **Necklace / Pendant**, **Earrings**, **Ring**, ya **Gua Sha / Desk Sculpture**)?`
        : lang === 'urdu'
        ? `میں آپ کے لیے${budgetNote} بہترین انتخاب کرنے میں مدد کر سکتا ہوں!\n\nبراہِ کرم صرف یہ دو باتیں بتا دیں:\n- یہ کس کے لیے ہے (**خواتین**، **مرد حضرات**، یا **گھر/اسٹون آرٹ**)?\n- آپ کس قسم کا انداز دیکھنا چاہتے ہیں (**بریسلٹ**، **ہار/پینڈنٹ**، **انگوٹھی**، یا **گوا شا**)?`
        : `I'd be happy to help you find the right piece${budgetNote}! Before I pull up options, could you tell me:\n\n- **Who is it for?** (Women’s, Men’s, Unisex, or Home & Wellness Stone Art)\n- **Preferred style or gemstone?** (Bracelet, Necklace/Pendant, Earrings, Ring, or Gua Sha / Desk Sculpture)`
    );
  }

  // 14. Direct Specific Product Inquiry
  if (
    explicitTarget &&
    mergedFilters.maxPricePKR === undefined &&
    mergedFilters.minPricePKR === undefined &&
    message.trim().split(/\s+/).length <= 8
  ) {
    return emptyBase(formatProductDetailsReply(explicitTarget, lang, 'all'), {
      products: [explicitTarget],
    });
  }

  // 15. Unclear Query — ask politely instead of guessing/spamming cards
  if (
    !hasSpecificAnchor &&
    mergedFilters.maxPricePKR === undefined &&
    mergedFilters.minPricePKR === undefined
  ) {
    return emptyBase(
      lang === 'roman_urdu'
        ? `Main Ash & Treasures ka personal shopping advisor hoon. Aap batayein aap kis stone (Lapis Lazuli, Jade, Jasper, K2, Chalcedony, Kunzite), category (bracelet, ring, necklace, stone art) ya kis budget mein dekhna chahte hain?`
        : lang === 'urdu'
        ? `میں Ash & Treasures کا ذاتی شاپنگ اسسٹنٹ ہوں۔ براہِ کرم بتائیں آپ کون سا قیمتی پتھر، کیٹیگری (بریسلٹ، انگوٹھی، ہار، اسٹون آرٹ) یا کس بجٹ میں دیکھنا چاہتے ہیں؟`
        : `I'd love to help guide you! Could you let me know what you're looking for—such as a jewellery category (**bracelets, necklaces, rings, earrings, Gua Sha & stone art**), a specific stone (**Lapis Lazuli, Jade, K2 Jasper, Kunzite, Red Jasper**), or a budget in PKR?`
    );
  }

  const { matches, lowestHigherBudget } = searchWebsiteCatalog(
    snapshot,
    effectiveMessage,
    mergedFilters,
    4
  );

  if (matches.length > 0) {
    const priceMin = Math.min(...matches.map((m) => m.price));
    const priceMax = Math.max(...matches.map((m) => m.price));
    const rangeNote =
      priceMin === priceMax ? formatPKR(priceMin) : `${formatPKR(priceMin)} – ${formatPKR(priceMax)}`;

    const bullets = matches.map(
      (p) => `- **${p.name}** (${formatPKR(p.price)}) — ${p.shortDescription}`
    );

    const header =
      lang === 'urdu'
        ? `آپ کی پسند کے مطابق دستیاب بہترین آئٹمز (**${rangeNote}**):`
        : lang === 'roman_urdu'
        ? `Aap ki pasand ke mutabiq yeh behtareen options mojood hain (**${rangeNote}**):`
        : `Based on what you're looking for, here are the closest matches (**${rangeNote}**):`;

    const footer =
      lang === 'urdu'
        ? 'کیا آپ ان میں سے کسی آئٹم کا استعمال، سائز گائیڈ یا بیگ میں شامل کرنے کے بارے میں پوچھنا چاہیں گے؟'
        : lang === 'roman_urdu'
        ? 'In mein se kisi ka size, faida ya cart mein add karne ke liye batayein!'
        : 'Would you like details on sizing or how to wear any of these, or should I add one to your bag?';

    return emptyBase([header, '', ...bullets, '', footer].join('\n'), {
      products: matches,
    });
  }

  if (mergedFilters.maxPricePKR !== undefined && lowestHigherBudget.length > 0) {
    const budgetStr = formatPKR(mergedFilters.maxPricePKR);
    const intro =
      lang === 'urdu'
        ? `معذرت، اس کیٹیگری میں **${budgetStr}** سے کم قیمت میں کوئی آئٹم موجود نہیں ہے۔ قریب ترین کم قیمت دستیاب آئٹمز یہ ہیں:`
        : lang === 'roman_urdu'
        ? `Maazrat, is category mein **${budgetStr}** se kam mein koi item mojood nahi hai. Sab se kam qeemat wale qareebi options yeh hain:`
        : `We don't currently have a matching piece in that category under **${budgetStr}**. Here are our closest lowest-priced pieces currently in stock:`;

    const bullets = lowestHigherBudget.map(
      (p) => `- **${p.name}** — **${formatPKR(p.price)}** (${p.gemstone})`
    );
    return emptyBase([intro, '', ...bullets].join('\n'), {
      products: lowestHigherBudget,
    });
  }

  return composeCatalogRangeReply(snapshot, lang, mergedFilters, false);
}

export function recommendProductsFromStore(
  snapshot: StoreKnowledgeSnapshot,
  params: {
    recipient?: string;
    intention?: string;
    budget?: string;
    query?: string;
  }
) {
  const combined = [
    params.recipient || '',
    params.intention || '',
    params.budget || '',
    params.query || '',
  ]
    .join(' ')
    .trim();
  const filters = parseQueryFilters(combined);
  const { matches, lowestHigherBudget } = searchWebsiteCatalog(snapshot, combined, filters, 3);
  const picked =
    matches.length > 0
      ? matches
      : lowestHigherBudget.length > 0
      ? lowestHigherBudget
      : snapshot.products.slice(0, 3);

  return {
    summary: 'Curated directly from our live Ash & Treasures natural gemstone & stone art collection.',
    recommendations: picked.map((product) => ({
      product,
      matchReason: `${product.gemstone} · ${product.shortDescription}`,
      howToUseTip:
        product.usageAndMeaning?.howToUse || product.provenance?.craftNote || product.shortDescription,
    })),
  };
}

export function applyCartItemChange(cart: CartItem[], proposal: ChatCartActionProposal): CartItem[] {
  const { product, actionType, quantity, selectedSize, selectedColor } = proposal;
  if (actionType === 'remove') {
    return cart.filter(
      (i) =>
        !(
          i.productId === product.id &&
          i.selectedSize === selectedSize &&
          i.selectedColor === selectedColor
        )
    );
  }
  if (actionType === 'update') {
    return cart.map((i) =>
      i.productId === product.id &&
      i.selectedSize === selectedSize &&
      i.selectedColor === selectedColor
        ? { ...i, quantity: Math.max(1, Math.min(25, quantity)) }
        : i
    );
  }
  return cart;
}
