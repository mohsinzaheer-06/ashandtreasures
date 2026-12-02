import { useState, type FormEvent } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { safeFetchJson } from '../utils/api';

export function ReturnPolicyPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [itemDetails, setItemDetails] = useState('');
  const [resolutionType, setResolutionType] = useState<'refund' | 'exchange'>('exchange');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await safeFetchJson<{ returnRequest?: { id: string }; error?: string }>(
        '/api/returns',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber,
            customerName,
            phone,
            email,
            itemDetails,
            resolutionType,
            reason,
          }),
        }
      );
      if (res.isStaticFallback) {
        const localId = `RET-${Date.now().toString().slice(-6)}`;
        try {
          const key = 'ash_treasures_returns_v1';
          const prev = JSON.parse(localStorage.getItem(key) || '[]');
          const list = Array.isArray(prev) ? prev : [];
          list.unshift({
            id: localId,
            orderNumber,
            customerName,
            phone,
            email,
            itemDetails,
            resolutionType,
            reason,
            createdAt: new Date().toISOString(),
          });
          localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
        } catch {
          // ignore
        }
        setSubmittedId(localId);
        setOrderNumber('');
        setCustomerName('');
        setPhone('');
        setEmail('');
        setItemDetails('');
        setReason('');
        return;
      }
      if (!res.ok || !res.data?.returnRequest) {
        setError(res.error || 'Could not submit return request.');
        setSubmitting(false);
        return;
      }
      setSubmittedId(res.data.returnRequest.id);
      setOrderNumber('');
      setCustomerName('');
      setPhone('');
      setEmail('');
      setItemDetails('');
      setReason('');
    } catch {
      setError('Network error submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-py-compact">
      <SeoHead
        title="14-Day Return & Exchange Policy — Ash & Treasures"
        description="Shop with complete confidence at Ash & Treasures. Read our transparent 14-day return and exchange policy or submit a return request."
      />

      <div className="container-atelier grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
              Client Assurance
            </p>
            <h1 className="fluid-page-title font-medium text-[#263B32] mb-4">
              14-Day Return &amp; Exchange Policy
            </h1>
          </div>

          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-4 text-sm sm:text-base text-[#252525] leading-relaxed">
            <p className="font-serif text-lg sm:text-xl text-[#263B32]">
              &ldquo;Shop with complete confidence at Ash &amp; Treasures.&rdquo;
            </p>
            <p>
              We offer a 14-day return and exchange policy. If you are not satisfied with your
              purchase, you can request a return or exchange within 14 days of receiving your order.
            </p>
            <p>
              Eligible returns are processed without any deduction from the refundable product
              amount.
            </p>
            <p>
              Our goal is to provide a comfortable, transparent, and trustworthy shopping
              experience.
            </p>
          </div>

          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5 text-sm text-[#57534E] leading-relaxed">
            <h2 className="font-serif text-2xl font-medium text-[#263B32]">
              Return Guidelines &amp; Terms
            </h2>

            <div>
              <h3 className="font-semibold text-[#263B32] mb-1">1. Product Condition</h3>
              <p>
                Items must be returned unused, unworn, and in their original packaging including the
                Ash &amp; Treasures pouch/box and gemstone provenance card. Natural mineral stone
                art must be securely wrapped to prevent transit chipping.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[#263B32] mb-1">2. Proof of Purchase</h3>
              <p>
                Please reference your Order ID (e.g., AT-1001) or original courier invoice/receipt
                when submitting your return or exchange request.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[#263B32] mb-1">
                3. Return Shipping Responsibility
              </h3>
              <p>
                If an item arrives damaged, defective, or incorrect, Ash &amp; Treasures covers 100%
                of return pickup and replacement shipping costs. For change-of-mind or size
                exchanges, customers cover standard courier return postage while we ship your
                exchange promptly.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[#263B32] mb-1">4. Refund Processing Timeline</h3>
              <p>
                Once your returned piece reaches our studio and passes inspection, refunds are
                issued within <strong>3–5 working days</strong> via Bank Transfer, JazzCash, or
                Easypaisa with zero deduction from the refundable product amount.
              </p>
            </div>
          </div>
        </div>

        {/* Return Request Form */}
        <div className="lg:col-span-5 bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <RefreshCw className="w-5 h-5 text-[#B69A65] shrink-0" />
            <h2 className="font-serif text-2xl font-medium text-[#263B32]">
              Request Return or Exchange
            </h2>
          </div>
          <p className="text-xs text-[#57534E] mb-6">
            Submit your details below and our concierge will coordinate courier pickup via WhatsApp.
          </p>

          {submittedId ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#263B32] mx-auto" />
              <h3 className="font-serif text-xl text-[#263B32]">Return Request Logged</h3>
              <p className="text-xs text-[#57534E]">
                Reference: <strong>{submittedId}</strong>. Our team will message you on WhatsApp
                within 1 business day.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId('')}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32]"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Order ID *
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. AT-1001"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">
                    WhatsApp / Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">
                    Resolution *
                  </label>
                  <select
                    value={resolutionType}
                    onChange={(e) => setResolutionType(e.target.value as 'refund' | 'exchange')}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  >
                    <option value="exchange">Exchange for Size / Piece</option>
                    <option value="refund">Full Product Refund</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Item Name(s)
                </label>
                <input
                  type="text"
                  value={itemDetails}
                  onChange={(e) => setItemDetails(e.target.value)}
                  placeholder="e.g. Badakhshan Lapis Lazuli Bracelet"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Reason for Return / Exchange *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>

              {error && <p className="text-xs text-[#ba1a1a]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Return Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
