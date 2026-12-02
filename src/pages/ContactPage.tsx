import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { safeFetchJson } from '../utils/api';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Gemstone Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await safeFetchJson<{ error?: string }>('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      if (res.isStaticFallback) {
        try {
          const key = 'ash_treasures_contact_v1';
          const prev = JSON.parse(localStorage.getItem(key) || '[]');
          const list = Array.isArray(prev) ? prev : [];
          list.unshift({
            id: `inq-${Date.now()}`,
            name,
            phone,
            email,
            subject,
            message,
            createdAt: new Date().toISOString(),
          });
          localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
        } catch {
          // ignore
        }
        setSubmitted(true);
        setName('');
        setPhone('');
        setEmail('');
        setMessage('');
        return;
      }
      if (!res.ok) {
        setError(res.error || 'Could not send message.');
        setSending(false);
        return;
      }
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Network error sending message.');
    } finally {
      setSending(false);
    }
  };

  const waLink = `https://wa.me/${settings.whatsappBusinessNumber.replace(/[^0-9]/g, '')}`;

  return (
    <div className="section-py-compact">
      <SeoHead
        title="Contact Us — Ash & Treasures"
        description="Reach the Ash & Treasures concierge team via WhatsApp, email, or our boutique inquiry form."
      />

      <div className="container-atelier">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
            Boutique Concierge
          </p>
          <h1 className="fluid-page-title font-medium text-[#263B32] mb-3">Contact Us</h1>
          <p className="text-sm sm:text-base text-[#57534E]">
            Need sizing advice, gemstone authenticity details, or order assistance? Our team is
            happy to guide you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="lg:col-span-5 bg-[#263B32] text-[#F8F5EF] rounded-2xl p-5 sm:p-8 space-y-6">
            <h2 className="font-serif text-2xl font-medium text-white">Direct Channels</h2>
            <div className="space-y-4 text-sm">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-3.5 rounded-xl bg-[#10251D]/60 border border-[#B69A65]/40 hover:border-[#B69A65] transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-[#B69A65] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-white">WhatsApp Business Concierge</div>
                  <div className="text-xs text-[#E8DDCC] mt-0.5">{settings.supportPhoneDisplay}</div>
                </div>
              </a>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#B69A65] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-white">Phone Support</div>
                  <div className="text-xs text-[#E8DDCC] mt-0.5">
                    {settings.supportPhoneDisplay} · Mon–Sat, 10am – 8pm PKT
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#B69A65] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-white">Email</div>
                  <div className="text-xs text-[#E8DDCC] mt-0.5 break-all">{settings.supportEmail}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#B69A65] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-white">Atelier Studio</div>
                  <div className="text-xs text-[#E8DDCC] mt-0.5">{settings.atelierAddress}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#263B32] mx-auto" />
                <h2 className="font-serif text-2xl text-[#263B32]">Message Received</h2>
                <p className="text-sm text-[#57534E] max-w-md mx-auto">
                  Thank you for writing to Ash &amp; Treasures. Our concierge will respond to your
                  WhatsApp or email shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 min-h-[42px] px-5 py-2.5 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-serif text-2xl font-medium text-[#263B32] mb-2">
                  Send a Note
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                      Topic
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    >
                      <option>Gemstone Inquiry</option>
                      <option>Custom Sizing</option>
                      <option>Order Status</option>
                      <option>Gifting &amp; Bulk Orders</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                {error && <p className="text-xs text-[#ba1a1a]">{error}</p>}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full sm:w-auto px-6 h-12 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors"
                >
                  {sending ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
