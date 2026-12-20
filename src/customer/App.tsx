import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { PublicOrderSummary } from '../shared/types.ts';
import { BoutiqueCursor } from './components/BoutiqueCursor.tsx';
import { BrandIntroLoader } from './components/BrandIntroLoader.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar, type CustomerRoute } from './components/Navbar.tsx';
import { CartProvider, useCart } from './context/CartContext.tsx';
import { StoreProvider } from './context/StoreContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { PaymentPage } from './pages/PaymentPage.tsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { TermsPage } from './pages/TermsPage.tsx';

function routeFromLocation(): CustomerRoute {
  const path = window.location.pathname;
  if (path === '/shop') return { page: 'shop' };
  if (path.startsWith('/product/')) {
    return { page: 'product', slug: decodeURIComponent(path.replace('/product/', '')) };
  }
  if (path === '/cart') return { page: 'cart' };
  if (path === '/checkout') return { page: 'checkout' };
  if (path === '/payment') return { page: 'payment' };
  if (path.startsWith('/order-confirmation/')) {
    return {
      page: 'confirmation',
      orderId: decodeURIComponent(path.replace('/order-confirmation/', '')),
    };
  }
  if (path === '/about') return { page: 'about' };
  if (path === '/contact') return { page: 'contact' };
  if (path === '/privacy') return { page: 'privacy' };
  if (path === '/terms') return { page: 'terms' };
  return { page: 'home' };
}

function pathFromRoute(route: CustomerRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shop':
      return '/shop';
    case 'product':
      return `/product/${encodeURIComponent(route.slug)}`;
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'payment':
      return '/payment';
    case 'confirmation':
      return `/order-confirmation/${encodeURIComponent(route.orderId)}`;
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'privacy':
      return '/privacy';
    case 'terms':
      return '/terms';
  }
}

const ORDER_RECEIPTS_KEY = 'cacaobloom_order_receipts_v1';

function readSavedReceipts(): PublicOrderSummary[] {
  try {
    const raw = window.localStorage.getItem(ORDER_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as PublicOrderSummary[]) : [];
  } catch {
    return [];
  }
}

function saveReceipt(receipt: PublicOrderSummary): PublicOrderSummary[] {
  const existing = readSavedReceipts().filter((r) => r.orderId !== receipt.orderId);
  const next = [receipt, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(ORDER_RECEIPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function CustomerShell() {
  const [route, setRoute] = useState<CustomerRoute>(() => routeFromLocation());
  const [savedReceipts, setSavedReceipts] = useState<PublicOrderSummary[]>(() =>
    readSavedReceipts()
  );
  const { toastMessage, dismissToast, setDrawerOpen } = useCart();

  useEffect(() => {
    const onPop = () => setRoute(routeFromLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: CustomerRoute) => {
    const nextPath = pathFromRoute(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage navigate={navigate} />;
      case 'shop':
        return <ShopPage navigate={navigate} />;
      case 'product':
        return <ProductDetailPage slug={route.slug} navigate={navigate} />;
      case 'cart':
        return <CartPage navigate={navigate} />;
      case 'checkout':
        return <CheckoutPage navigate={navigate} />;
      case 'payment':
        return (
          <PaymentPage
            navigate={navigate}
            onOrderCreated={(created) => setSavedReceipts(saveReceipt(created))}
          />
        );
      case 'confirmation':
        return (
          <OrderConfirmationPage
            order={savedReceipts.find((r) => r.orderId === route.orderId) || null}
            orderId={route.orderId}
            navigate={navigate}
          />
        );
      case 'about':
        return <AboutPage navigate={navigate} />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF6EE] text-[#1B100B]">
      <BrandIntroLoader />
      <BoutiqueCursor />
      <Navbar route={route} navigate={navigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={route.page + (route.page === 'product' ? route.slug : '')}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer navigate={navigate} />
      <CartDrawer navigate={navigate} />

      {/* Add-to-cart feedback toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed right-4 bottom-5 z-50 flex max-w-sm items-center gap-3 rounded-md border border-[#C8A56B]/30 bg-[#1B100B] px-4 py-3 text-xs text-[#FAF6EE] shadow-xl"
          >
            <Check className="h-4 w-4 shrink-0 text-[#DEC087]" />
            <span className="flex-1">{toastMessage}</span>
            <button
              type="button"
              onClick={() => {
                dismissToast();
                setDrawerOpen(true);
              }}
              className="font-semibold text-[#DEC087] underline cursor-pointer whitespace-nowrap"
            >
              View Bag
            </button>
            <button
              type="button"
              onClick={dismissToast}
              className="text-[#E4D7C3]/70 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CustomerApp() {
  return (
    <StoreProvider>
      <CartProvider>
        <CustomerShell />
      </CartProvider>
    </StoreProvider>
  );
}
