import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { safeFetchJson } from '../utils/api';

export function Footer() {
  const { settings } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    setFeedback('');
    const res = await safeFetchJson<{ error?: string }>('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.isStaticFallback) {
      try {
        const key = 'ash_treasures_newsletter_v1';
        const prev = JSON.parse(localStorage.getItem(key) || '[]');
        const list = Array.isArray(prev) ? prev : [];
        if (!list.includes(email.trim().toLowerCase())) {
          localStorage.setItem(key, JSON.stringify([...list, email.trim().toLowerCase()]));
        }
      } catch {
        // ignore storage errors
      }
      setStatus('success');
      setFeedback('Thank you for joining the Ash & Treasures collectors list.');
      setEmail('');
      return;
    }
    if (!res.ok) {
      setStatus('error');
      setFeedback(res.error || 'Could not subscribe.');
      return;
    }
    setStatus('success');
    setFeedback('Thank you for joining the Ash & Treasures collectors list.');
    setEmail('');
  };

  const cleanWa = settings.whatsappBusinessNumber.replace(/[^0-9]/g, '') || '923001234567';

  return (
    <footer className="bg-[#263B32] text-[#F8F5EF] border-t border-[#10251D]">
      <div className="container-atelier section-py pb-[max(2.5rem,calc(2rem+env(safe-area-inset-bottom)))]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8">
          {/* Brand & Newsletter */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4 min-w-0">
            <Link to="/" className="font-brand text-xl sm:text-2xl font-bold tracking-[0.02em] text-white inline-block">
              Ash &amp; Treasures
            </Link>
            <p className="text-sm text-[#E8DDCC]/90 leading-relaxed max-w-sm">
              Authentic natural gemstone jewellery and carved stone art. Crafted to bring timeless
              craftsmanship and honest mineral beauty within everyday reach.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 max-w-sm">
              <label
                htmlFor="footer-newsletter"
                className="block text-xs font-semibold text-[#B69A65] mb-2"
              >
                Receive New Gemstone Releases &amp; Private Offers
              </label>
              <div className="flex flex-col min-[400px]:flex-row gap-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-lg bg-[#10251D]/70 border border-[#B69A65]/40 text-base sm:text-sm text-white placeholder:text-[#E8DDCC]/60 focus:outline-none focus:border-[#B69A65]"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="px-4 h-11 rounded-lg bg-[#B69A65] text-[#10251D] text-xs font-semibold hover:bg-[#E1C38A] transition-colors whitespace-nowrap shrink-0"
                >
                  {status === 'loading' ? 'Joining' : 'Subscribe'}
                </button>
              </div>
              {feedback && (
                <p
                  className={`text-xs mt-2 ${
                    status === 'error' ? 'text-[#ffdad6]' : 'text-[#E1C38A]'
                  }`}
                >
                  {feedback}
                </p>
              )}
            </form>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2 space-y-3 min-w-0">
            <h4 className="font-serif text-base font-medium text-white">Collections</h4>
            <ul className="space-y-1 text-sm text-[#E8DDCC]/85">
              <li>
                <Link to="/shop" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Shop All Pieces
                </Link>
              </li>
              <li>
                <Link to="/jewellery" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Fine Jewellery
                </Link>
              </li>
              <li>
                <Link to="/womens-collection" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Women&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/mens-collection" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Men&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/stone-art" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Stone Art &amp; Gua Sha
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-3 min-w-0">
            <h4 className="font-serif text-base font-medium text-white">Client Care &amp; Policies</h4>
            <ul className="space-y-1 text-sm text-[#E8DDCC]/85">
              <li>
                <Link to="/account" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  My Account &amp; Saved Bag
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('ash:open-ai-chat'))}
                  className="inline-flex items-center min-h-[36px] py-1 text-left hover:text-white transition-colors"
                >
                  Ask AI &amp; WhatsApp Support
                </button>
              </li>
              <li>
                <Link to="/return-policy" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  14-Day Return &amp; Exchange Policy
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Shipping &amp; Nationwide Delivery
                </Link>
              </li>
              <li>
                <Link to="/about" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Our Craft &amp; Gemstone Sourcing
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="inline-flex items-center min-h-[36px] py-1 hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-3 min-w-0">
            <h4 className="font-serif text-base font-medium text-white">Connect With Us</h4>
            <ul className="space-y-2.5 text-sm text-[#E8DDCC]/90">
              <li>
                <a
                  href={`https://wa.me/${cleanWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-0.5 hover:text-white transition-colors break-words"
                >
                  <MessageCircle className="w-4 h-4 text-[#B69A65] shrink-0" />
                  <span>WhatsApp: {settings.supportPhoneDisplay}</span>
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#B69A65] shrink-0" />
                <span>{settings.supportPhoneDisplay}</span>
              </li>
              <li>
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="inline-flex items-center gap-2 py-0.5 hover:text-white transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[#B69A65] shrink-0" />
                  <span>{settings.supportEmail}</span>
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>{settings.atelierAddress}</span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-[#E8DDCC]">
              <a
                href={`https://instagram.com/${settings.instagramHandle.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#B69A65]/40 hover:border-[#B69A65] text-white transition-colors"
              >
                <Instagram className="w-3.5 h-3.5 text-[#B69A65]" />
                Instagram
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#B69A65]/40 hover:border-[#B69A65] text-white transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 pt-6 border-t border-[#E8DDCC]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DDCC]/75 text-center sm:text-left">
          <p>&copy; {new Date().getFullYear()} Ash &amp; Treasures. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5 pr-0 md:pr-14 lg:pr-0">
            <Link to="/contact" className="inline-flex items-center min-h-[40px] py-1 hover:text-white transition-colors">
              Contact Boutique
            </Link>
            <Link to="/admin" className="inline-flex items-center min-h-[40px] py-1 hover:text-white transition-colors">
              Store Owner Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
