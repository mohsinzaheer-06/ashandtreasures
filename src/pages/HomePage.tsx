import { useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, ShieldCheck, Star, Truck, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { useProximityHover } from '../hooks/useProximityHover';

interface ProximityMedallion {
  label: string;
  tag: string;
  image: string;
  to: string;
  x: string;
  y: string;
  r: string;
}

const PROXIMITY_MEDALLIONS: ProximityMedallion[] = [
  {
    label: 'Lapis Lazuli',
    tag: 'Badakhshan',
    image: '/src/assets/images/product_lapis_bracelet_1794915708009.jpg',
    to: '/shop?gemstone=Lapis+Lazuli',
    x: '12%',
    y: '18%',
    r: '-2deg',
  },
  {
    label: 'Nephrite Jade',
    tag: 'Harmony',
    image: '/src/assets/images/product_jade_necklace_1794915707752.jpg',
    to: '/shop?gemstone=Nephrite+Jade',
    x: '27.2%',
    y: '31%',
    r: '2deg',
  },
  {
    label: 'K2 Jasper',
    tag: 'Karakoram',
    image: '/src/assets/images/product_k2_jasper_pendant_1794915708841.jpg',
    to: '/shop?gemstone=K2+Jasper',
    x: '42.4%',
    y: '15%',
    r: '-2deg',
  },
  {
    label: 'Blue Chalcedony',
    tag: 'Serenity',
    image: '/src/assets/images/product_chalcedony_earrings_1794915709065.jpg',
    to: '/shop?gemstone=Turkish+Blue+Chalcedony',
    x: '57.6%',
    y: '29%',
    r: '2deg',
  },
  {
    label: 'Lilac Kunzite',
    tag: 'Radiance',
    image: '/src/assets/images/product_kunzite_beads_1794915709851.jpg',
    to: '/shop?gemstone=Kunzite',
    x: '72.8%',
    y: '17%',
    r: '-2deg',
  },
  {
    label: 'Red Jasper',
    tag: 'Grounding',
    image: '/src/assets/images/product_mens_jasper_bracelet_1794915709635.jpg',
    to: '/shop?gemstone=Red+Jasper',
    x: '88%',
    y: '27%',
    r: '2deg',
  },
];

const CATEGORIES = [
  {
    title: 'Gemstone Necklaces',
    image: '/src/assets/images/product_jade_necklace_1794915707752.jpg',
    to: '/shop?category=Gemstone+Necklaces',
  },
  {
    title: 'Bracelets',
    image: '/src/assets/images/product_lapis_bracelet_1794915708009.jpg',
    to: '/shop?category=Bracelets',
  },
  {
    title: 'Pendants',
    image: '/src/assets/images/product_k2_jasper_pendant_1794915708841.jpg',
    to: '/shop?category=Pendants',
  },
  {
    title: 'Beads',
    image: '/src/assets/images/product_kunzite_beads_1794915709851.jpg',
    to: '/shop?category=Beads',
  },
  {
    title: 'Earrings',
    image: '/src/assets/images/product_chalcedony_earrings_1794915709065.jpg',
    to: '/shop?category=Earrings',
  },
  {
    title: "Men's Bracelets",
    image: '/src/assets/images/product_mens_jasper_bracelet_1794915709635.jpg',
    to: "/shop?category=Men's+Bracelets",
  },
  {
    title: "Men's Rings",
    image: '/src/assets/images/product_mens_lapis_ring_1794915708710.jpg',
    to: "/shop?category=Men's+Rings",
  },
  {
    title: 'Gua Sha Stones',
    image: '/src/assets/images/product_guasha_green_jade_1794915709516.jpg',
    to: '/shop?category=Gua+Sha+Stones',
  },
  {
    title: 'Stone Art',
    image: '/src/assets/images/product_stone_art_sculpture_1794915711004.jpg',
    to: '/shop?category=Stone+Art',
  },
];

const GEMSTONE_GUIDE = [
  {
    name: 'Lapis Lazuli',
    origin: 'Badakhshan Belt',
    hardness: '5.5 Mohs',
    description:
      'Celestial ultramarine stone flecked with natural golden pyrite. Revered across centuries for clarity, composure, and regal poise.',
    image: '/src/assets/images/product_lapis_bracelet_1794915708009.jpg',
  },
  {
    name: 'Nephrite Jade',
    origin: 'Northern Mountain Deposits',
    hardness: '6.5 Mohs',
    description:
      'Dense, silky-lustre emerald mineral admired for soothing balance and enduring heirloom resilience.',
    image: '/src/assets/images/product_jade_necklace_1794915707752.jpg',
  },
  {
    name: 'K2 Jasper',
    origin: 'Skardu / K2 Foothills, Pakistan',
    hardness: '6.0 Mohs',
    description:
      'Rare snow-white granite punctuated by striking azurite blue spheres, found at the base of the Karakoram peaks.',
    image: '/src/assets/images/product_k2_jasper_pendant_1794915708841.jpg',
  },
  {
    name: 'Turkish Blue Chalcedony',
    origin: 'Eskişehir, Turkey',
    hardness: '6.5 – 7.0 Mohs',
    description:
      'Translucent sky-blue quartz prized for its calm, watery glow and luminous cabochon polish.',
    image: '/src/assets/images/product_chalcedony_earrings_1794915709065.jpg',
  },
  {
    name: 'Kunzite',
    origin: 'Chitral & Nuristan Pegmatites',
    hardness: '6.5 – 7.0 Mohs',
    description:
      'Delicate lilac-pink spodumene crystal exhibiting gentle pleochroism and romantic soft luminance.',
    image: '/src/assets/images/product_kunzite_beads_1794915709851.jpg',
  },
  {
    name: 'Green Jasper',
    origin: 'Natural Mineral Quarries',
    hardness: '6.5 Mohs',
    description:
      'Earthy moss-and-forest marbled quartz cool to the touch, ideal for sculpted Gua Sha wellness tools and organic stone art.',
    image: '/src/assets/images/product_guasha_green_jade_1794915709516.jpg',
  },
  {
    name: 'Red Jasper',
    origin: 'Iron-Rich Silica Veins',
    hardness: '6.5 – 7.0 Mohs',
    description:
      'Warm terracotta mineral layered with natural ochre ribbons, favoured for grounded men’s bracelets and sculptural decor.',
    image: '/src/assets/images/product_mens_jasper_bracelet_1794915709635.jpg',
  },
  {
    name: 'Jasper',
    origin: 'Curated Artisan Quarries',
    hardness: '6.5 – 7.0 Mohs',
    description:
      'Opaque microcrystalline silica celebrating painterly geological banding across freeform obelisks and desk sculptures.',
    image: '/src/assets/images/product_stone_art_sculpture_1794915711004.jpg',
  },
];

const GALLERY_IMAGES = [
  {
    src: '/src/assets/images/hero_gemstone_atelier_1794915707350.jpg',
    caption: 'Lapis Lazuli, Jade & K2 Jasper Atelier Pairings',
  },
  {
    src: '/src/assets/images/product_chalcedony_earrings_1794915709065.jpg',
    caption: 'Turkish Blue Chalcedony in Morning Light',
  },
  {
    src: '/src/assets/images/product_mens_lapis_ring_1794915708710.jpg',
    caption: '925 Sterling Signet Craftsmanship',
  },
  {
    src: '/src/assets/images/product_stone_art_sculpture_1794915711004.jpg',
    caption: 'Sculpted Mineral Obelisks & Stone Art',
  },
];

export function HomePage() {
  const { products, sampleReviews } = useStore();
  const [activeGemIdx, setActiveGemIdx] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 8);
  const activeGem = GEMSTONE_GUIDE[activeGemIdx];

  // Signature cursor-proximity scale wave across the 6 signature stones (safe margin scale on tablet/desktop)
  useProximityHover(stageRef, {
    selector: '.proximity-card',
    radius: 165,
    maxScale: 1.32,
    duration: 0.22,
    elevateOnHover: true,
    minViewportWidth: 768,
  });

  return (
    <div>
      <SeoHead
        title="Ash & Treasures — Natural Gemstone Jewellery & Stone Art"
        description="Discover authentic natural gemstone jewellery, handcrafted bracelets, pendants, rings, Gua Sha stones, and sculpted stone art at Ash & Treasures."
      />

      {/* C. Hero Section */}
      <section className="border-b border-[#E8DDCC] bg-[#FCF9F3]">
        <div className="container-atelier section-py-compact lg:py-14 xl:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col justify-center min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.12em] uppercase text-[#725B2C] mb-2 sm:mb-3">
                Natural Gemstones · Handcrafted Atelier
              </p>
              <h1 className="fluid-hero-title font-semibold text-[#263B32] text-balance mb-3.5 sm:mb-5">
                Nature&apos;s Beauty. Timeless Treasures.
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-[#57534E] leading-relaxed max-w-xl mb-5 sm:mb-8">
                Discover the elegance of natural gemstones, thoughtfully crafted into timeless
                jewellery and unique stone art.
              </p>
              <div className="flex flex-col min-[380px]:flex-row flex-wrap items-stretch min-[380px]:items-center gap-3">
                <Link
                  to="/shop"
                  className="min-h-[46px] px-6 py-3 rounded-xl sm:rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Explore Collection
                  <ArrowRight className="w-4 h-4 text-[#B69A65]" />
                </Link>
                <a
                  href="#bestsellers"
                  className="min-h-[46px] px-6 py-3 rounded-xl sm:rounded-lg border-[1.5px] border-[#B69A65] text-[#263B32] text-sm font-semibold hover:bg-[#E8DDCC]/40 transition-colors inline-flex items-center justify-center whitespace-nowrap"
                >
                  Shop Bestsellers
                </a>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 min-w-0"
            >
              <div className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-[16/10] max-h-[540px] w-full rounded-2xl overflow-hidden border border-[#E8DDCC] boutique-shadow">
                <SafeImage
                  src="/src/assets/images/hero_gemstone_atelier_1794915707350.jpg"
                  alt="Ash & Treasures natural gemstone bracelets, pendants, and sculpted green jade Gua Sha stone"
                  priority
                  sizes="(max-width: 1023px) 100vw, 58vw"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* C2. Compact Signature Stone Index */}
      <section className="section-py-compact bg-[#F8F5EF] border-b border-[#E8DDCC]">
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5 sm:mb-6">
            <div className="max-w-xl">
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                Signature Minerals
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                Explore by Natural Stone
              </h2>
            </div>
            <p className="text-xs text-[#57534E] hidden md:block">
              Hover a mineral to preview &amp; click to filter pieces
            </p>
          </div>

          {/* Mobile & small tablet clean grid — zero absolute/translate offsets */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:hidden">
            {PROXIMITY_MEDALLIONS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="group min-h-[120px] flex flex-col items-center justify-center gap-2 p-3.5 bg-white border border-[#E8DDCC]/90 rounded-2xl shadow-[0_4px_14px_-6px_rgba(38,59,50,0.06)] hover:border-[#B69A65] transition-colors text-center"
              >
                <div className="w-14 h-14 min-[380px]:w-16 min-[380px]:h-16 rounded-full overflow-hidden border-2 border-[#B69A65]/80 bg-white shadow-sm group-hover:border-[#263B32] transition-colors shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="leading-tight space-y-0.5 max-w-full">
                  <span className="font-serif text-[13px] font-semibold text-[#263B32] block">
                    {item.label}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.08em] text-[#725B2C] block">
                    {item.tag}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Tablet (768px+) & Desktop interactive proximity wave */}
          <div
            ref={stageRef}
            className="hidden md:block relative w-full max-w-[1160px] mx-auto rounded-2xl bg-[#FCF9F3] border border-[#E8DDCC] h-[235px] lg:h-[225px] boutique-shadow cursor-pointer"
          >
            {PROXIMITY_MEDALLIONS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                style={
                  {
                    '--x': item.x,
                    '--y': item.y,
                    '--r': item.r,
                  } as CSSProperties
                }
                className="proximity-card proximity-scattered-card group flex flex-col items-center justify-center gap-2 p-1.5 rounded-full transition-colors focus:outline-none"
              >
                <div className="w-[68px] h-[68px] lg:w-[74px] lg:h-[74px] rounded-full overflow-hidden border-2 border-[#B69A65]/80 bg-white shadow-sm group-hover:border-[#263B32] transition-colors shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-center leading-tight space-y-0.5">
                  <span className="font-serif text-[12px] lg:text-[13px] font-semibold text-[#263B32] block whitespace-nowrap">
                    {item.label}
                  </span>
                  <span className="text-[9px] lg:text-[9.5px] uppercase tracking-[0.08em] text-[#725B2C] block">
                    {item.tag}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* D. Shop by Category */}
      <section className="section-py">
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                Curated Departments
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs sm:text-sm font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1.5 underline underline-offset-4 self-start sm:self-auto py-1.5"
            >
              View Entire Catalogue
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-5">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.title}
                to={cat.to}
                className="group relative bg-white border border-[#E8DDCC] rounded-2xl overflow-hidden hover:border-[#B69A65] hover:-translate-y-0.5 transition-all duration-200 min-w-0 flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F6F3ED] overflow-hidden">
                  <SafeImage
                    src={cat.image}
                    alt={cat.title}
                    sizes="(max-width: 359px) 100vw, (max-width: 639px) 50vw, (max-width: 1279px) 33vw, 20vw"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
                  <h3 className="font-serif text-sm sm:text-base font-medium text-[#263B32] group-hover:text-[#725B2C] transition-colors leading-snug">
                    {cat.title}
                  </h3>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#57534E] group-hover:text-[#263B32]">
                    Shop Now <ArrowRight className="w-3 h-3 text-[#B69A65]" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* E. Bestselling Collection */}
      <section
        id="bestsellers"
        className="section-py bg-[#FCF9F3] border-y border-[#E8DDCC]"
      >
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                Most Loved Pieces
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                Bestselling Collection
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1.5 underline underline-offset-4 self-start sm:self-auto py-1.5"
            >
              Shop All Bestsellers
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 min-[414px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
            {bestsellers.map((product) => (
              <div key={product.id} className="relative min-w-0">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* F. Discover Natural Gemstones */}
      <section className="section-py">
        <div className="container-atelier">
          <div className="max-w-2xl mb-5 sm:mb-8">
            <p className="text-[11px] sm:text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
              Earth&apos;s Mineral Library
            </p>
            <h2 className="fluid-section-title font-medium text-[#263B32] mb-2 sm:mb-3">
              Discover Natural Gemstones
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              Every stone in our collection is selected for natural colour, mineral integrity, and
              honest provenance. Select a stone below to explore its story.
            </p>
          </div>

          <div className="relative mb-5 sm:mb-8">
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2.5 pb-1.5 sm:pb-0 snap-x pr-6 sm:pr-0">
              {GEMSTONE_GUIDE.map((gem, idx) => (
                <button
                  key={gem.name}
                  type="button"
                  onClick={() => setActiveGemIdx(idx)}
                  className={`snap-start min-h-[44px] px-4 py-2 rounded-xl sm:rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    activeGemIdx === idx
                      ? 'bg-[#263B32] text-white border-[#263B32] shadow-xs'
                      : 'bg-white text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                  }`}
                >
                  {gem.name}
                </button>
              ))}
            </div>
            <div
              aria-hidden="true"
              className="sm:hidden pointer-events-none absolute top-0 right-0 bottom-1.5 w-8 bg-gradient-to-l from-[#F8F5EF] to-transparent"
            />
          </div>

          <div className="bg-white border border-[#E8DDCC] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:min-h-[380px] bg-[#F6F3ED]">
              <SafeImage
                src={activeGem.image}
                alt={activeGem.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 p-5 sm:p-8 lg:p-10 flex flex-col justify-center min-w-0">
              <div className="text-xs text-[#725B2C] font-medium mb-1.5 sm:mb-2">
                {activeGem.origin} <span aria-hidden="true">·</span> Hardness {activeGem.hardness}
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32] mb-3 sm:mb-4">
                {activeGem.name}
              </h3>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed mb-5 sm:mb-7">
                {activeGem.description}
              </p>
              <div>
                <Link
                  to={`/shop?gemstone=${encodeURIComponent(activeGem.name)}`}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl sm:rounded-lg bg-[#263B32] text-white text-xs sm:text-sm font-semibold hover:bg-[#10251D] transition-colors w-full min-[400px]:w-auto"
                >
                  <span className="truncate">Explore {activeGem.name} Collection</span>
                  <ArrowRight className="w-4 h-4 text-[#B69A65] shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. Why Shop With Ash & Treasures */}
      <section className="section-py-compact bg-[#263B32] text-[#F8F5EF]">
        <div className="container-atelier">
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="space-y-2">
              <ShieldCheck className="w-6 h-6 text-[#B69A65]" />
              <h3 className="font-serif text-lg font-medium text-white">Buy with Confidence</h3>
              <p className="text-sm text-[#E8DDCC]/85 leading-relaxed">
                Authentic natural gemstones verified for mineral purity and crafted with honest
                materials.
              </p>
            </div>
            <div className="space-y-2">
              <RefreshCw className="w-6 h-6 text-[#B69A65]" />
              <h3 className="font-serif text-lg font-medium text-white">
                14-Day Returns &amp; Exchange
              </h3>
              <p className="text-sm text-[#E8DDCC]/85 leading-relaxed">
                Full 14-day return and exchange window with zero deduction on eligible product
                refunds.
              </p>
            </div>
            <div className="space-y-2">
              <Sparkles className="w-6 h-6 text-[#B69A65]" />
              <h3 className="font-serif text-lg font-medium text-white">Nationwide Delivery</h3>
              <p className="text-sm text-[#E8DDCC]/85 leading-relaxed">
                Insured, tracked doorstep courier across Lahore, Karachi, Islamabad, and all of
                Pakistan.
              </p>
            </div>
            <div className="space-y-2">
              <Truck className="w-6 h-6 text-[#B69A65]" />
              <h3 className="font-serif text-lg font-medium text-white">
                Free Shipping Above Rs. 5,000
              </h3>
              <p className="text-sm text-[#E8DDCC]/85 leading-relaxed">
                Complimentary nationwide delivery automatically unlocked on all orders Rs. 5,000 and
                above.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* H. Brand Story */}
      <section className="section-py bg-[#FCF9F3] border-b border-[#E8DDCC]">
        <div className="container-atelier">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-[#E8DDCC]">
                <SafeImage
                  src="/src/assets/images/editorial_brand_craft_1794915710938.jpg"
                  alt="Artisanal gemstone bench with uncut Lapis Lazuli, Jade, and brass calipers"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-3.5 sm:space-y-4">
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C]">
                Our Philosophy
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32] text-balance">
                More Than Jewellery. A Connection with Nature.
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                Ash &amp; Treasures began with a simple conviction: natural gemstones shaped over
                geological millennia belong in daily life—not locked behind inaccessible boutique
                markups. From the granite valleys of Gilgit-Baltistan to master lapidary benches, we
                curate authentic stones that age with grace.
              </p>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                Whether worn as a Lapis Lazuli signet, gifted as a Nephrite Jade pendant, or placed
                on a desk as sculpted stone art, each piece celebrates quiet luxury and tactile
                permanence.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 rounded-lg border-[1.5px] border-[#B69A65] text-sm font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40 transition-colors"
                >
                  Read Our Story
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H2. Living With Stone Art & Worn Jewellery */}
      <section className="section-py bg-white border-b border-[#E8DDCC]">
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                In Wear &amp; In Space
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                How to Wear Jewellery &amp; Live with Stone Art
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] mt-2">
                From layered Nephrite Jade at the collarbone and 925 sterling signet rings to
                Gua Sha facial rituals and carved mineral obelisks on your study console—discover
                what each piece means in daily life.
              </p>
            </div>
            <Link
              to="/stone-art"
              className="text-sm font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1.5 underline underline-offset-4 whitespace-nowrap self-start sm:self-auto py-1.5"
            >
              Explore Stone Art Guide
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            <article className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F6F3ED] overflow-hidden">
                <SafeImage
                  src="/src/assets/images/model_wearing_jade_lapis_jewellery_1794999407989.jpg"
                  alt="Model wearing Nephrite Jade necklace and Badakhshan Lapis Lazuli bracelet"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col">
                <h3 className="font-serif text-base sm:text-lg font-medium text-[#263B32]">
                  Women&apos;s Everyday Pairings
                </h3>
                <p className="text-xs sm:text-[13px] text-[#57534E] leading-relaxed">
                  Wear Nephrite Jade at 18&quot; over crisp ivory linen and stack Lapis Lazuli at
                  your wrist—symbolizing serene heart balance and clear intuition.
                </p>
                <Link
                  to="/womens-collection"
                  className="mt-auto pt-2 min-h-[36px] text-xs font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1"
                >
                  Shop Women&apos;s <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                </Link>
              </div>
            </article>

            <article className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F6F3ED] overflow-hidden">
                <SafeImage
                  src="/src/assets/images/model_wearing_mens_ring_bracelet_1794999408713.jpg"
                  alt="Model wearing Men's 925 sterling silver Lapis Lazuli signet ring and Red Jasper bracelet"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col">
                <h3 className="font-serif text-base sm:text-lg font-medium text-[#263B32]">
                  Men&apos;s Signet &amp; Wrist Craft
                </h3>
                <p className="text-xs sm:text-[13px] text-[#57534E] leading-relaxed">
                  Pair our 925 silver Lapis signet ring with terracotta Red Jasper beads beside a
                  timepiece—expressing grounded endurance, poise, and heritage.
                </p>
                <Link
                  to="/mens-collection"
                  className="mt-auto pt-2 min-h-[36px] text-xs font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1"
                >
                  Shop Men&apos;s <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                </Link>
              </div>
            </article>

            <article className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F6F3ED] overflow-hidden">
                <SafeImage
                  src="/src/assets/images/model_using_guasha_ritual_1794999408872.jpg"
                  alt="Model performing gentle facial Gua Sha skincare ritual with Green Jasper"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col">
                <h3 className="font-serif text-base sm:text-lg font-medium text-[#263B32]">
                  Mindful Gua Sha Skincare Ritual
                </h3>
                <p className="text-xs sm:text-[13px] text-[#57534E] leading-relaxed">
                  Glide cool Green Jasper upward along the jawline with facial oil for 3 minutes to
                  release tension and transform skincare into daily calm.
                </p>
                <Link
                  to="/shop?category=Gua+Sha+Stones"
                  className="mt-auto pt-2 min-h-[36px] text-xs font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1"
                >
                  Shop Gua Sha <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                </Link>
              </div>
            </article>

            <article className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F6F3ED] overflow-hidden">
                <SafeImage
                  src="/src/assets/images/stone_art_interior_living_1794999408939.jpg"
                  alt="Polished Lapis Lazuli obelisk and Red Jasper sculpture styled on a living room console"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col">
                <h3 className="font-serif text-base sm:text-lg font-medium text-[#263B32]">
                  Stone Art for Desk &amp; Living
                </h3>
                <p className="text-xs sm:text-[13px] text-[#57534E] leading-relaxed">
                  Anchor bookshelves, study desks, and console trays with carved obelisks and
                  monoliths—bringing natural earth geometry and quiet focus indoors.
                </p>
                <Link
                  to="/stone-art"
                  className="mt-auto pt-2 min-h-[36px] text-xs font-semibold text-[#263B32] hover:text-[#725B2C] inline-flex items-center gap-1"
                >
                  Explore Stone Art <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* I. Customer Reviews */}
      <section className="section-py">
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                Client Impressions (Sample Reviews)
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                Treasured Across Pakistan
              </h2>
            </div>
            <p className="text-xs text-[#57534E] max-w-md">
              Sample customer testimonials shown until live verified post-purchase reviews are
              collected.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {sampleReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white border border-[#E8DDCC] rounded-xl p-5 sm:p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 mb-3">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 text-[#B69A65] fill-[#B69A65]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#252525] leading-relaxed mb-5">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-[#E8DDCC]/70">
                  <div className="font-serif text-base font-medium text-[#263B32]">
                    {review.customerName} · {review.city}
                  </div>
                  <Link
                    to={`/product/${review.productSlug}`}
                    className="text-xs text-[#725B2C] hover:underline inline-block mt-0.5 py-1"
                  >
                    {review.productName}
                  </Link>
                  <span className="text-[11px] text-[#57534E] block mt-0.5">{review.dateLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* J. Instagram / Social Gallery */}
      <section className="section-py-compact bg-[#FCF9F3] border-t border-[#E8DDCC]">
        <div className="container-atelier">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
                @ashandtreasures.pk
              </p>
              <h2 className="fluid-section-title font-medium text-[#263B32]">
                Styled in Natural Light
              </h2>
            </div>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[#263B32] hover:text-[#725B2C] underline underline-offset-4 self-start sm:self-auto py-1.5"
            >
              Follow on Instagram
            </a>
          </div>

          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {GALLERY_IMAGES.map((item) => (
              <div
                key={item.caption}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E8DDCC]"
              >
                <SafeImage
                  src={item.src}
                  alt={item.caption}
                  sizes="(max-width: 379px) 100vw, (max-width: 1023px) 50vw, 25vw"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 sm:p-3.5">
                  <p className="text-[11px] sm:text-xs text-white font-medium leading-snug">
                    {item.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
