import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, ChocolateType, DeliveryAddress, Product } from '../../shared/types.ts';
import { useStore } from './StoreContext.tsx';

export interface CustomerCheckoutDraft {
  customerName: string;
  email: string;
  mobile: string;
  address: DeliveryAddress;
}

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  totalItemCount: number;
  subtotalInr: number;
  deliveryChargeInr: number;
  grandTotalInr: number;
  enrichedItems: Array<{
    item: CartItem;
    product: Product;
    lineTotalInr: number;
  }>;
  addItem: (productId: string, chocolateType: ChocolateType, quantity?: number) => void;
  updateQuantity: (productId: string, chocolateType: ChocolateType, quantity: number) => void;
  updateChocolateType: (
    productId: string,
    oldType: ChocolateType,
    newType: ChocolateType
  ) => void;
  removeItem: (productId: string, chocolateType: ChocolateType) => void;
  clearCart: () => void;
  checkoutDraft: CustomerCheckoutDraft | null;
  setCheckoutDraft: (draft: CustomerCheckoutDraft | null) => void;
  toastMessage: string | null;
  dismissToast: () => void;
}

const CART_STORAGE_KEY = 'cacaobloom_cart_v1';
const CartContext = createContext<CartContextValue | undefined>(undefined);

function readPersistedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CartItem =>
          entry &&
          typeof entry.productId === 'string' &&
          (entry.chocolateType === 'Dark Chocolate' ||
            entry.chocolateType === 'White Chocolate') &&
          Number.isInteger(entry.quantity) &&
          entry.quantity >= 1 &&
          entry.quantity <= 50
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, settings } = useStore();
  const [items, setItems] = useState<CartItem[]>(() => readPersistedCart());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutDraft, setCheckoutDraft] = useState<CustomerCheckoutDraft | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues gracefully.
    }
  }, [items]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const addItem = (productId: string, chocolateType: ChocolateType, quantity = 1) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || !prod.available) return;
    const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === productId && i.chocolateType === chocolateType
      );
      if (idx === -1) {
        return [...prev, { productId, chocolateType, quantity: safeQty }];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        quantity: Math.min(50, next[idx].quantity + safeQty),
      };
      return next;
    });

    showToast(`Added ${prod.name} (${chocolateType}) to your bag`);
  };

  const updateQuantity = (
    productId: string,
    chocolateType: ChocolateType,
    quantity: number
  ) => {
    if (quantity <= 0) {
      removeItem(productId, chocolateType);
      return;
    }
    const safeQty = Math.min(50, Math.floor(quantity));
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.chocolateType === chocolateType
          ? { ...i, quantity: safeQty }
          : i
      )
    );
  };

  const updateChocolateType = (
    productId: string,
    oldType: ChocolateType,
    newType: ChocolateType
  ) => {
    if (oldType === newType) return;
    setItems((prev) => {
      const source = prev.find(
        (i) => i.productId === productId && i.chocolateType === oldType
      );
      if (!source) return prev;
      const target = prev.find(
        (i) => i.productId === productId && i.chocolateType === newType
      );
      if (target) {
        return prev
          .filter((i) => !(i.productId === productId && i.chocolateType === oldType))
          .map((i) =>
            i.productId === productId && i.chocolateType === newType
              ? { ...i, quantity: Math.min(50, i.quantity + source.quantity) }
              : i
          );
      }
      return prev.map((i) =>
        i.productId === productId && i.chocolateType === oldType
          ? { ...i, chocolateType: newType }
          : i
      );
    });
  };

  const removeItem = (productId: string, chocolateType: ChocolateType) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.chocolateType === chocolateType))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const enrichedItems = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    return items
      .map((item) => {
        const product = productMap.get(item.productId);
        if (!product) return null;
        return {
          item,
          product,
          lineTotalInr: product.priceInr * item.quantity,
        };
      })
      .filter((x): x is { item: CartItem; product: Product; lineTotalInr: number } => Boolean(x));
  }, [items, products]);

  const totalItemCount = useMemo(
    () => enrichedItems.reduce((sum, entry) => sum + entry.item.quantity, 0),
    [enrichedItems]
  );

  const subtotalInr = useMemo(
    () => enrichedItems.reduce((sum, entry) => sum + entry.lineTotalInr, 0),
    [enrichedItems]
  );

  const deliveryChargeInr = enrichedItems.length > 0 ? settings.deliveryChargeInr : 0;
  const grandTotalInr = subtotalInr + deliveryChargeInr;

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        totalItemCount,
        subtotalInr,
        deliveryChargeInr,
        grandTotalInr,
        enrichedItems,
        addItem,
        updateQuantity,
        updateChocolateType,
        removeItem,
        clearCart,
        checkoutDraft,
        setCheckoutDraft,
        toastMessage,
        dismissToast: () => setToastMessage(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
