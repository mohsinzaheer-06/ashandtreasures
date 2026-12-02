import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import type { SavedPaymentMethod } from '../types';

const PROVINCES = [
  'Punjab',
  'Sindh',
  'Islamabad Capital Territory',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

const METHOD_NAMES: Record<SavedPaymentMethod['method'], string> = {
  cod: 'Cash on Delivery (COD)',
  bank_transfer: 'Bank Transfer (IBFT)',
  jazzcash: 'JazzCash Mobile Wallet',
  easypaisa: 'Easypaisa Mobile Wallet',
};

export function AccountPage() {
  const {
    user,
    authLoading,
    userOrders,
    cart,
    subtotal,
    setCartOpen,
    logout,
    updateProfile,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    addSavedPaymentMethod,
    updateSavedPaymentMethod,
    deleteSavedPaymentMethod,
  } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'cart' | 'addresses' | 'payments' | 'orders' | 'profile'>('cart');

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrWhatsapp, setAddrWhatsapp] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrProvince, setAddrProvince] = useState('Punjab');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);

  // Payment method form
  const [showPayForm, setShowPayForm] = useState(false);
  const [payMethod, setPayMethod] = useState<SavedPaymentMethod['method']>('jazzcash');
  const [payLabel, setPayLabel] = useState('');
  const [payAccountName, setPayAccountName] = useState('');
  const [payIdentifier, setPayIdentifier] = useState('');
  const [payDefault, setPayDefault] = useState(true);

  // Profile form
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profMarketingOptIn, setProfMarketingOptIn] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/account', { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user) {
      setProfName(user.fullName);
      setProfPhone(user.phone || '');
      setProfMarketingOptIn(Boolean(user.marketingOptIn));
      setAddrName(user.fullName);
      setAddrPhone(user.phone || '');
      setAddrWhatsapp(user.phone || '');
    }
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#57534E]">
        Loading your Ash &amp; Treasures account...
      </div>
    );
  }

  const handleSaveAddress = async (e: FormEvent) => {
    e.preventDefault();
    const res = await addSavedAddress({
      label: addrLabel || `${addrCity} Address`,
      fullName: addrName,
      phone: addrPhone,
      whatsapp: addrWhatsapp || addrPhone,
      address: addrLine,
      city: addrCity,
      province: addrProvince,
      postalCode: addrPostal || undefined,
      isDefault: addrDefault,
    });
    if (res.ok) {
      setShowAddrForm(false);
      setAddrLabel('');
      setAddrLine('');
      setAddrCity('');
      setAddrPostal('');
    }
  };

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    const res = await addSavedPaymentMethod({
      method: payMethod,
      label: payLabel || METHOD_NAMES[payMethod],
      accountName: payAccountName || undefined,
      accountIdentifier: payIdentifier || undefined,
      isDefault: payDefault,
    });
    if (res.ok) {
      setShowPayForm(false);
      setPayLabel('');
      setPayAccountName('');
      setPayIdentifier('');
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    await updateProfile(profName, profPhone, profMarketingOptIn);
  };

  return (
    <div className="section-py-compact min-h-[75vh]">
      <SeoHead
        title="My Account — Ash & Treasures"
        description="Manage your saved shopping bag, delivery addresses, payment preferences, and order history."
      />

      <div className="container-atelier space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DDCC] pb-5 sm:pb-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
              Client Account
            </p>
            <h1 className="fluid-page-title font-medium text-[#263B32]">
              Welcome, {user.fullName}
            </h1>
            <p className="text-xs text-[#57534E] mt-1 break-all">
              {user.email} {user.phone ? `· ${user.phone}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E8DDCC] bg-white text-xs font-semibold text-[#263B32] hover:border-[#B69A65] self-start shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1 sm:pb-0">
          {[
            { id: 'cart', label: `Saved Bag (${cart.length})`, icon: ShoppingBag },
            {
              id: 'addresses',
              label: `Saved Addresses (${user.savedAddresses.length})`,
              icon: MapPin,
            },
            {
              id: 'payments',
              label: `Payment Methods (${user.savedPaymentMethods.length})`,
              icon: CreditCard,
            },
            { id: 'orders', label: `Order History (${userOrders.length})`, icon: Package },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-[#263B32] text-white border-[#263B32]'
                    : 'bg-white text-[#252525] border-[#E8DDCC] hover:border-[#B69A65]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* SAVED BAG TAB */}
        {tab === 'cart' && (
          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
                  Synced Shopping Bag
                </h2>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Every item added to your bag is automatically saved to your account across devices.
                </p>
              </div>
              {cart.length > 0 && (
                <div className="flex flex-wrap gap-2.5 sm:gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="min-h-[42px] px-4 py-2.5 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32]"
                  >
                    Edit Bag
                  </button>
                  <Link
                    to="/checkout"
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
                  >
                    Checkout ({formatPKR(subtotal)})
                    <ArrowRight className="w-3.5 h-3.5 text-[#B69A65]" />
                  </Link>
                </div>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#57534E]">Your saved shopping bag is currently empty.</p>
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold"
                >
                  Explore Collection
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E8DDCC]/70">
                {cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                    className="py-3.5 flex items-center gap-3 sm:gap-4"
                  >
                    <div className="w-14 h-12 sm:w-16 sm:h-14 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                      <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        className="font-serif text-sm sm:text-base font-medium text-[#263B32] hover:underline line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-[#57534E] truncate">
                        Qty {item.quantity} · {item.selectedSize} · {item.selectedColor}
                      </p>
                    </div>
                    <div className="text-sm font-semibold text-[#263B32] tabular-nums shrink-0">
                      {formatPKR(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SAVED ADDRESSES TAB */}
        {tab === 'addresses' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#263B32]">
                Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddrForm((s) => !s)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
              >
                <Plus className="w-4 h-4" />
                Add Address
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={handleSaveAddress}
                className="bg-white border border-[#B69A65] rounded-2xl p-6 space-y-4"
              >
                <h3 className="font-serif text-xl font-medium text-[#263B32]">
                  Save a New Delivery Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Address Label
                    </label>
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="e.g. Home, Office"
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={addrWhatsapp}
                      onChange={(e) => setAddrWhatsapp(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrLine}
                      onChange={(e) => setAddrLine(e.target.value)}
                      placeholder="House / Street / Sector"
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Province *
                    </label>
                    <select
                      value={addrProvince}
                      onChange={(e) => setAddrProvince(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    >
                      {PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#263B32] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrDefault}
                    onChange={(e) => setAddrDefault(e.target.checked)}
                    className="accent-[#263B32]"
                  />
                  Set as default delivery address
                </label>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold"
                  >
                    Save Address
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(false)}
                    className="px-4 py-2.5 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#57534E]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {user.savedAddresses.length === 0 ? (
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-8 text-center text-sm text-[#57534E]">
                No delivery addresses saved yet. Add one above for faster checkout.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white border border-[#E8DDCC] rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-serif text-lg font-medium text-[#263B32]">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#725B2C]">
                            <Star className="w-3 h-3 fill-[#B69A65] text-[#B69A65]" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#252525]">{addr.fullName}</p>
                      <p className="text-xs text-[#57534E] mt-1">{addr.address}</p>
                      <p className="text-xs text-[#57534E]">
                        {addr.city}, {addr.province}
                        {addr.postalCode ? ` (${addr.postalCode})` : ''}
                      </p>
                      <p className="text-xs text-[#57534E] mt-1">
                        Phone: {addr.phone} · WhatsApp: {addr.whatsapp}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#E8DDCC]/70 text-xs">
                      {!addr.isDefault ? (
                        <button
                          type="button"
                          onClick={() => updateSavedAddress(addr.id, { isDefault: true })}
                          className="font-semibold text-[#263B32] hover:underline"
                        >
                          Set as Default
                        </button>
                      ) : (
                        <span className="text-[#57534E]">Selected at checkout</span>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteSavedAddress(addr.id)}
                        className="inline-flex items-center gap-1 text-[#ba1a1a] hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SAVED PAYMENT METHODS TAB */}
        {tab === 'payments' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-[#263B32]">
                Saved Payment Methods
              </h2>
              <button
                type="button"
                onClick={() => setShowPayForm((s) => !s)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
              >
                <Plus className="w-4 h-4" />
                Save Payment Method
              </button>
            </div>

            {showPayForm && (
              <form
                onSubmit={handleSavePayment}
                className="bg-white border border-[#B69A65] rounded-2xl p-6 space-y-4 max-w-2xl"
              >
                <h3 className="font-serif text-xl font-medium text-[#263B32]">
                  Add Preferred Payment Method
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Payment Type *
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) =>
                        setPayMethod(e.target.value as SavedPaymentMethod['method'])
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    >
                      <option value="jazzcash">JazzCash Mobile Wallet</option>
                      <option value="easypaisa">Easypaisa Mobile Wallet</option>
                      <option value="bank_transfer">Bank Transfer (IBFT)</option>
                      <option value="cod">Cash on Delivery (COD)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Nickname / Label
                    </label>
                    <input
                      type="text"
                      value={payLabel}
                      onChange={(e) => setPayLabel(e.target.value)}
                      placeholder="e.g. My JazzCash, Meezan Account"
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>
                  {payMethod !== 'cod' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-[#263B32] mb-1">
                          Account Holder Name
                        </label>
                        <input
                          type="text"
                          value={payAccountName}
                          onChange={(e) => setPayAccountName(e.target.value)}
                          placeholder="Name on wallet / bank account"
                          className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#263B32] mb-1">
                          {payMethod === 'bank_transfer'
                            ? 'Bank Name / Last 4 Digits'
                            : 'Wallet Mobile Number'}
                        </label>
                        <input
                          type="text"
                          value={payIdentifier}
                          onChange={(e) => setPayIdentifier(e.target.value)}
                          placeholder={
                            payMethod === 'bank_transfer' ? 'e.g. Meezan •••• 4512' : '03XX-XXXXXXX'
                          }
                          className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                        />
                      </div>
                    </>
                  )}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#263B32] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payDefault}
                    onChange={(e) => setPayDefault(e.target.checked)}
                    className="accent-[#263B32]"
                  />
                  Set as default checkout payment method
                </label>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="min-h-[40px] px-5 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold"
                  >
                    Save Method
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPayForm(false)}
                    className="min-h-[40px] px-4 py-2.5 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#57534E]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {user.savedPaymentMethods.length === 0 ? (
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-8 text-center text-sm text-[#57534E]">
                No payment preferences saved yet. Save JazzCash, Easypaisa, Bank Transfer, or Cash
                on Delivery above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.savedPaymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="bg-white border border-[#E8DDCC] rounded-xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-serif text-lg font-medium text-[#263B32]">
                          {pm.label}
                        </span>
                        {pm.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#725B2C]">
                            <Star className="w-3 h-3 fill-[#B69A65] text-[#B69A65]" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-[#725B2C]">
                        {METHOD_NAMES[pm.method]}
                      </p>
                      {(pm.accountName || pm.accountIdentifier) && (
                        <p className="text-xs text-[#57534E] mt-1">
                          {pm.accountName} {pm.accountName && pm.accountIdentifier ? '·' : ''}{' '}
                          {pm.accountIdentifier}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#E8DDCC]/70 text-xs">
                      {!pm.isDefault ? (
                        <button
                          type="button"
                          onClick={() => updateSavedPaymentMethod(pm.id, { isDefault: true })}
                          className="py-1 font-semibold text-[#263B32] hover:underline"
                        >
                          Set as Default
                        </button>
                      ) : (
                        <span className="text-[#57534E]">Pre-selected at checkout</span>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteSavedPaymentMethod(pm.id)}
                        className="py-1 inline-flex items-center gap-1 text-[#ba1a1a] hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ORDER HISTORY TAB */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#263B32]">Order History</h2>
            {userOrders.length === 0 ? (
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-8 text-center text-sm text-[#57534E]">
                You haven&apos;t placed any orders under this account yet.
              </div>
            ) : (
              userOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-serif text-lg font-medium text-[#263B32]">
                      Order #{order.orderNumber}
                    </div>
                    <div className="text-xs text-[#57534E] mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        dateStyle: 'medium',
                      })}{' '}
                      · Status: <strong className="capitalize text-[#263B32]">{order.status}</strong>{' '}
                      · {order.items.length} item(s)
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-[#263B32] tabular-nums">
                      {formatPKR(order.total)}
                    </span>
                    <Link
                      to={`/order-confirmation/${order.orderNumber}`}
                      className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40"
                    >
                      View Receipt
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && (
          <form
            onSubmit={handleProfileSave}
            className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-4 max-w-lg"
          >
            <h2 className="font-serif text-2xl font-medium text-[#263B32]">Account Profile</h2>
            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#F6F3ED] text-base sm:text-sm text-[#57534E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-1">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={profPhone}
                onChange={(e) => setProfPhone(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC] text-xs text-[#57534E] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={profMarketingOptIn}
                onChange={(e) => setProfMarketingOptIn(e.target.checked)}
                className="mt-0.5 accent-[#263B32] w-4 h-4 shrink-0"
              />
              <span>
                Receive marketing emails and messages regarding latest product listings and discount
                offers.
              </span>
            </label>

            {user.consentAccepted && (
              <div className="p-3.5 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC] text-xs space-y-1">
                <div className="font-semibold text-[#263B32]">
                  Terms &amp; Privacy Policy Consent Accepted
                </div>
                <div className="text-[#57534E]">
                  Agreed to Terms &amp; Conditions and Privacy Policy
                  {user.consentTimestamp
                    ? ` · ${new Date(user.consentTimestamp).toLocaleDateString('en-PK', {
                        dateStyle: 'medium',
                      })}`
                    : ''}
                </div>
              </div>
            )}
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
            >
              Save Profile
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
