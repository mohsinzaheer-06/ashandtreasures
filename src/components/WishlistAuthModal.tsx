import { useCallback } from 'react';
import { Heart, Lock, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

export function WishlistAuthModal() {
  const {
    wishlistAuthPromptOpen,
    setWishlistAuthPromptOpen,
    pendingWishlistProductId,
    products,
  } = useStore();
  const location = useLocation();
  const closeModal = useCallback(
    () => setWishlistAuthPromptOpen(false),
    [setWishlistAuthPromptOpen]
  );
  useDialogBehavior(wishlistAuthPromptOpen, closeModal);

  const pendingProduct = pendingWishlistProductId
    ? products.find((p) => p.id === pendingWishlistProductId)
    : undefined;

  const redirectTarget = encodeURIComponent(location.pathname + location.search);

  return (
    <AnimatePresence>
      {wishlistAuthPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 bg-[#10251D]/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wishlist-auth-heading"
            className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-[#E8DDCC] p-5 sm:p-7 boutique-shadow space-y-5 max-h-[90dvh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close wishlist login prompt"
              className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center rounded-lg text-[#57534E] hover:bg-[#FCF9F3] hover:text-[#263B32]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5 pr-8">
              <div className="w-11 h-11 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC] flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 text-[#B69A65]" />
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.1em] uppercase text-[#725B2C]">
                  Save Your Shortlist
                </p>
                <h3
                  id="wishlist-auth-heading"
                  className="font-serif text-xl sm:text-2xl font-medium text-[#263B32] mt-0.5"
                >
                  Login to Save Your Wishlist
                </h3>
              </div>
            </div>

            <p className="text-sm text-[#57534E] leading-relaxed">
              Login to save your wishlist so that we can remind you what you want whenever you
              return across any device.
            </p>

            {pendingProduct && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC]">
                <div className="w-14 h-12 rounded-lg overflow-hidden bg-white shrink-0">
                  <SafeImage
                    src={pendingProduct.images[0]}
                    alt={pendingProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-serif text-sm font-medium text-[#263B32] truncate">
                    {pendingProduct.name}
                  </div>
                  <div className="text-xs text-[#57534E]">
                    Will be added automatically once you sign in
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <Link
                to={`/login?redirect=${redirectTarget}`}
                onClick={closeModal}
                className="w-full h-11 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] transition-colors flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#B69A65]" />
                Sign In to Save Wishlist
              </Link>
              <Link
                to={`/login?mode=register&redirect=${redirectTarget}`}
                onClick={closeModal}
                className="w-full h-11 rounded-lg border-[1.5px] border-[#B69A65] text-[#263B32] text-sm font-semibold hover:bg-[#E8DDCC]/40 transition-colors flex items-center justify-center"
              >
                Create an Account
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
