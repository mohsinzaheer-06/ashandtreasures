import { formatPKR, useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export function ShippingPolicyPage() {
  const { settings } = useStore();
  return (
    <div className="section-py-compact">
      <SeoHead
        title="Shipping & Delivery Policy — Ash & Treasures"
        description="Nationwide shipping across Pakistan with complimentary delivery on orders above Rs. 5,000."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
            Nationwide Logistics
          </p>
          <h1 className="fluid-page-title font-medium text-[#263B32]">
            Shipping &amp; Delivery Policy
          </h1>
        </div>

        <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5 text-sm sm:text-base text-[#57534E] leading-relaxed">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#263B32] mb-1.5">
              Nationwide Coverage Across Pakistan
            </h2>
            <p>
              We deliver to all major cities and regional towns across Punjab, Sindh, Islamabad
              Capital Territory, Khyber Pakhtunkhwa, Balochistan, Gilgit-Baltistan, and Azad
              Kashmir via trusted insured courier partners.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-xl font-medium text-[#263B32] mb-1.5">
              Free Shipping Threshold
            </h2>
            <p>
              Orders of <strong>{formatPKR(settings.freeShippingThreshold)}</strong> or above qualify
              for complimentary nationwide delivery. Orders below{' '}
              {formatPKR(settings.freeShippingThreshold)} carry a flat{' '}
              <strong>{formatPKR(settings.shippingFee)}</strong> delivery charge.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-xl font-medium text-[#263B32] mb-1.5">
              Dispatch &amp; Delivery Timelines
            </h2>
            <p>
              All in-stock pieces are inspected, gift-packed, and dispatched within 24 working
              hours. Estimated arrival: {settings.estimatedDeliveryText}. Customers receive order
              confirmation and dispatch tracking updates via WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="section-py-compact">
      <SeoHead
        title="Privacy Policy — Ash & Treasures"
        description="How Ash & Treasures protects your personal contact and delivery details."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="fluid-page-title font-medium text-[#263B32]">Privacy Policy</h1>
        <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-4 text-sm text-[#57534E] leading-relaxed">
          <p>
            Ash &amp; Treasures respects your privacy and collects only the details required to
            fulfil your gemstone jewellery orders, coordinate courier delivery, and provide support
            via WhatsApp or email.
          </p>
          <p>
            Information such as your full name, phone number, WhatsApp number, and shipping address
            is shared exclusively with our courier partners for delivery. We never sell or rent
            customer information to third-party marketers.
          </p>
          <p className="break-words">
            To update or delete your customer record, write to{' '}
            <span className="break-all">concierge@ashandtreasures.pk</span>.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="section-py-compact">
      <SeoHead
        title="Terms & Conditions — Ash & Treasures"
        description="Terms of purchase, natural stone variance disclosure, and return protections at Ash & Treasures."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="fluid-page-title font-medium text-[#263B32]">Terms &amp; Conditions</h1>
        <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-4 text-sm text-[#57534E] leading-relaxed">
          <p>
            <strong className="text-[#263B32]">Natural Stone Characteristics:</strong> Every gemstone
            in the Ash &amp; Treasures catalogue is natural. Subtle variations in veining, pyrite
            flecks, colour depth, and banding are authentic signatures of natural earth minerals
            rather than defects.
          </p>
          <p>
            <strong className="text-[#263B32]">Pricing &amp; Currency:</strong> All listed prices are
            in Pakistani Rupees (PKR). Promotional codes apply prior to shipping calculations unless
            otherwise noted.
          </p>
          <p>
            <strong className="text-[#263B32]">Order Verification &amp; Returns:</strong> Orders
            placed via Cash on Delivery or manual transfer may be confirmed via WhatsApp prior to
            dispatch. All purchases are covered by our 14-Day Return &amp; Exchange Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
