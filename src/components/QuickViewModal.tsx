import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Heart, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, isWishlisted } =
    useStore();
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const closeQuickView = useCallback(() => setQuickViewProduct(null), [setQuickViewProduct]);
  useDialogBehavior(Boolean(quickViewProduct), closeQuickView);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(quickViewProduct.sizes[0] || 'Standard');
      setSelectedColor(quickViewProduct.colors[0] || 'Natural');
      setQty(1);
      setActiveImage(0);
    }
  }, [quickViewProduct]);

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${quickViewProduct.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeQuickView}
            className="fixed inset-0 bg-[#10251D]/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border border-[#E8DDCC] overflow-hidden boutique-shadow grid grid-cols-1 md:grid-cols-2 max-h-[90dvh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={closeQuickView}
              className="absolute top-2.5 right-2.5 z-20 w-11 h-11 flex items-center justify-center rounded-lg bg-white/95 border border-[#E8DDCC] text-[#263B32] hover:bg-[#F8F5EF]"
              aria-label="Close quick view"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-[#F6F3ED] p-3.5 sm:p-4 flex flex-col gap-3">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-white">
                <SafeImage
                  src={quickViewProduct.images[activeImage] || quickViewProduct.images[0]}
                  alt={quickViewProduct.name}
                  priority
                  className="w-full h-full object-cover"
                />
                {quickViewProduct.videoUrl && (
                  <Link
                    to={`/product/${quickViewProduct.slug}`}
                    onClick={closeQuickView}
                    className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10251D]/90 border border-[#B69A65]/60 text-[11px] font-semibold text-white hover:bg-[#263B32]"
                  >
                    <Film className="w-3.5 h-3.5 text-[#B69A65]" />
                    <span>See It In Motion</span>
                  </Link>
                )}
              </div>
              {quickViewProduct.images.length > 1 && (
                <div
                  className={`grid gap-1.5 sm:gap-2 ${
                    quickViewProduct.images.length === 2
                      ? 'grid-cols-2 max-w-[180px]'
                      : quickViewProduct.images.length === 3
                      ? 'grid-cols-3 max-w-[270px]'
                      : quickViewProduct.images.length === 4
                      ? 'grid-cols-4'
                      : 'grid-cols-5'
                  }`}
                >
                  {quickViewProduct.images.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={`Select view ${i + 1}`}
                      className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors ${
                        activeImage === i ? 'border-[#263B32]' : 'border-transparent opacity-70'
                      }`}
                    >
                      <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 flex flex-col">
              <div className="text-xs text-[#57534E] mb-1 pr-8">
                {quickViewProduct.gemstone} <span aria-hidden="true">·</span>{' '}
                {quickViewProduct.category}
              </div>

              <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32] mb-2">
                {quickViewProduct.name}
              </h3>

              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xl font-semibold text-[#263B32]">
                    {formatPKR(quickViewProduct.price)}
                  </span>
                  {quickViewProduct.originalPrice && (
                    <span className="text-sm text-[#57534E] line-through">
                      {formatPKR(quickViewProduct.originalPrice)}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-[#252525] tabular-nums">
                  <Star className="w-3.5 h-3.5 text-[#B69A65] fill-[#B69A65]" />
                  {quickViewProduct.rating.toFixed(1)} ({quickViewProduct.reviewCount})
                </span>
              </div>

              <p className="text-sm text-[#57534E] leading-relaxed mb-5">
                {quickViewProduct.shortDescription}
              </p>

              {/* Size Selector */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                  Size / Variant
                </label>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selectedSize === size
                          ? 'bg-[#263B32] text-white border-[#263B32]'
                          : 'bg-[#FCF9F3] text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Selector */}
              <div className="mb-5">
                <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                  Finish / Shade
                </label>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.colors.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedColor(col)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selectedColor === col
                          ? 'bg-[#263B32] text-white border-[#263B32]'
                          : 'bg-[#FCF9F3] text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-auto space-y-3 pt-4 border-t border-[#E8DDCC]">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="inline-flex items-center border border-[#E8DDCC] rounded-lg bg-[#FCF9F3] shrink-0">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-11 flex items-center justify-center text-[#263B32]"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-2.5 text-sm font-semibold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(quickViewProduct.stock || 10, q + 1))}
                      className="w-10 h-11 flex items-center justify-center text-[#263B32]"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(quickViewProduct.id)}
                    aria-label="Toggle wishlist"
                    className={`h-11 w-11 shrink-0 rounded-lg border flex items-center justify-center transition-colors ml-auto min-[380px]:ml-0 min-[380px]:order-3 ${
                      isWishlisted(quickViewProduct.id)
                        ? 'bg-[#263B32] border-[#263B32] text-white'
                        : 'border-[#E8DDCC] text-[#263B32] hover:border-[#B69A65]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${isWishlisted(quickViewProduct.id) ? 'fill-current' : ''}`}
                    />
                  </button>

                  <button
                    type="button"
                    disabled={quickViewProduct.stock <= 0}
                    onClick={() => {
                      addToCart(quickViewProduct, qty, selectedSize, selectedColor);
                      closeQuickView();
                    }}
                    className="basis-full min-[380px]:basis-0 min-[380px]:flex-1 min-[380px]:order-2 h-11 rounded-lg bg-[#263B32] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10251D] disabled:opacity-45 transition-colors px-4 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>
                      {quickViewProduct.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                    </span>
                  </button>
                </div>

                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  onClick={closeQuickView}
                  className="block text-center text-xs font-semibold text-[#263B32] hover:text-[#725B2C] underline underline-offset-4 py-1.5"
                >
                  View Full Gemstone Provenance &amp; Details
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
