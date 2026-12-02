import { Eye, Film, Heart, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const wishlisted = isWishlisted(product.id);

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="group bg-white border border-[#E8DDCC] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-8px_rgba(38,59,50,0.08)] min-w-0 h-full">
      {/* Image Frame */}
      <div className="relative aspect-[4/3] bg-[#F6F3ED] overflow-hidden shrink-0">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.name}
            sizes="(max-width: 479px) 100vw, (max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Single subtle corner tag */}
        {discountPct > 0 ? (
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-[#263B32] text-white text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md tabular-nums">
            Save {discountPct}%
          </span>
        ) : product.isBestseller ? (
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-[#B69A65] text-white text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md">
            Bestseller
          </span>
        ) : null}

        {/* Subtle Video-in-Motion cue when admin uploaded a model video */}
        {product.videoUrl && (
          <span
            title="Includes Model Video"
            className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#10251D]/85 text-[#F8F5EF] border border-[#B69A65]/50 text-[10px] font-medium"
          >
            <Film className="w-3 h-3 text-[#B69A65]" />
            <span>In Motion</span>
          </span>
        )}

        {/* Wishlist & Quick View Controls */}
        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-colors shadow-xs ${
              wishlisted
                ? 'bg-[#263B32] border-[#263B32] text-white'
                : 'bg-white/95 border-[#E8DDCC] text-[#263B32] hover:border-[#B69A65]'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="hidden sm:flex w-11 h-11 rounded-xl bg-white/95 border border-[#E8DDCC] text-[#263B32] hover:border-[#B69A65] items-center justify-center transition-colors shadow-xs"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Metadata */}
      <div className="p-3.5 sm:p-4 lg:p-5 flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#57534E] mb-1.5">
          <span className="truncate font-medium">
            {product.gemstone}
            <span className="hidden sm:inline"> · {product.category}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[#252525] tabular-nums">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#B69A65] fill-[#B69A65]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-[15px] sm:text-base lg:text-lg font-medium text-[#252525] hover:text-[#263B32] transition-colors line-clamp-2 mb-3 leading-snug"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3 border-t border-[#E8DDCC]/60 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums min-w-0">
            <span className="text-[15px] sm:text-base font-semibold text-[#263B32]">
              {formatPKR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[11px] sm:text-xs text-[#57534E] line-through">
                {formatPKR(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#263B32] text-white hover:bg-[#10251D] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
            <span>{product.stock > 0 ? 'Add to Cart' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
