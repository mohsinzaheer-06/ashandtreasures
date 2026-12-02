import { Link } from 'react-router-dom';
import { ArrowRight, Gem, MapPin, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export function AboutPage() {
  return (
    <div>
      <SeoHead
        title="About Us — Ash & Treasures"
        description="Learn how Ash & Treasures sources natural gemstones and crafts affordable luxury jewellery and stone art in Pakistan."
      />

      <section className="bg-[#FCF9F3] border-b border-[#E8DDCC] section-py">
        <div className="container-atelier grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C]">
              Our Heritage &amp; Craft
            </p>
            <h1 className="fluid-hero-title font-medium text-[#263B32] text-balance">
              More Than Jewellery. A Connection with Nature.
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              Ash &amp; Treasures was founded to bridge the gap between raw mineral authenticity and
              everyday wearable elegance. We believe genuine Lapis Lazuli, Nephrite Jade, K2 Jasper,
              Turkish Chalcedony, and Kunzite should be accessible without inflated luxury markups.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-[#E8DDCC]">
              <SafeImage
                src="/src/assets/images/editorial_brand_craft_1794915710938.jpg"
                alt="Ash & Treasures gemstone workshop table"
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section-py">
        <div className="container-atelier grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-7 space-y-3">
            <Gem className="w-6 h-6 text-[#B69A65]" />
            <h2 className="font-serif text-xl font-medium text-[#263B32]">Untreated Stones</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Every specimen is curated directly from trusted lapidary cutters. We never use dyed
              glass imitations or synthetic resin fillers—each inclusion tells a geological story.
            </p>
          </div>

          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-7 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#B69A65]" />
            <h2 className="font-serif text-xl font-medium text-[#263B32]">Honest Pricing</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              By working directly with master artisans and eliminating middlemen, we bring heirloom
              finish and 925 sterling or brass-gold settings at transparent PKR prices.
            </p>
          </div>

          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-7 space-y-3">
            <MapPin className="w-6 h-6 text-[#B69A65]" />
            <h2 className="font-serif text-xl font-medium text-[#263B32]">Crafted for Pakistan</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              From rare K2 Jasper sourced in Gilgit-Baltistan to sculpted Gua Sha stones for daily
              wellness, every order ships safely nationwide with 14-day return peace of mind.
            </p>
          </div>
        </div>

        <div className="container-atelier mt-10 sm:mt-12 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3.5 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors"
          >
            Explore the Collection
            <ArrowRight className="w-4 h-4 text-[#B69A65]" />
          </Link>
        </div>
      </section>
    </div>
  );
}
