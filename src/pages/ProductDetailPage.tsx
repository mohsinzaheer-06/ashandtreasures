import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronDown,
  Compass,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ProductMediaGallery } from '../components/ProductMediaGallery';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, settings, sampleReviews, addToCart, toggleWishlist, isWishlisted } = useStore();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const related = product
    ? products
        .filter(
          (p) =>
            p.id !== product.id &&
            (p.gemstone === product.gemstone || p.category === product.category)
        )
        .slice(0, 4)
    : [];

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'care' | 'shipping' | 'reviews'>('details');
  const [provenanceOpen, setProvenanceOpen] = useState(true);

  const images = Array.isArray(product?.images) ? product.images : [];
  const sizes = Array.isArray(product?.sizes) && product.sizes.length > 0 ? product.sizes : ['Standard'];
  const colors = Array.isArray(product?.colors) && product.colors.length > 0 ? product.colors : ['Natural'];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (product) {
      setSelectedSize(sizes[0] || 'Standard');
      setSelectedColor(colors[0] || 'Natural');
      setQty(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, product?.id]);

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#263B32] mb-3">Piece Not Found</h1>
        <p className="text-sm text-[#57534E] mb-6">
          The gemstone piece you are looking for may have sold out or moved.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="pt-5 pb-[calc(6.25rem+env(safe-area-inset-bottom))] lg:py-12">
      <SeoHead
        title={`${product.name} — Ash & Treasures`}
        description={product.shortDescription}
        product={product}
      />

      <div className="container-atelier">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-[#57534E] mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2 min-w-0"
        >
          <Link to="/" className="hover:text-[#263B32] shrink-0 py-1.5">
            Home
          </Link>
          <span className="shrink-0">/</span>
          <Link to="/shop" className="hover:text-[#263B32] shrink-0 py-1.5">
            Shop
          </Link>
          <span className="shrink-0">/</span>
          <span className="text-[#263B32] font-medium truncate">{product.name}</span>
        </nav>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-start">
          <ProductMediaGallery key={product.id} product={product} />

          {/* Right Purchase Details */}
          <div className="lg:col-span-5 bg-white border border-[#E8DDCC] rounded-2xl p-4 sm:p-7 lg:p-8 space-y-5 sm:space-y-6 min-w-0">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] mb-2">
                <span>
                  {product.gemstone} <span aria-hidden="true">·</span> {product.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[#252525] tabular-nums">
                  <Star className="w-3.5 h-3.5 text-[#B69A65] fill-[#B69A65]" />
                  {product.rating.toFixed(1)} ({product.reviewCount} reviews)
                </span>
              </div>

              <h1 className="fluid-section-title font-medium text-[#263B32] mb-2.5 sm:mb-3 leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                <span className="text-xl sm:text-2xl font-semibold text-[#263B32]">
                  {formatPKR(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <>
                    <span className="text-sm sm:text-base text-[#57534E] line-through">
                      {formatPKR(product.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#725B2C]">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {product.description}
            </p>

            {/* Stock */}
            <div className="text-xs font-medium text-[#263B32] tabular-nums">
              {product.stock > 0
                ? `In Stock (${product.stock} ready for dispatch)`
                : 'Currently Sold Out'}
            </div>

            {/* Sizes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-semibold text-[#263B32]">
                  Select Size / Fit *
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#725B2C]">
                  <Ruler className="w-3 h-3" />
                  Selected: {selectedSize}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      selectedSize === size
                        ? 'bg-[#263B32] text-white border-[#263B32]'
                        : 'bg-[#FCF9F3] text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {product.sizeGuide && (
                <p className="mt-2.5 text-xs text-[#57534E] bg-[#FCF9F3] border border-[#E8DDCC] rounded-lg px-3 py-2 leading-relaxed">
                  <strong className="text-[#263B32]">Size Guide:</strong> {product.sizeGuide}
                </p>
              )}
            </div>

            {/* Colors */}
            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-2">
                Colour &amp; Metal Finish
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      selectedColor === color
                        ? 'bg-[#263B32] text-white border-[#263B32]'
                        : 'bg-[#FCF9F3] text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity + Actions (stacks smoothly < 380px so Add to Cart never clips) */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="inline-flex items-center border border-[#E8DDCC] rounded-lg bg-[#FCF9F3] shrink-0">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-11 h-12 flex items-center justify-center text-[#263B32]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 sm:px-3.5 text-sm font-semibold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock || 10, q + 1))}
                    className="w-11 h-12 flex items-center justify-center text-[#263B32]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Wishlist"
                  className={`min-[380px]:order-3 h-12 w-12 shrink-0 rounded-lg border flex items-center justify-center transition-colors ml-auto min-[380px]:ml-0 ${
                    wishlisted
                      ? 'bg-[#263B32] border-[#263B32] text-white'
                      : 'border-[#E8DDCC] text-[#263B32] hover:border-[#B69A65]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => addToCart(product, qty, selectedSize, selectedColor, true)}
                  className="basis-full min-[380px]:basis-0 min-[380px]:flex-1 min-[380px]:order-2 min-w-0 h-12 rounded-lg bg-[#263B32] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10251D] disabled:opacity-45 transition-colors px-4"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">
                    {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, qty, selectedSize, selectedColor, false);
                  navigate('/checkout');
                }}
                className="w-full h-12 rounded-lg border-[1.5px] border-[#B69A65] text-[#263B32] text-sm font-semibold hover:bg-[#E8DDCC]/40 disabled:opacity-45 transition-colors"
              >
                Buy Now — Express Checkout
              </button>
            </div>

            {/* Delivery & Return Summary */}
            <div className="pt-4 border-t border-[#E8DDCC] space-y-2.5 text-xs text-[#57534E]">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#263B32]">Estimated Delivery:</strong>{' '}
                  {settings.estimatedDeliveryText}. Free shipping above{' '}
                  {formatPKR(settings.freeShippingThreshold)}.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <RefreshCw className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#263B32]">14-Day Return &amp; Exchange:</strong>{' '}
                  Eligible returns refunded with zero deduction.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#263B32]">Authenticity Promise:</strong> Natural stone
                  provenance verified prior to dispatch.
                </span>
              </div>
            </div>

            {/* Gemstone Certificate & Provenance Accordion */}
            <div className="border-y border-[#E8DDCC] py-3">
              <button
                type="button"
                onClick={() => setProvenanceOpen((o) => !o)}
                className="w-full min-h-[44px] flex items-center justify-between text-left py-1"
              >
                <span className="font-serif text-lg font-medium text-[#263B32]">
                  Gemstone Provenance &amp; Specs
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#B69A65] transition-transform ${
                    provenanceOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {provenanceOpen && (
                <dl className="mt-3 grid grid-cols-1 min-[360px]:grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                  <div>
                    <dt className="text-[#57534E]">Gemstone</dt>
                    <dd className="font-semibold text-[#252525]">{product.gemstone}</dd>
                  </div>
                  <div>
                    <dt className="text-[#57534E]">Origin</dt>
                    <dd className="font-semibold text-[#252525]">
                      {product.provenance?.origin || 'Natural Mineral Vein'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#57534E]">Mohs Hardness</dt>
                    <dd className="font-semibold text-[#252525]">
                      {product.provenance?.mohsHardness || '6.0 Mohs'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#57534E]">Treatment</dt>
                    <dd className="font-semibold text-[#252525]">
                      {product.provenance?.treatment || '100% Natural'}
                    </dd>
                  </div>
                  <div className="min-[360px]:col-span-2">
                    <dt className="text-[#57534E]">Craft Note</dt>
                    <dd className="font-medium text-[#252525]">
                      {product.provenance?.craftNote || 'Hand-selected stone finish'}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        </div>

        {/* How to Use, Wear & What It Means Editorial Section */}
        {product.usageAndMeaning && (
          <section className="mt-8 sm:mt-12 bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl p-4 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="lg:col-span-5 space-y-2.5 sm:space-y-3">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E8DDCC] bg-white">
                  <SafeImage
                    src={images[1] || images[0] || ''}
                    alt={`${product.name} worn and styled in natural light`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-[#57534E]">
                  Styled in everyday light — showcasing scale, finish, and natural {product.gemstone}{' '}
                  character.
                </p>
              </div>

              <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                    Wearing, Ritual &amp; Meaning
                  </p>
                  <h2 className="fluid-section-title font-medium text-[#263B32]">
                    How to Use &amp; What It Means to Own {product.gemstone}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                  <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#263B32]">
                      <Sparkles className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                      How to Wear / Use
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {product.usageAndMeaning.howToUse}
                    </p>
                  </div>

                  <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#263B32]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                      Meaning &amp; Symbolism
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {product.usageAndMeaning.symbolismMeaning}
                    </p>
                  </div>

                  <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#263B32]">
                      <Compass className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                      Placement &amp; Styling
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {product.usageAndMeaning.placementOrStyling}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Detailed Tabs Section */}
        <section className="mt-8 sm:mt-10 bg-white border border-[#E8DDCC] rounded-2xl p-4 sm:p-8">
          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 border-b border-[#E8DDCC] pb-3 sm:pb-4 mb-5 sm:mb-6 pr-2 sm:pr-0">
            {[
              { id: 'details', label: 'Product Details' },
              { id: 'care', label: 'Material & Care' },
              { id: 'shipping', label: 'Shipping & Returns' },
              { id: 'reviews', label: 'Customer Reviews' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#263B32] text-white'
                    : 'text-[#57534E] hover:text-[#263B32] hover:bg-[#FCF9F3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'details' && (
            <div className="max-w-3xl space-y-3 text-sm text-[#57534E] leading-relaxed">
              <p>{product.description}</p>
              <p>
                Every Ash &amp; Treasures gemstone exhibits natural variations in mineral grain,
                banding, and internal inclusions—an authentic hallmark of untreated earth minerals.
              </p>
            </div>
          )}

          {activeTab === 'care' && (
            <div className="max-w-3xl space-y-3 text-sm text-[#57534E] leading-relaxed">
              <p>{product.materialAndCare}</p>
              <p>
                Avoid ultrasonic cleaners, household detergents, and direct perfume spray on natural
                porous stones such as Lapis Lazuli and Kunzite.
              </p>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="max-w-3xl space-y-3 text-sm text-[#57534E] leading-relaxed">
              <p>
                Orders of {formatPKR(settings.freeShippingThreshold)} or above qualify for free
                nationwide shipping across Pakistan. Orders below this threshold carry a flat{' '}
                {formatPKR(settings.shippingFee)} courier fee.
              </p>
              <p>
                Shop with complete confidence: we offer a 14-day return and exchange policy from the
                date of delivery, with eligible returns processed without any deduction from the
                refundable product amount.
              </p>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <p className="text-xs text-[#57534E]">
                Sample reviews displayed for boutique preview until verified customer reviews are
                submitted.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {sampleReviews.map((r) => (
                  <div key={r.id} className="p-4 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC]">
                    <div className="flex items-center gap-1 mb-2">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-[#B69A65] fill-[#B69A65]" />
                      ))}
                    </div>
                    <p className="text-xs text-[#252525] leading-relaxed mb-3">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                    <div className="text-xs font-semibold text-[#263B32]">
                      {r.customerName} · {r.city}
                    </div>
                    <div className="text-[11px] text-[#57534E]">{r.dateLabel}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-10 sm:mt-14">
            <h2 className="fluid-section-title font-medium text-[#263B32] mb-5 sm:mb-6">
              You May Also Treasure
            </h2>
            <div className="grid grid-cols-1 min-[414px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Mobile & Tablet Add-to-Cart Bar (< 1024px) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E8DDCC] px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(38,59,50,0.08)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-[#263B32] tabular-nums">
                {formatPKR(product.price)}
              </div>
              <div className="text-[11px] text-[#57534E] truncate">
                {selectedSize} · {selectedColor}
              </div>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, qty, selectedSize, selectedColor, true)}
              className="min-h-[44px] px-4 sm:px-5 rounded-lg bg-[#263B32] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#10251D] disabled:opacity-45 shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#B69A65] shrink-0" />
              <span>{product.stock > 0 ? 'Add to Cart' : 'Sold Out'}</span>
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}
