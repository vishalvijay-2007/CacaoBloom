import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { convertInrToWords, formatInr } from '../../shared/currency.ts';
import { useCart } from '../context/CartContext.tsx';
import type { CustomerRoute } from './Navbar.tsx';
import { ProductVisual } from './ProductVisual.tsx';

interface CartDrawerProps {
  navigate: (next: CustomerRoute) => void;
}

export function CartDrawer({ navigate }: CartDrawerProps) {
  const {
    drawerOpen,
    setDrawerOpen,
    enrichedItems,
    subtotalInr,
    deliveryChargeInr,
    grandTotalInr,
    updateQuantity,
    removeItem,
  } = useCart();

  const goTo = (next: CustomerRoute) => {
    setDrawerOpen(false);
    navigate(next);
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-[#1B100B]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-50 flex w-full max-w-md flex-col bg-[#FAF7F2] shadow-2xl"
            aria-label="Shopping Bag"
          >
            <div className="flex items-center justify-between border-b border-[#E6DCCB] px-6 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#241610]">
                  Your Chocolate Bag
                </h2>
                <p className="text-xs text-[#6D4735]">
                  Flat ₹50 delivery per order · 5 pieces per pack
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-md text-[#513426] hover:bg-[#F3EDE3] hover:text-[#241610] cursor-pointer"
                aria-label="Close shopping bag"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {enrichedItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <p className="font-display text-2xl font-medium text-[#241610]">
                  Your bag is empty
                </p>
                <p className="mt-2 max-w-xs text-sm text-[#6D4735]">
                  Explore our seven handcrafted chocolate-dipped fruit and roasted nut selections.
                </p>
                <button
                  type="button"
                  onClick={() => goTo({ page: 'shop' })}
                  className="mt-6 min-h-[44px] rounded-md bg-[#241610] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#3A241A] cursor-pointer"
                >
                  Browse Chocolates
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 divide-y divide-[#E6DCCB] overflow-y-auto px-6">
                  {enrichedItems.map(({ item, product, lineTotalInr }) => (
                    <div
                      key={`${item.productId}-${item.chocolateType}`}
                      className="flex gap-4 py-5"
                    >
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded bg-[#F3EDE3]">
                        <ProductVisual product={product} />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-display text-base font-semibold text-[#241610]">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.chocolateType)}
                            className="p-1 text-[#6D4735] hover:text-[#241610] cursor-pointer"
                            aria-label={`Remove ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#6D4735]">
                          {item.chocolateType} · {product.piecesPerPack} pcs
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded border border-[#E6DCCB] bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.chocolateType,
                                  item.quantity - 1
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center text-[#241610] hover:bg-[#F3EDE3] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.chocolateType,
                                  item.quantity + 1
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center text-[#241610] hover:bg-[#F3EDE3] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold tabular-nums text-[#241610]">
                            {formatInr(lineTotalInr)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E6DCCB] bg-white px-6 py-5">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-[#513426]">
                      <span>Product Subtotal</span>
                      <span className="tabular-nums">{formatInr(subtotalInr)}</span>
                    </div>
                    <div className="flex justify-between text-[#513426]">
                      <span>Delivery Charge</span>
                      <span className="tabular-nums">{formatInr(deliveryChargeInr)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#E6DCCB] pt-2 text-base font-semibold text-[#241610]">
                      <span>Final Total</span>
                      <span className="tabular-nums">{formatInr(grandTotalInr)}</span>
                    </div>
                    <p className="text-xs text-[#6D4735]">
                      {convertInrToWords(grandTotalInr)}
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => goTo({ page: 'cart' })}
                      className="min-h-[44px] rounded-md border border-[#241610] px-4 py-2.5 text-sm font-medium text-[#241610] transition-colors hover:bg-[#F3EDE3] cursor-pointer"
                    >
                      View Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo({ page: 'checkout' })}
                      className="min-h-[44px] rounded-md bg-[#241610] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#3A241A] cursor-pointer"
                    >
                      Checkout
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
