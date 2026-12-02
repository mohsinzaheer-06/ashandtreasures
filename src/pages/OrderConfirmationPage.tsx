import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, MessageCircle, Printer, ShoppingBag } from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { findLocalOrderByNumber, safeFetchJson } from '../utils/api';
import type { Order } from '../types';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { settings } = useStore();
  const stateOrder = (location.state as { order?: Order } | null)?.order;

  const [order, setOrder] = useState<Order | null>(stateOrder || null);
  const [loading, setLoading] = useState(!stateOrder);

  useEffect(() => {
    if (stateOrder && stateOrder.orderNumber === orderNumber) return;
    let cancelled = false;
    setLoading(true);
    safeFetchJson<{ order?: Order }>(`/api/orders/${orderNumber}`)
      .then((res) => {
        if (cancelled) return;
        if (res.ok && res.data?.order) {
          setOrder(res.data.order);
        } else {
          const localMatch = findLocalOrderByNumber(orderNumber);
          if (localMatch) setOrder(localMatch);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderNumber, stateOrder]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#57534E]">
        Loading your order confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#263B32] mb-2">Order Not Found</h1>
        <p className="text-sm text-[#57534E] mb-6">
          We could not locate order #{orderNumber}. Please contact our WhatsApp concierge if you
          need assistance.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-lg bg-[#263B32] text-white text-sm font-semibold"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const manualPaymentCopy =
    order.paymentMethod === 'bank_transfer'
      ? settings.bankTransferInstructions
      : order.paymentMethod === 'jazzcash'
      ? settings.jazzCashInstructions
      : order.paymentMethod === 'easypaisa'
      ? settings.easypaisaInstructions
      : '';

  const waConciergeUrl = `https://wa.me/${settings.whatsappBusinessNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hello Ash & Treasures, I have just placed order #${order.orderNumber} (${formatPKR(order.total)}).`
  )}`;

  return (
    <div className="section-py-compact">
      <SeoHead
        title={`Order #${order.orderNumber} Confirmed — Ash & Treasures`}
        description="Thank you for shopping with Ash & Treasures. View your order receipt and delivery details."
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-[#E8DDCC] rounded-2xl p-4 sm:p-10 space-y-6 sm:space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DDCC] pb-6">
            <div className="flex items-start gap-3.5 min-w-0">
              <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 text-[#263B32] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#725B2C] uppercase tracking-wider">
                  Order Received
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32] break-words">
                  Thank You, {order.customer.fullName}
                </h1>
                <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                  Order <strong className="text-[#263B32]">#{order.orderNumber}</strong> · Placed on{' '}
                  {new Date(order.createdAt).toLocaleString('en-PK', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#263B32] hover:border-[#B69A65] self-start print:hidden"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
          </div>

          {/* Manual payment instructions if relevant */}
          {manualPaymentCopy && order.paymentStatus !== 'paid' && (
            <div className="p-4 rounded-xl bg-[#FCF9F3] border border-[#B69A65]/50 space-y-1.5">
              <p className="text-xs font-semibold text-[#263B32]">
                Complete Your Payment ({order.paymentMethod.replace('_', ' ').toUpperCase()})
              </p>
              <p className="text-xs text-[#57534E] leading-relaxed break-words">{manualPaymentCopy}</p>
            </div>
          )}

          {/* Customer & Shipping Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[#263B32] mb-2">
                Delivery Information
              </h2>
              <p className="text-[#252525] font-medium break-words">{order.customer.fullName}</p>
              <p className="text-[#57534E] break-words">{order.customer.address}</p>
              <p className="text-[#57534E]">
                {order.customer.city}, {order.customer.province}
                {order.customer.postalCode ? ` (${order.customer.postalCode})` : ''}
              </p>
              <p className="text-[#57534E] mt-1 break-words">
                Phone: {order.customer.phone} · WhatsApp: {order.customer.whatsapp}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-base font-medium text-[#263B32] mb-2">
                Order &amp; Payment Status
              </h2>
              <p className="text-[#57534E]">
                Order Status:{' '}
                <strong className="text-[#263B32] capitalize">{order.status}</strong>
              </p>
              <p className="text-[#57534E]">
                Payment Method:{' '}
                <strong className="text-[#263B32] uppercase">
                  {order.paymentMethod.replace('_', ' ')}
                </strong>
              </p>
              <p className="text-[#57534E]">
                Payment Status:{' '}
                <strong className="text-[#263B32] capitalize">
                  {order.paymentStatus.replace('_', ' ')}
                </strong>
              </p>
              <p className="text-xs text-[#57534E] mt-2">
                Estimated Delivery: {settings.estimatedDeliveryText}
              </p>
            </div>
          </div>

          {/* Items */}
          <div className="border-t border-[#E8DDCC] pt-5">
            <h2 className="font-serif text-lg font-medium text-[#263B32] mb-3">Ordered Pieces</h2>
            <div className="divide-y divide-[#E8DDCC]/60">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="py-3 flex items-center gap-3 sm:gap-4">
                  <div className="w-14 h-12 sm:w-16 sm:h-14 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                    <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-sm font-medium text-[#252525] line-clamp-2">{item.name}</p>
                    <p className="text-xs text-[#57534E] truncate">
                      Qty: {item.quantity} · {item.selectedSize} · {item.selectedColor}
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-[#263B32] tabular-nums shrink-0">
                    {formatPKR(item.lineTotal)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="border-t border-[#E8DDCC] pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#252525]">{formatPKR(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#263B32]">
                <span>Discount ({order.discountCode})</span>
                <span className="tabular-nums">-{formatPKR(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#57534E]">
              <span>Shipping</span>
              <span className="tabular-nums text-[#252525]">
                {order.shippingFee === 0 ? 'Free' : formatPKR(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E8DDCC] text-base font-semibold text-[#263B32]">
              <span>Total</span>
              <span className="tabular-nums">{formatPKR(order.total)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#E8DDCC] flex flex-col min-[360px]:flex-row flex-wrap gap-3 print:hidden">
            <a
              href={waConciergeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
            >
              <MessageCircle className="w-4 h-4 text-[#B69A65]" />
              Message Us on WhatsApp
            </a>
            <Link
              to="/shop"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-lg border border-[#B69A65] text-[#263B32] text-xs font-semibold hover:bg-[#E8DDCC]/40"
            >
              <ShoppingBag className="w-4 h-4" />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
