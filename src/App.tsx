import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { SearchModal } from './components/SearchModal';
import { WishlistAuthModal } from './components/WishlistAuthModal';
import { AiAssistantLauncher } from './components/AiAssistantLauncher';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';

const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const ReturnPolicyPage = lazy(() =>
  import('./pages/ReturnPolicyPage').then((m) => ({ default: m.ReturnPolicyPage }))
);
const ShippingPolicyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.ShippingPolicyPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.TermsPage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center space-y-2">
        <div className="w-8 h-8 rounded-full border-2 border-[#E8DDCC] border-t-[#263B32] animate-spin mx-auto" />
        <p className="text-xs font-medium text-[#57534E]">Loading Ash &amp; Treasures...</p>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ToastBanner() {
  const { toast } = useStore();
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-1.5rem)] px-4 py-2.5 rounded-xl bg-[#263B32] text-white text-xs font-semibold border border-[#B69A65]/50 shadow-lg flex items-center gap-2 text-left leading-snug"
        >
          <CheckCircle2 className="w-4 h-4 text-[#B69A65] shrink-0" />
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#252525]">
      <ScrollToTop />
      <Header />

      <main className="flex-1 min-w-0">
        <ErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/shop"
                element={
                  <CatalogPage
                    title="Shop All Treasures"
                    subtitle="Explore our complete collection of natural gemstone jewellery, bracelets, pendants, rings, and carved stone art."
                  />
                }
              />
              <Route
                path="/jewellery"
                element={
                  <CatalogPage
                    title="Natural Gemstone Jewellery"
                    subtitle="Handcrafted bracelets, pendants, necklaces, earrings, and signet rings set with authentic natural minerals."
                    jewelleryOnly
                  />
                }
              />
              <Route
                path="/mens-collection"
                element={
                  <CatalogPage
                    title="Men's Collection"
                    subtitle="Grounded Red Jasper bracelets, Nephrite Jade strands, and solid 925 sterling silver Lapis Lazuli signet rings."
                    presetCollection="men"
                  />
                }
              />
              <Route
                path="/womens-collection"
                element={
                  <CatalogPage
                    title="Women's Collection"
                    subtitle="Luminous Nephrite Jade necklaces, Turkish Blue Chalcedony drops, Kunzite beads, and K2 Jasper pendants."
                    presetCollection="women"
                  />
                }
              />
              <Route
                path="/stone-art"
                element={
                  <CatalogPage
                    title="Stone Art & Wellness"
                    subtitle="Sculpted Green Jasper & Nephrite Jade Gua Sha stones alongside polished natural mineral obelisks and desk sculptures."
                    presetCollection="stone-art"
                  />
                }
              />
              <Route
                path="/wishlist"
                element={
                  <CatalogPage
                    title="Saved Wishlist"
                    subtitle="Your curated shortlist of natural gemstone jewellery and carved stone art."
                    wishlistOnly
                  />
                }
              />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
              <Route path="/return-policy" element={<ReturnPolicyPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route
                path="*"
                element={
                  <CatalogPage
                    title="Explore Ash & Treasures"
                    subtitle="Browse our complete collection of authentic gemstone jewellery and stone art."
                  />
                }
              />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <SearchModal />
      <WishlistAuthModal />
      <AiAssistantLauncher />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}
