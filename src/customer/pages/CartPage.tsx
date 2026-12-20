import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { convertInrToWords, formatInr } from '../../shared/currency.ts';
import type { ChocolateType } from '../../shared/types.ts';
import { useCart } from '../context/CartContext.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';

interface CartPageProps {
  navigate: (next: CustomerRoute) => void;
}

export function CartPage({ navigate }: CartPageProps) {
  const {
    enrichedItems,
    subtotalInr,
    deliveryChargeInr,
    grandTotalInr,
    updateQuantity,
    updateChocolateType,
    removeItem,
  } = useCart();

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="border-b border-[#E6DCCB] pb-6">
        <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">
          Order Review
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
          Shopping Cart
        </h1>
      </div>

      {enrichedItems.length === 0 ? (
        <div className="mt-14 rounded-md border border-[#E6DCCB] bg-white px-6 py-20 text-center">
          <h2 className="font-display text-2xl font-medium text-[#241610]">
            Your shopping cart is empty
          </h2>
          <p className="mt-2 text-sm text-[#6D4735]">
            Add your favorite chocolate-dipped fruit and nut packs to begin checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="mt-6 min-h-[44px] rounded-md bg-[#241610] px-7 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
          >
            Explore Chocolates
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="divide-y divide-[#E6DCCB] border-y border-[#E6DCCB] lg:col-span-8">
            {enrichedItems.map(({ item, product, lineTotalInr }) => (
              <div
                key={`${item.productId}-${item.chocolateType}`}
                className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => navigate({ page: 'product', slug: product.slug })}
                  className="h-24 w-32 shrink-0 overflow-hidden rounded border border-[#E6DCCB] bg-[#F3EDE3] cursor-pointer"
                >
                  <ProductVisual product={product} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#241610]">
                        {product.name}
                      </h2>
                      <p className="text-xs text-[#6D4735]">
                        {product.piecesPerPack} pcs/pack · {formatInr(product.priceInr)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId, item.chocolateType)}
                      className="flex h-9 w-9 items-center justify-center rounded text-[#6D4735] hover:bg-[#F3EDE3] hover:text-[#241610] cursor-pointer"
                      aria-label={`Remove ${product.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                    <select
                      aria-label={`Chocolate type for ${product.name}`}
                      value={item.chocolateType}
                      onChange={(e) =>
                        updateChocolateType(
                          item.productId,
                          item.chocolateType,
                          e.target.value as ChocolateType
                        )
                      }
                      className="min-h-[38px] rounded-md border border-[#E6DCCB] bg-white px-3 text-xs font-medium text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                    >
                      {product.chocolateOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-5">
                      <div className="inline-flex items-center rounded-md border border-[#E6DCCB] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.chocolateType,
                              item.quantity - 1
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center hover:bg-[#F3EDE3] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-medium tabular-nums">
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
                          className="flex h-9 w-9 items-center justify-center hover:bg-[#F3EDE3] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="w-20 text-right text-base font-semibold tabular-nums text-[#241610]">
                        {formatInr(lineTotalInr)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4">
            <div className="rounded-md border border-[#E6DCCB] bg-white p-6">
              <h2 className="font-display text-2xl font-semibold text-[#241610]">
                Order Summary
              </h2>

              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between text-[#513426]">
                  <dt>Product Subtotal</dt>
                  <dd className="font-medium tabular-nums text-[#241610]">
                    {formatInr(subtotalInr)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#513426]">
                  <dt>Delivery Charge (flat per order)</dt>
                  <dd className="font-medium tabular-nums text-[#241610]">
                    {formatInr(deliveryChargeInr)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E6DCCB] pt-3 text-base font-semibold text-[#241610]">
                  <dt>Final Amount</dt>
                  <dd className="tabular-nums">{formatInr(grandTotalInr)}</dd>
                </div>
              </dl>

              <p className="mt-4 rounded bg-[#F3EDE3] px-3 py-2.5 text-xs leading-relaxed text-[#3A241A]">
                <span className="font-semibold">Amount in Words:</span>{' '}
                {convertInrToWords(grandTotalInr)}
              </p>

              <button
                type="button"
                onClick={() => navigate({ page: 'checkout' })}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#241610] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#3A241A] cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-3 text-center text-xs text-[#6D4735]">
                Final totals are recalculated and verified on our server before order placement.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
