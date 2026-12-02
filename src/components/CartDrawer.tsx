import { useCallback, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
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
  const [applying, setApplying] = useState(false);

  const closeDrawer = useCallback(() => setCartOpen(false), [setCartOpen]);
  useDialogBehavior(cartOpen, closeDrawer);

  const handleCouponSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponError('');
    const result = await applyCoupon(couponInput.trim());
    setApplying(false);
    if (!result.ok) {
      setCouponError(result.error || 'Invalid code');
    } else {
      setCouponInput('');
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-[#10251D]/45 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#F8F5EF] h-[100dvh] flex flex-col border-l border-[#E8DDCC]"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-white border-b border-[#E8DDCC] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#263B32]" />
                <h2 className="font-serif text-xl font-medium text-[#263B32]">
                  Shopping Bag
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="w-11 h-11 -mr-2 flex items-center justify-center text-[#263B32] hover:bg-[#E8DDCC]/40 rounded-lg transition-colors"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress Indicator */}
            <div className="px-4 sm:px-6 py-3 bg-[#FCF9F3] border-b border-[#E8DDCC]">
              <div className="flex items-center gap-2 text-xs font-medium text-[#263B32] mb-2">
                <Truck className="w-4 h-4 text-[#B69A65] shrink-0" />
                {cart.length === 0 ? (
                  <span>
                    Free nationwide shipping on orders above {formatPKR(settings.freeShippingThreshold)}
                  </span>
                ) : remainingForFreeShipping > 0 ? (
                  <span>
                    Add <strong className="tabular-nums">{formatPKR(remainingForFreeShipping)}</strong>{' '}
                    more to unlock FREE shipping!
                  </span>
                ) : (
                  <span className="font-semibold">
                    You have unlocked FREE nationwide shipping.
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full bg-[#E8DDCC] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#263B32] transition-all duration-300"
                  style={{ width: `${cart.length === 0 ? 0 : freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-3.5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="w-10 h-10 text-[#B69A65] mb-3 stroke-[1.4]" />
                  <h3 className="font-serif text-xl text-[#263B32] mb-1">
                    Your bag is currently empty
                  </h3>
                  <p className="text-sm text-[#57534E] max-w-xs mb-6">
                    Explore handcrafted Lapis Lazuli, Nephrite Jade, K2 Jasper, and natural stone art.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                    className="min-h-[44px] px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                    className="flex gap-3 sm:gap-4 bg-white p-3 sm:p-3.5 rounded-xl border border-[#E8DDCC]"
                  >
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeDrawer}
                      className="w-20 h-20 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0"
                    >
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={closeDrawer}
                          className="font-serif text-sm font-medium text-[#252525] hover:text-[#263B32] line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.productId, item.selectedSize, item.selectedColor)
                          }
                          aria-label={`Remove ${item.name}`}
                          className="w-9 h-9 -mt-1 -mr-1 flex items-center justify-center text-[#57534E] hover:text-[#ba1a1a] rounded-lg shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-[#57534E] mt-0.5 truncate">
                        {item.selectedSize} · {item.selectedColor}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#E8DDCC] rounded-lg bg-[#FCF9F3]">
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
                            aria-label="Decrease quantity"
                            className="w-9 h-9 flex items-center justify-center text-[#263B32] hover:bg-[#E8DDCC]/40 rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">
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
                            aria-label="Increase quantity"
                            className="w-9 h-9 flex items-center justify-center text-[#263B32] hover:bg-[#E8DDCC]/40 rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#263B32] tabular-nums">
                          {formatPKR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.length > 0 && (
              <div className="p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6 bg-white border-t border-[#E8DDCC] space-y-3.5 shrink-0">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 bg-[#F8F5EF] px-3.5 py-2.5 rounded-lg border border-[#E8DDCC] text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-[#263B32] min-w-0">
                      <Tag className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                      <span className="truncate">
                        Code <strong>{appliedCoupon.code}</strong> (-{formatPKR(discountAmount)})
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
                  <form onSubmit={handleCouponSubmit} className="flex flex-col min-[340px]:flex-row gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Code (e.g. PAYPAK50, WELCOME10)"
                      className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs focus:outline-none focus:border-[#B69A65]"
                    />
                    <button
                      type="submit"
                      disabled={applying}
                      className="px-4 h-11 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40 transition-colors shrink-0"
                    >
                      {applying ? 'Applying' : 'Apply'}
                    </button>
                  </form>
                )}
                {couponError && <p className="text-xs text-[#ba1a1a]">{couponError}</p>}

                <div className="space-y-1.5 text-sm">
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
                    <span>Shipping</span>
                    <span className="tabular-nums text-[#252525]">
                      {shippingFee === 0 ? 'Free' : formatPKR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E8DDCC] font-semibold text-base text-[#263B32]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatPKR(total)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="h-11 rounded-lg border border-[#B69A65] text-[#263B32] text-xs font-semibold flex items-center justify-center hover:bg-[#E8DDCC]/35 transition-colors"
                  >
                    View Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/checkout');
                    }}
                    className="h-11 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D] transition-colors"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
