import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Product, SiteSettings } from '../../shared/types.ts';

interface StoreContextValue {
  products: Product[];
  settings: SiteSettings;
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;
}

const DEFAULT_PUBLIC_SETTINGS: SiteSettings = {
  brandName: 'CacaoBloom',
  tagline: 'Bites. Big Happiness!',
  supportEmail: 'cacaobloom2026@gmail.com',
  deliveryChargeInr: 50,
  logoUrl: '/assets/aistudio/logo_fbf7b000.jpeg',
  upiQrUrl: '/assets/aistudio/qr_code_7ffb4b5b.jpeg',
  upiIdDisplay: 'e.vibitha@ptyes',
  merchantNameDisplay: 'Vibitha Sri Yazhine E',
  announcementText: 'Handcrafted fresh daily · 5 pieces per pack · Flat ₹50 delivery',
  customerNotificationChannel: 'all_configured',
  estimatedDeliveryText: 'Freshly prepared within 24 hours · Delivered in 1–3 business days',
  updatedAt: '',
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStore = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const [prodRes, setRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
      ]);
      if (!prodRes.ok) throw new Error('Unable to load the chocolate catalog.');
      const prodJson = (await prodRes.json()) as { products: Product[] };
      setProducts(prodJson.products || []);
      if (setRes.ok) {
        const setJson = (await setRes.json()) as SiteSettings;
        setSettings(setJson);
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Unable to load store data.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    refreshStore(false);
    const onFocus = () => {
      void refreshStore(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshStore(true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <StoreContext.Provider value={{ products, settings, loading, error, refreshStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
