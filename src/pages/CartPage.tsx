import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export function CartPage() {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    subtotal,
    discountAmount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    shippingFee,
    total,
    remainingForFreeShipping,
    freeShippingProgress,
    settings,
  } = useStore();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const res = await applyCoupon(couponInput);
    if (!res.ok) setCouponError(res.error || 'Invalid discount code');
    else setCouponInput('');
  };

  return (
    <div className="section-py-compact min-h-[70vh]">
      <SeoHead
        title="Shopping Bag — Ash & Treasures"
        description="Review your selected gemstone jewellery and stone art pieces before checkout."
      />

      <div className="container-atelier">
        <div className="mb-6 sm:mb-8">
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1.5">
            Your Selection
          </p>
          <h1 className="fluid-page-title font-medium text-[#263B32]">
            Shopping Bag
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white border border-[#E8DDCC] rounded-2xl p-8 sm:p-12 text-center max-w-lg mx-auto">
            <ShoppingBag className="w-10 h-10 text-[#B69A65] mx-auto mb-3 stroke-[1.5]" />
            <h2 className="font-serif text-2xl text-[#263B32] mb-2">Your shopping bag is empty</h2>
            <p className="text-sm text-[#57534E] mb-6">
              Discover handcrafted bracelets, pendants, rings, and natural stone art.
            </p>
            <Link
              to="/shop"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
            >
              Continue Shopping
              <ArrowRight className="w-4 h-4 text-[#B69A65]" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Items Column */}
            <div className="lg:col-span-8 space-y-4">
              {/* Free shipping bar */}
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5">
                <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm font-medium text-[#263B32] mb-2.5">
                  <Truck className="w-4 h-4 text-[#B69A65] shrink-0 mt-0.5 sm:mt-0" />
                  {remainingForFreeShipping > 0 ? (
                    <span>
                      Add <strong className="tabular-nums">{formatPKR(remainingForFreeShipping)}</strong>{' '}
                      more to unlock FREE shipping!
                    </span>
                  ) : (
                    <span className="font-semibold">
                      Congratulations — your order qualifies for FREE nationwide shipping!
                    </span>
                  )}
                </div>
                <div className="h-2 w-full bg-[#E8DDCC] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#263B32] transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>

              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-3.5 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-full sm:w-28 aspect-[4/3] sm:aspect-auto sm:h-28 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0"
                  >
                    <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-[#57534E] mb-1">{item.gemstone}</div>
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-serif text-base sm:text-lg font-medium text-[#263B32] hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#57534E] mt-1">
                      Size: {item.selectedSize} · Finish: {item.selectedColor}
                    </p>
                    <p className="text-sm font-semibold text-[#263B32] mt-2 tabular-nums">
                      {formatPKR(item.price)} each
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E8DDCC]/60">
                    <div className="inline-flex items-center border border-[#E8DDCC] rounded-lg bg-[#FCF9F3] shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(
                            item.productId,
                            item.selectedSize,
                            item.selectedColor,
                            item.quantity - 1
                          )
                        }
                        className="w-10 h-11 flex items-center justify-center text-[#263B32]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-2.5 sm:px-3 text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(
                            item.productId,
                            item.selectedSize,
                            item.selectedColor,
                            item.quantity + 1
                          )
                        }
                        className="w-10 h-11 flex items-center justify-center text-[#263B32]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="text-right">
                        <div className="text-sm sm:text-base font-semibold text-[#263B32] tabular-nums whitespace-nowrap">
                          {formatPKR(item.price * item.quantity)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(item.productId, item.selectedSize, item.selectedColor)
                        }
                        aria-label={`Remove ${item.name}`}
                        className="w-11 h-11 flex items-center justify-center text-[#57534E] hover:text-[#ba1a1a] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <Link
                  to="/shop"
                  className="inline-block py-1 text-sm font-semibold text-[#263B32] hover:text-[#725B2C] underline underline-offset-4"
                >
                  &larr; Continue Shopping
                </Link>
              </div>
            </div>

            {/* Summary Column */}
            <aside className="lg:col-span-4 bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-serif text-2xl font-medium text-[#263B32]">Order Summary</h2>

              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 bg-[#FCF9F3] border border-[#E8DDCC] rounded-lg px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#263B32] font-medium min-w-0">
                    <Tag className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                    <span className="truncate">
                      <strong>{appliedCoupon.code}</strong> (-{formatPKR(discountAmount)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-[#57534E] hover:text-[#252525] underline shrink-0 py-1"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCoupon} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#263B32]">
                    Discount Code
                  </label>
                  <div className="flex flex-col min-[360px]:flex-row gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try PAYPAK50 or WELCOME10"
                      className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                    <button
                      type="submit"
                      className="px-4 h-11 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40 shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-[#ba1a1a]">{couponError}</p>}
                </form>
              )}

              <div className="space-y-2.5 text-sm border-t border-[#E8DDCC] pt-4">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#252525]">{formatPKR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#263B32]">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatPKR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>Nationwide Shipping</span>
                  <span className="tabular-nums text-[#252525]">
                    {shippingFee === 0 ? 'Free' : formatPKR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E8DDCC] text-base font-semibold text-[#263B32]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatPKR(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full h-12 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4 text-[#B69A65]" />
              </button>

              <p className="text-xs text-[#57534E] leading-relaxed">
                Estimated delivery: {settings.estimatedDeliveryText}. Backed by our 14-day return
                and exchange guarantee.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
