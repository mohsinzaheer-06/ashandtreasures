import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ChevronDown, Heart, Lock, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { useProximityHover } from '../hooks/useProximityHover';
import type { CollectionGroup, GemstoneType, ProductCategory } from '../types';

interface CatalogPageProps {
  title: string;
  subtitle: string;
  presetCollection?: CollectionGroup;
  jewelleryOnly?: boolean;
  wishlistOnly?: boolean;
}

const ALL_CATEGORIES: ProductCategory[] = [
  'Gemstone Necklaces',
  'Bracelets',
  'Pendants',
  'Beads',
  'Earrings',
  "Men's Bracelets",
  "Men's Rings",
  'Gua Sha Stones',
  'Stone Art',
];

const ALL_GEMSTONES: GemstoneType[] = [
  'Lapis Lazuli',
  'Nephrite Jade',
  'K2 Jasper',
  'Turkish Blue Chalcedony',
  'Kunzite',
  'Green Jasper',
  'Red Jasper',
  'Jasper',
];

export function CatalogPage({
  title,
  subtitle,
  presetCollection,
  jewelleryOnly,
  wishlistOnly,
}: CatalogPageProps) {
  const { products, wishlist, loading, user } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') || 'all'
  );
  const [selectedGemstone, setSelectedGemstone] = useState<string>(
    searchParams.get('gemstone') || 'all'
  );
  const [priceRange, setPriceRange] = useState<
    'all' | 'under-3000' | '3000-6000' | '6000-10000' | '10000-plus'
  >('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>(
    'featured'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const catalogGridRef = useRef<HTMLDivElement>(null);

  useProximityHover(catalogGridRef, {
    selector: '.proximity-card',
    radius: 260,
    maxScale: 1.03,
    duration: 0.32,
    elevateOnHover: true,
    minViewportWidth: 1024,
  });

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedGemstone(searchParams.get('gemstone') || 'all');
    setPriceRange('all');
  }, [searchParams, presetCollection, jewelleryOnly, wishlistOnly]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (wishlistOnly) {
      list = list.filter((p) => wishlist.includes(p.id));
    }
    if (presetCollection) {
      list = list.filter((p) => p.collection === presetCollection || p.collection === 'unisex');
    }
    if (jewelleryOnly) {
      list = list.filter((p) => p.collection !== 'stone-art');
    }
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (selectedGemstone !== 'all') {
      list = list.filter((p) => p.gemstone.toLowerCase() === selectedGemstone.toLowerCase());
    }
    if (priceRange === 'under-3000') {
      list = list.filter((p) => p.price < 3000);
    } else if (priceRange === '3000-6000') {
      list = list.filter((p) => p.price >= 3000 && p.price <= 6000);
    } else if (priceRange === '6000-10000') {
      list = list.filter((p) => p.price > 6000 && p.price <= 10000);
    } else if (priceRange === '10000-plus') {
      list = list.filter((p) => p.price > 10000);
    }
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          p.gemstone.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle) ||
          p.shortDescription.toLowerCase().includes(needle)
      );
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        list.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    }

    return list;
  }, [
    products,
    wishlistOnly,
    wishlist,
    presetCollection,
    jewelleryOnly,
    selectedCategory,
    selectedGemstone,
    priceRange,
    query,
    sortBy,
  ]);

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedGemstone !== 'all' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0);

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedGemstone('all');
    setPriceRange('all');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="min-h-[70vh]">
      <SeoHead
        title={`${title} — Ash & Treasures`}
        description={`${subtitle} Browse natural gemstone jewellery and carved stone art with nationwide delivery across Pakistan.`}
      />

      {/* Page Header */}
      <section className="bg-[#FCF9F3] border-b border-[#E8DDCC] section-py-compact">
        <div className="container-atelier">
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
            Ash &amp; Treasures Collection
          </p>
          <h1 className="fluid-page-title font-medium text-[#263B32] mb-2.5 sm:mb-3">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>
      </section>

      {/* Filter & Sort Toolbar */}
      <section className="container-atelier py-6 sm:py-8">
        {/* Mobile Quick Gemstone Horizontal Scroll Strip (clean container padding, zero negative margins) */}
        <div className="relative mb-4 sm:hidden">
          <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1 pr-6 snap-x">
            <button
              type="button"
              onClick={() => setSelectedGemstone('all')}
              className={`snap-start min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                selectedGemstone === 'all'
                  ? 'bg-[#263B32] text-white border-[#263B32]'
                  : 'bg-white text-[#252525] border-[#E8DDCC]'
              }`}
            >
              All Gemstones
            </button>
            {ALL_GEMSTONES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGemstone(g)}
                className={`snap-start min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  selectedGemstone.toLowerCase() === g.toLowerCase()
                    ? 'bg-[#263B32] text-white border-[#263B32]'
                    : 'bg-white text-[#252525] border-[#E8DDCC]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 bottom-1 w-8 bg-gradient-to-l from-[#F8F5EF] to-transparent"
          />
        </div>

        <div className="bg-white border border-[#E8DDCC] rounded-2xl p-3.5 sm:p-5 mb-6 sm:mb-8 space-y-3 sm:space-y-4">
          {/* Responsive Filter Toolbar: comfortable 2-row grid on tablets (768–1279px) & single row >= 1280px */}
          <div className="grid grid-cols-1 md:grid-cols-4 xl:grid-cols-12 gap-2.5 sm:gap-3">
            <div className="md:col-span-4 xl:col-span-4 relative">
              <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by stone or style (e.g. Lapis, Jade)..."
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
              />
            </div>

            {/* Mobile Filter Drawer Trigger & Sort Row (< 768px) */}
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 md:hidden">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((o) => !o)}
                aria-expanded={mobileFiltersOpen}
                className="h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-xs font-semibold text-[#263B32] flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#B69A65]" />
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#57534E] transition-transform ${
                    mobileFiltersOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort products"
                className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#B69A65]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>

            {/* Category, Gemstone & Price Range Selectors */}
            <div
              className={`${
                mobileFiltersOpen ? 'block' : 'hidden'
              } md:block md:col-span-1 xl:col-span-2`}
            >
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#B69A65]"
              >
                <option value="all">All Categories</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`${
                mobileFiltersOpen ? 'block' : 'hidden'
              } md:block md:col-span-1 xl:col-span-2`}
            >
              <select
                value={selectedGemstone}
                onChange={(e) => setSelectedGemstone(e.target.value)}
                aria-label="Filter by gemstone"
                className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#B69A65]"
              >
                <option value="all">All Gemstones</option>
                {ALL_GEMSTONES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`${
                mobileFiltersOpen ? 'block' : 'hidden'
              } md:block md:col-span-1 xl:col-span-2`}
            >
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
                aria-label="Filter by price range"
                className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#B69A65]"
              >
                <option value="all">All Prices</option>
                <option value="under-3000">Under Rs. 3,000</option>
                <option value="3000-6000">Rs. 3,000 – Rs. 6,000</option>
                <option value="6000-10000">Rs. 6,000 – Rs. 10,000</option>
                <option value="10000-plus">Above Rs. 10,000</option>
              </select>
            </div>

            <div className="hidden md:block md:col-span-1 xl:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort products"
                className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-sm text-[#252525] focus:outline-none focus:border-[#B69A65]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E8DDCC]/60 text-xs text-[#57534E]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
              <span className="tabular-nums">Showing {filtered.length} handcrafted pieces</span>
            </div>
            {(query || selectedCategory !== 'all' || selectedGemstone !== 'all' || priceRange !== 'all') && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 min-h-[36px] py-1 text-[#263B32] font-semibold hover:text-[#725B2C]"
              >
                <X className="w-3.5 h-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {wishlistOnly && !user ? (
          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-6 sm:p-12 text-center max-w-lg mx-auto space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#FCF9F3] border border-[#E8DDCC] flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-[#B69A65]" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#263B32]">
              Sign In to View Your Wishlist
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Login to save your wishlist so that we can remind you what you want whenever you
              visit Ash &amp; Treasures.
            </p>
            <div className="flex flex-col min-[380px]:flex-row flex-wrap items-stretch min-[380px]:items-center justify-center gap-3 pt-1">
              <Link
                to="/login?redirect=/wishlist"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
              >
                <Lock className="w-4 h-4 text-[#B69A65]" />
                Login to Save Wishlist
              </Link>
              <Link
                to="/login?mode=register&redirect=/wishlist"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border-[1.5px] border-[#B69A65] text-[#263B32] text-sm font-semibold hover:bg-[#E8DDCC]/40"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 min-[414px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-white border border-[#E8DDCC] rounded-2xl h-72 sm:h-80 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-6 sm:p-12 text-center max-w-lg mx-auto">
            <h2 className="font-serif text-2xl text-[#263B32] mb-2">
              {wishlistOnly ? 'Your wishlist is empty' : 'No matching pieces found'}
            </h2>
            <p className="text-sm text-[#57534E] mb-6">
              {wishlistOnly
                ? 'Tap the heart icon on any gemstone bracelet, necklace, or stone art sculpture to save it here.'
                : 'Try clearing one of your active filters or explore our full natural gemstone collection.'}
            </p>
            {wishlistOnly ? (
              <Link
                to="/shop"
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
              >
                Explore Collection
              </Link>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div
            ref={catalogGridRef}
            className="grid grid-cols-1 min-[414px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6"
          >
            {filtered.map((product) => (
              <div key={product.id} className="proximity-card relative min-w-0 will-change-transform">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}

        {/* Dedicated How to Use Stone Art & Meaning Guide */}
        {presetCollection === 'stone-art' && (
          <div className="mt-10 sm:mt-14 bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B69A65]" />
                Curator&apos;s Guide to Stone Art &amp; Rituals
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32] mb-2">
                How to Use Stone Art &amp; What It Means in Your Space
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Natural stone art is crafted both to be lived with visually and used mindfully each
                day—anchoring modern homes and skincare rituals to millions of years of mineral
                craftsmanship.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
              <div className="bg-white border border-[#E8DDCC] rounded-xl overflow-hidden flex flex-col sm:flex-row">
                <div className="sm:w-48 aspect-[4/3] sm:aspect-auto shrink-0 bg-[#F6F3ED]">
                  <SafeImage
                    src="/src/assets/images/stone_art_interior_living_1794999408939.jpg"
                    alt="Sculpted Lapis Lazuli and Red Jasper Stone Art arranged in a living space"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 sm:p-5 space-y-2">
                  <h3 className="font-serif text-lg sm:text-xl font-medium text-[#263B32]">
                    Architectural Living &amp; Study Desks
                  </h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    Place a Lapis Lazuli obelisk or Red Jasper monolith on stacked hardcover books,
                    study tables, or entryway consoles. Stone obelisks traditionally symbolize focus
                    and clarity, turning everyday workspaces into calm sanctuaries.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E8DDCC] rounded-xl overflow-hidden flex flex-col sm:flex-row">
                <div className="sm:w-48 aspect-[4/3] sm:aspect-auto shrink-0 bg-[#F6F3ED]">
                  <SafeImage
                    src="/src/assets/images/model_using_guasha_ritual_1794999408872.jpg"
                    alt="Woman performing gentle facial Gua Sha skincare massage with Green Jasper"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 sm:p-5 space-y-2">
                  <h3 className="font-serif text-lg sm:text-xl font-medium text-[#263B32]">
                    Daily Gua Sha Wellness Ritual
                  </h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    Pair cool Green Jasper Gua Sha tools with lightweight botanical facial oil. Glide
                    gently upward along the neck, jawline, and cheekbones for 3 minutes each
                    morning or night to ease tension and invite mindful stillness.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
