import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  Building2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  UserCheck,
} from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { saveLocalOrder, safeFetchJson } from '../utils/api';
import type { Order, PaymentMethod, SavedAddress, SavedPaymentMethod } from '../types';

const PROVINCES = [
  'Punjab',
  'Sindh',
  'Islamabad Capital Territory',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

const PAYMENT_LABELS: Record<
  PaymentMethod,
  { title: string; subtitle: string }
> = {
  cod: {
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay in cash to the courier upon parcel arrival anywhere in Pakistan.',
  },
  bank_transfer: {
    title: 'Bank Transfer (IBFT)',
    subtitle: 'Transfer directly to Ash & Treasures Atelier bank account.',
  },
  jazzcash: {
    title: 'JazzCash Mobile Wallet',
    subtitle: 'Instant mobile transfer via JazzCash app or USSD.',
  },
  easypaisa: {
    title: 'Easypaisa Mobile Wallet',
    subtitle: 'Quick mobile wallet transfer via Easypaisa app.',
  },
  online_gateway: {
    title: 'Online Card / Payment Gateway',
    subtitle: 'Verified merchant gateway settlement.',
  },
};

export function CheckoutPage() {
  const {
    user,
    authToken,
    cart,
    subtotal,
    discountAmount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    shippingFee,
    total,
    settings,
    clearCart,
    refreshStore,
    refreshAccount,
    addSavedAddress,
    addSavedPaymentMethod,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('Punjab');
  const [postalCode, setPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const availableMethods = settings.enabledPaymentMethods;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    availableMethods[0] || 'cod'
  );
  const [paymentReference, setPaymentReference] = useState('');

  // Saved selection state for signed-in customers
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [newAddressLabel, setNewAddressLabel] = useState('');

  const [selectedSavedPaymentId, setSelectedSavedPaymentId] = useState<string>('');
  const [savePaymentPref, setSavePaymentPref] = useState(false);
  const [paymentAccountHint, setPaymentAccountHint] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleApplyCoupon = async (overrideCode?: string) => {
    const codeToTry = (overrideCode ?? couponInput).trim();
    if (!codeToTry) {
      setCouponError('Please enter a promo or PayPak discount code.');
      return;
    }
    setCouponError('');
    setCouponLoading(true);
    const res = await applyCoupon(codeToTry);
    setCouponLoading(false);
    if (!res.ok) {
      setCouponError(res.error || 'Invalid or ineligible promo code.');
      return;
    }
    setCouponInput('');
  };

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setWhatsapp(addr.whatsapp || addr.phone);
    setSameAsPhone(!addr.whatsapp || addr.whatsapp === addr.phone);
    setAddress(addr.address);
    setCity(addr.city);
    setProvince(addr.province);
    setPostalCode(addr.postalCode || '');
    setSaveNewAddress(false);
  };

  const applySavedPayment = (pm: SavedPaymentMethod) => {
    setSelectedSavedPaymentId(pm.id);
    if (availableMethods.includes(pm.method)) {
      setPaymentMethod(pm.method);
    }
    setPaymentAccountHint(pm.accountIdentifier || '');
    setSavePaymentPref(false);
  };

  // Auto-populate default saved address, profile email, and default payment method when logged in
  useEffect(() => {
    if (!user) return;
    if (!email && user.email) setEmail(user.email);

    if (user.savedAddresses.length > 0 && !selectedAddressId && !address) {
      const def = user.savedAddresses.find((a) => a.isDefault) || user.savedAddresses[0];
      applySavedAddress(def);
    } else if (!fullName && user.fullName) {
      setFullName(user.fullName);
      if (user.phone) setPhone(user.phone);
    }

    if (user.savedPaymentMethods.length > 0 && !selectedSavedPaymentId) {
      const defPm =
        user.savedPaymentMethods.find((p) => p.isDefault) || user.savedPaymentMethods[0];
      applySavedPayment(defPm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (cart.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <SeoHead title="Checkout — Ash & Treasures" description="Complete your Ash & Treasures order." />
        <h1 className="font-serif text-3xl text-[#263B32] mb-3">Your Bag is Empty</h1>
        <p className="text-sm text-[#57534E] mb-6">
          Add gemstone jewellery or stone art to your shopping bag before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const effectiveWhatsApp = sameAsPhone ? phone : whatsapp || phone;

      // Optionally save new address or payment preference to logged-in user account
      if (user && authToken) {
        if (saveNewAddress && !selectedAddressId) {
          await addSavedAddress({
            label: newAddressLabel.trim() || `${city.trim()} Address`,
            fullName: fullName.trim(),
            phone: phone.trim(),
            whatsapp: effectiveWhatsApp.trim(),
            address: address.trim(),
            city: city.trim(),
            province,
            postalCode: postalCode.trim() || undefined,
            isDefault: user.savedAddresses.length === 0,
          });
        }
        if (savePaymentPref && paymentMethod !== 'online_gateway') {
          await addSavedPaymentMethod({
            method: paymentMethod,
            label: PAYMENT_LABELS[paymentMethod].title,
            accountName: fullName.trim(),
            accountIdentifier: paymentAccountHint.trim() || undefined,
            isDefault: user.savedPaymentMethods.length === 0,
          });
        }
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await safeFetchJson<{
        order?: Order;
        whatsappLog?: unknown;
        error?: string;
      }>('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customer: {
            fullName,
            phone,
            whatsapp: effectiveWhatsApp,
            email: email || undefined,
            address,
            city,
            province,
            postalCode: postalCode || undefined,
            orderNotes: orderNotes || undefined,
          },
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
          })),
          discountCode: appliedCoupon?.code,
          paymentMethod,
          paymentReference: paymentReference || undefined,
        }),
      });

      if (res.isStaticFallback) {
        const nowIso = new Date().toISOString();
        const orderSeq = Math.floor(1100 + (Date.now() % 8800));
        const orderNumber = `AT-${orderSeq}`;
        const localOrder: Order = {
          id: `ord-local-${Date.now()}`,
          orderNumber,
          userId: user?.id,
          customer: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            whatsapp: effectiveWhatsApp.trim(),
            email: email.trim() || undefined,
            address: address.trim(),
            city: city.trim(),
            province,
            postalCode: postalCode.trim() || undefined,
            orderNotes: orderNotes.trim() || undefined,
          },
          items: cart.map((item) => ({
            productId: item.productId,
            name: item.name,
            slug: item.slug,
            gemstone: item.gemstone,
            quantity: item.quantity,
            unitPrice: item.price,
            lineTotal: item.price * item.quantity,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
            image: item.image,
          })),
          subtotal,
          discountCode: discountAmount > 0 ? appliedCoupon?.code : undefined,
          discountAmount,
          shippingFee,
          total,
          paymentMethod,
          paymentReference: paymentReference.trim() || undefined,
          paymentStatus:
            paymentMethod === 'cod'
              ? 'pending'
              : paymentReference.trim()
              ? 'awaiting_verification'
              : 'pending',
          status: 'confirmed',
          whatsappNotificationStatus: 'unconfigured',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        saveLocalOrder(localOrder);
        clearCart();
        await Promise.all([refreshStore(), refreshAccount()]);
        navigate(`/order-confirmation/${localOrder.orderNumber}`, {
          state: { order: localOrder },
        });
        return;
      }

      if (!res.ok || !res.data?.order) {
        setError(res.error || 'Could not place order. Please review your details.');
        setSubmitting(false);
        return;
      }

      clearCart();
      await Promise.all([refreshStore(), refreshAccount()]);
      navigate(`/order-confirmation/${res.data.order.orderNumber}`, {
        state: { order: res.data.order, whatsappLog: res.data.whatsappLog },
      });
    } catch {
      setError('Network error submitting order. Please try again.');
      setSubmitting(false);
    }
  };

  const renderMethodIcon = (method: PaymentMethod) => {
    switch (method) {
      case 'cod':
        return <Banknote className="w-5 h-5 text-[#B69A65]" />;
      case 'bank_transfer':
        return <Building2 className="w-5 h-5 text-[#B69A65]" />;
      case 'jazzcash':
      case 'easypaisa':
        return <Smartphone className="w-5 h-5 text-[#B69A65]" />;
      case 'online_gateway':
        return <CreditCard className="w-5 h-5 text-[#B69A65]" />;
    }
  };

  const manualInstructions =
    paymentMethod === 'bank_transfer'
      ? settings.bankTransferInstructions
      : paymentMethod === 'jazzcash'
      ? settings.jazzCashInstructions
      : paymentMethod === 'easypaisa'
      ? settings.easypaisaInstructions
      : '';

  return (
    <div className="section-py-compact">
      <SeoHead
        title="Checkout — Ash & Treasures"
        description="Secure checkout with Cash on Delivery, Bank Transfer, JazzCash, and Easypaisa across Pakistan."
      />

      <div className="container-atelier">
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
              Secure Boutique Checkout
            </p>
            <h1 className="fluid-page-title font-medium text-[#263B32]">
              Delivery &amp; Payment
            </h1>
          </div>

          {!user ? (
            <div className="flex items-start sm:items-center gap-3 bg-white border border-[#E8DDCC] rounded-xl px-4 py-3 text-xs">
              <UserCheck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5 sm:mt-0" />
              <span className="text-[#57534E]">
                Have an account?{' '}
                <Link
                  to="/login?redirect=/checkout"
                  className="font-semibold text-[#263B32] underline underline-offset-4"
                >
                  Sign in to load saved addresses &amp; payment methods
                </Link>
              </span>
            </div>
          ) : (
            <div className="text-xs text-[#263B32] font-medium">
              Signed in as <strong>{user.fullName}</strong> ·{' '}
              <Link to="/account" className="underline text-[#725B2C]">
                Manage Account
              </Link>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Customer & Delivery Details */}
            <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5">
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
                1. Customer &amp; Delivery Address
              </h2>

              {/* Saved Address Selector when signed in */}
              {user && user.savedAddresses.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#263B32] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B69A65]" />
                    Saved Addresses
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {user.savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className={`text-left p-3.5 rounded-xl border transition-colors ${
                          selectedAddressId === addr.id
                            ? 'border-[#263B32] bg-[#FCF9F3]'
                            : 'border-[#E8DDCC] hover:border-[#B69A65]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#263B32]">{addr.label}</div>
                        <div className="text-xs text-[#57534E] truncate mt-0.5">
                          {addr.address}, {addr.city}
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId('');
                        setAddress('');
                        setCity('');
                        setPostalCode('');
                        setSaveNewAddress(true);
                      }}
                      className={`text-left p-3.5 rounded-xl border border-dashed text-xs font-semibold transition-colors ${
                        selectedAddressId === ''
                          ? 'border-[#263B32] bg-[#FCF9F3] text-[#263B32]'
                          : 'border-[#E8DDCC] text-[#57534E] hover:border-[#B69A65]'
                      }`}
                    >
                      + Use a Different Delivery Address
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqui"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="whatsapp" className="text-xs font-semibold text-[#263B32]">
                      WhatsApp Number *
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#57534E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsPhone}
                        onChange={(e) => setSameAsPhone(e.target.checked)}
                        className="accent-[#263B32]"
                      />
                      Same as phone
                    </label>
                  </div>
                  <input
                    id="whatsapp"
                    type="tel"
                    required
                    value={sameAsPhone ? phone : whatsapp}
                    disabled={sameAsPhone}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm disabled:opacity-65 focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="email" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Email Address <span className="font-normal text-[#57534E]">(optional)</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="For digital receipt updates"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Complete Delivery Address *
                  </label>
                  <input
                    id="address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (selectedAddressId) setSelectedAddressId('');
                    }}
                    placeholder="House / Apartment, Street, Sector or Block"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div>
                  <label htmlFor="city" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    City *
                  </label>
                  <input
                    id="city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore, Karachi, Islamabad..."
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div>
                  <label htmlFor="province" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Province *
                  </label>
                  <select
                    id="province"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  >
                    {PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="postalCode" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Postal Code <span className="font-normal text-[#57534E]">(optional)</span>
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 54000"
                    className="w-full h-12 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="orderNotes" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                    Order Notes <span className="font-normal text-[#57534E]">(optional)</span>
                  </label>
                  <textarea
                    id="orderNotes"
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Gift wrapping request, preferred delivery timing, or wrist sizing note..."
                    className="w-full p-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                  />
                </div>

                {user && !selectedAddressId && (
                  <div className="sm:col-span-2 pt-1 space-y-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#263B32] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveNewAddress}
                        onChange={(e) => setSaveNewAddress(e.target.checked)}
                        className="accent-[#263B32]"
                      />
                      Save this delivery address to my account for future orders
                    </label>
                    {saveNewAddress && (
                      <input
                        type="text"
                        value={newAddressLabel}
                        onChange={(e) => setNewAddressLabel(e.target.value)}
                        placeholder="Address nickname (e.g. Home, Office)"
                        className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-4">
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
                2. Payment Method
              </h2>

              {user && user.savedPaymentMethods.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#263B32]">
                    Your Saved Payment Preferences
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {user.savedPaymentMethods.map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => applySavedPayment(pm)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                          selectedSavedPaymentId === pm.id
                            ? 'bg-[#263B32] text-white border-[#263B32]'
                            : 'bg-[#FCF9F3] text-[#263B32] border-[#E8DDCC] hover:border-[#B69A65]'
                        }`}
                      >
                        {pm.label}
                        {pm.accountIdentifier ? ` · ${pm.accountIdentifier}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {availableMethods.map((method) => {
                  const info = PAYMENT_LABELS[method];
                  const isOnlineUnconfigured =
                    method === 'online_gateway' && !settings.onlineGatewayConfigured;

                  return (
                    <label
                      key={method}
                      className={`flex items-start gap-3.5 p-4 rounded-xl border transition-colors ${
                        isOnlineUnconfigured
                          ? 'opacity-55 cursor-not-allowed bg-[#F6F3ED] border-[#E8DDCC]'
                          : paymentMethod === method
                          ? 'border-[#263B32] bg-[#FCF9F3] cursor-pointer'
                          : 'border-[#E8DDCC] hover:border-[#B69A65] cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled={isOnlineUnconfigured}
                        checked={paymentMethod === method}
                        onChange={() => {
                          setPaymentMethod(method);
                          setSelectedSavedPaymentId('');
                        }}
                        className="mt-1 accent-[#263B32]"
                      />
                      <div className="mt-0.5">{renderMethodIcon(method)}</div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-[#263B32]">{info.title}</div>
                        <div className="text-xs text-[#57534E] mt-0.5">
                          {isOnlineUnconfigured
                            ? 'Requires live merchant gateway configuration on the server.'
                            : info.subtitle}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {manualInstructions && (
                <div className="p-4 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC] space-y-3">
                  <p className="text-xs font-semibold text-[#263B32]">Payment Instructions</p>
                  <p className="text-xs text-[#57534E] leading-relaxed">{manualInstructions}</p>
                  <div>
                    <label
                      htmlFor="paymentReference"
                      className="block text-xs font-semibold text-[#263B32] mb-1"
                    >
                      Transaction ID / Reference{' '}
                      <span className="font-normal text-[#57534E]">(optional, if paid already)</span>
                    </label>
                    <input
                      id="paymentReference"
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="e.g. TID / IBFT Reference Number"
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-white text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                  </div>
                </div>
              )}

              {user && !selectedSavedPaymentId && paymentMethod !== 'online_gateway' && (
                <div className="pt-1 space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#263B32] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={savePaymentPref}
                      onChange={(e) => setSavePaymentPref(e.target.checked)}
                      className="accent-[#263B32]"
                    />
                    Save this payment method to my account
                  </label>
                  {savePaymentPref && paymentMethod !== 'cod' && (
                    <input
                      type="text"
                      value={paymentAccountHint}
                      onChange={(e) => setPaymentAccountHint(e.target.value)}
                      placeholder={
                        paymentMethod === 'bank_transfer'
                          ? 'Bank / last 4 digits (e.g. Meezan •••• 4512)'
                          : 'Your mobile wallet number (e.g. 0300-XXXXXXX)'
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
              Order Summary
            </h2>

            <div className="divide-y divide-[#E8DDCC]/70 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                  className="py-3 flex gap-3 sm:gap-3.5 items-center"
                >
                  <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                    <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-sm font-medium text-[#252525] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      Qty {item.quantity} · {item.selectedSize}
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-[#263B32] tabular-nums shrink-0">
                    {formatPKR(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Promo Code / Discount Code UI */}
            <div className="border-t border-[#E8DDCC] pt-4 space-y-2.5">
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 bg-[#FCF9F3] border border-[#B69A65]/60 rounded-xl px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[#263B32] font-semibold">
                      <Tag className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                      <span className="truncate">
                        {appliedCoupon.code} applied (-{formatPKR(discountAmount)})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-0.5">{appliedCoupon.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-xs font-medium text-[#57534E] hover:text-[#252525] underline ml-2 shrink-0 py-1"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="checkout-promo"
                      className="text-xs font-semibold text-[#263B32]"
                    >
                      Promo Code / Card Discount
                    </label>
                    <span className="text-[11px] font-medium text-[#725B2C]">
                      PayPak: up to 50% off
                    </span>
                  </div>
                  <div className="flex flex-col min-[360px]:flex-row gap-2">
                    <input
                      id="checkout-promo"
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="Code (e.g. PAYPAK50, WELCOME10)"
                      className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                    <button
                      type="button"
                      disabled={couponLoading}
                      onClick={() => handleApplyCoupon()}
                      className="px-4 h-11 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {couponLoading ? 'Applying...' : 'Apply'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#57534E]">
                    <span>Available offers:</span>
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon('PAYPAK50')}
                      className="font-semibold text-[#263B32] underline underline-offset-2 hover:text-[#725B2C]"
                    >
                      PAYPAK50 (Up to 50% PayPak)
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon('WELCOME10')}
                      className="font-semibold text-[#263B32] underline underline-offset-2 hover:text-[#725B2C]"
                    >
                      WELCOME10 (10%)
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-[#ba1a1a]">{couponError}</p>}
                </div>
              )}
            </div>

            <div className="space-y-2 text-sm border-t border-[#E8DDCC] pt-4">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#252525]">{formatPKR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#263B32]">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatPKR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#57534E]">
                <span>Shipping</span>
                <span className="tabular-nums text-[#252525]">
                  {shippingFee === 0 ? 'Free' : formatPKR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E8DDCC] text-lg font-semibold text-[#263B32]">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatPKR(total)}</span>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-[#ffdad6] text-[#93000a] text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] disabled:opacity-55 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 text-[#B69A65]" />
              {submitting ? 'Confirming Your Order...' : `Place Order — ${formatPKR(total)}`}
            </button>

            <div className="space-y-2 text-xs text-[#57534E] pt-2">
              <div className="flex items-start gap-2">
                <Truck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>Estimated delivery: {settings.estimatedDeliveryText}</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5" />
                <span>
                  14-day return and exchange protection with zero deduction on eligible refunds.
                </span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
