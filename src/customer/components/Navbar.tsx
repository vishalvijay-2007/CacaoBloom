import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { BrandMark } from './BrandMark.tsx';

export type CustomerRoute =
  | { page: 'home' }
  | { page: 'shop' }
  | { page: 'product'; slug: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'payment' }
  | { page: 'confirmation'; orderId: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' };

interface NavbarProps {
  route: CustomerRoute;
  navigate: (next: CustomerRoute) => void;
}

const NAV_LINKS: Array<{ label: string; route: CustomerRoute; key: string }> = [
  { label: 'Home', route: { page: 'home' }, key: 'home' },
  { label: 'Shop', route: { page: 'shop' }, key: 'shop' },
  { label: 'About', route: { page: 'about' }, key: 'about' },
  { label: 'Contact', route: { page: 'contact' }, key: 'contact' },
];

export function Navbar({ route, navigate }: NavbarProps) {
  const { totalItemCount, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bagBounceKey, setBagBounceKey] = useState(0);

  const isHeroOverlay = route.page === 'home' && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (totalItemCount > 0) {
      setBagBounceKey((k) => k + 1);
    }
  }, [totalItemCount]);

  const handleNav = (next: CustomerRoute) => {
    setMobileOpen(false);
    navigate(next);
  };

  return (
    <header
      className={`${
        route.page === 'home' ? 'fixed top-0 right-0 left-0' : 'sticky top-0'
      } z-40 transition-colors duration-300 ${
        isHeroOverlay
          ? 'border-b border-[#C8A56B]/15 bg-[#120906]/82'
          : 'border-b border-[#E4D7C3] bg-[#FAF6EE]/96 shadow-[0_1px_16px_rgba(27,16,11,0.06)]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand mark */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'home' })}
          className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A56B] focus-visible:ring-offset-2"
          aria-label="CacaoBloom Home"
        >
          <BrandMark tone={isHeroOverlay ? 'light' : 'dark'} size="md" />
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active =
              route.page === item.key ||
              (item.key === 'shop' && route.page === 'product');
            return (
              <button
                key={item.key}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => handleNav(item.route)}
                className={`gold-underline py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isHeroOverlay
                    ? active
                      ? 'text-[#FAF6EE]'
                      : 'text-[#E4D7C3]/85 hover:text-[#FAF6EE]'
                    : active
                    ? 'text-[#1B100B]'
                    : 'text-[#6D4735] hover:text-[#1B100B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (Animated Shopping Bag) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <motion.button
            key={bagBounceKey}
            initial={bagBounceKey > 0 ? { scale: 0.94 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 460, damping: 18 }}
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`btn-gold-sheen inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A56B] ${
              isHeroOverlay
                ? 'bg-[#C8A56B] text-[#120906] hover:bg-[#DEC087]'
                : 'bg-[#1B100B] text-[#FAF6EE] hover:bg-[#3A241A]'
            }`}
            aria-label={`Open shopping bag (${totalItemCount} items)`}
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.85} />
            <span>Bag</span>
            <span
              className={`tabular-nums ${
                isHeroOverlay ? 'text-[#120906]' : 'text-[#DEC087]'
              }`}
            >
              {totalItemCount}
            </span>
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-md border md:hidden cursor-pointer ${
              isHeroOverlay
                ? 'border-[#C8A56B]/40 text-[#FAF6EE]'
                : 'border-[#E4D7C3] text-[#1B100B]'
            }`}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[#E4D7C3] bg-[#FAF6EE] px-4 py-4 shadow-lg md:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((item) => {
                const active = route.page === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`flex min-h-[46px] items-center justify-between rounded-md px-3.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B100B] text-[#FAF6EE]'
                        : 'text-[#513426] hover:bg-[#F3ECE0] hover:text-[#1B100B]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
