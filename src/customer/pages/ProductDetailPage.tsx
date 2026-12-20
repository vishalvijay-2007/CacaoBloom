import { Suspense, lazy, useRef, useState, type MouseEvent } from 'react';
import { ArrowLeft, Box, Camera, Minus, Plus } from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { ChocolateType } from '../../shared/types.ts';
import type { CustomerRoute } from '../components/Navbar.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useStore } from '../context/StoreContext.tsx';

const ProductShowcase3D = lazy(() => import('../three/ProductShowcase3D.tsx'));

interface ProductDetailPageProps {
  slug: string;
  navigate: (next: CustomerRoute) => void;
}

export function ProductDetailPage({ slug, navigate }: ProductDetailPageProps) {
  const { products, settings, loading } = useStore();
  const { addItem, setDrawerOpen } = useCart();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const [chocolateType, setChocolateType] = useState<ChocolateType>('Dark Chocolate');
  const [quantity, setQuantity] = useState(1);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const stageRef = useRef<HTMLDivElement | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="h-[460px] animate-pulse rounded-lg bg-[#F3ECE0]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#1B100B]">
          Product Not Found
        </h1>
        <p className="mt-3 text-sm text-[#6D4735]">
          This chocolate selection could not be found or is no longer available.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-6 min-h-[44px] rounded-md bg-[#1B100B] px-6 py-2.5 text-sm font-medium text-[#FAF6EE] cursor-pointer"
        >
          Back to Our Chocolates
        </button>
      </div>
    );
  }

  const effectiveType = product.chocolateOptions.includes(chocolateType)
    ? chocolateType
    : product.chocolateOptions[0];

  const handlePhotoTilt = (e: MouseEvent<HTMLDivElement>) => {
    if (viewMode !== 'photo' || !stageRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotX = (0.5 - py) * 5.5;
    const rotY = (px - 0.5) * 6.5;
    stageRef.current.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  };

  const resetPhotoTilt = () => {
    if (stageRef.current) {
      stageRef.current.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
    }
  };

  const handleAdd = () => {
    addItem(product.id, effectiveType, quantity);
    setDrawerOpen(true);
  };

  const related = products.filter((p) => p.id !== product.id).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate({ page: 'shop' })}
        className="gold-underline inline-flex items-center gap-2 text-sm font-medium text-[#6D4735] transition-colors hover:text-[#1B100B] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Our Chocolates</span>
      </button>

      <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
        {/* Interactive Gallery: Original Studio Photo + Real 360° 3D Bite Preview */}
        <div className="lg:sticky lg:top-24 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-md border border-[#E4D7C3] bg-[#F3ECE0] p-1">
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  viewMode === 'photo'
                    ? 'bg-[#1B100B] text-[#FAF6EE] shadow-xs'
                    : 'text-[#513426] hover:text-[#1B100B]'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Studio Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-[#1B100B] text-[#FAF6EE] shadow-xs'
                    : 'text-[#513426] hover:text-[#1B100B]'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D Preview</span>
              </button>
            </div>
            <span className="text-[11px] text-[#6D4735]">
              {viewMode === '3d'
                ? 'Sculpted 3D tasting bite · drag to rotate'
                : 'Original CacaoBloom product photography'}
            </span>
          </div>

          <div
            ref={stageRef}
            onMouseMove={handlePhotoTilt}
            onMouseLeave={resetPhotoTilt}
            style={{
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
              willChange: 'transform',
            }}
            className="aspect-[4/3] overflow-hidden rounded-lg border border-[#E4D7C3] bg-[#1B100B] shadow-[0_14px_38px_rgba(27,16,11,0.12)]"
          >
            {viewMode === 'photo' ? (
              <div className="h-full w-full bg-[#F3ECE0]">
                <ProductVisual product={product} />
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-[#1B100B] text-xs tracking-[0.18em] text-[#DEC087] uppercase">
                    Preparing 3D Preview...
                  </div>
                }
              >
                <ProductShowcase3D
                  visualKey={product.visualKey || 'cube'}
                  chocolateType={effectiveType}
                />
              </Suspense>
            )}
          </div>
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs text-[#6D4735]">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.piecesPerPack} pieces per pack</span>
            <span aria-hidden="true">·</span>
            <span>{product.available ? 'In Stock' : 'Unavailable'}</span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-semibold text-[#1B100B] sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-semibold tabular-nums text-[#1B100B]">
              {formatInr(product.priceInr)}
            </span>
            <span className="text-xs text-[#6D4735]">
              per pack · Flat ₹{settings.deliveryChargeInr} delivery per order
            </span>
          </div>

          <p className="mt-5 text-base leading-relaxed text-[#513426]">
            {product.description}
          </p>

          {/* Chocolate Variant Selector */}
          <div className="mt-8">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#1B100B] uppercase">
              Select Chocolate Type
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              {product.chocolateOptions.map((option) => {
                const active = effectiveType === option;
                const isDark = option === 'Dark Chocolate';
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setChocolateType(option)}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                      active
                        ? 'border-[#1B100B] bg-[#1B100B] text-[#FAF6EE] shadow-sm'
                        : 'border-[#E4D7C3] bg-[#FDFBF7] text-[#1B100B] hover:border-[#C8A56B]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-3 w-3 rounded-full border ${
                        isDark
                          ? 'border-[#DEC087]/60 bg-[#2B160D]'
                          : 'border-[#C8A56B] bg-[#F5EAD6]'
                      }`}
                    />
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
            {viewMode === '3d' && (
              <p className="mt-2 text-[11px] text-[#9A743B]">
                The 3D preview updates live to show your selected chocolate coating.
              </p>
            )}
          </div>

          {/* Quantity Selector */}
          <div className="mt-6">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#1B100B] uppercase">
              Quantity
            </p>
            <div className="mt-2.5 flex items-center gap-4">
              <div className="inline-flex items-center rounded-md border border-[#E4D7C3] bg-[#FDFBF7]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-11 items-center justify-center text-[#1B100B] hover:bg-[#F3ECE0] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  className="flex h-11 w-11 items-center justify-center text-[#1B100B] hover:bg-[#F3ECE0] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="text-sm text-[#6D4735] tabular-nums">
                Subtotal: {formatInr(product.priceInr * quantity)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!product.available}
            onClick={handleAdd}
            className="btn-gold-sheen mt-8 min-h-[52px] w-full rounded-md bg-[#1B100B] px-6 py-3 text-sm font-semibold tracking-wide text-[#FAF6EE] transition-colors hover:bg-[#3A241A] disabled:cursor-not-allowed disabled:bg-[#E4D7C3] disabled:text-[#6D4735] cursor-pointer"
          >
            {product.available
              ? `Add to Cart · ${formatInr(product.priceInr * quantity)}`
              : 'Currently Unavailable'}
          </button>

          {/* Specifications */}
          <dl className="mt-10 divide-y divide-[#E4D7C3] border-y border-[#E4D7C3] text-sm">
            {product.tastingNotes && (
              <div className="py-4">
                <dt className="font-semibold text-[#1B100B]">Tasting Notes</dt>
                <dd className="mt-1 leading-relaxed text-[#513426]">{product.tastingNotes}</dd>
              </div>
            )}
            <div className="py-4">
              <dt className="font-semibold text-[#1B100B]">Pack Size</dt>
              <dd className="mt-1 text-[#513426]">
                {product.piecesPerPack} handcrafted pieces per pack
              </dd>
            </div>
            {product.shelfLife && (
              <div className="py-4">
                <dt className="font-semibold text-[#1B100B]">Storage & Freshness</dt>
                <dd className="mt-1 text-[#513426]">{product.shelfLife}</dd>
              </div>
            )}
            {product.allergens && (
              <div className="py-4">
                <dt className="font-semibold text-[#1B100B]">Allergen Information</dt>
                <dd className="mt-1 text-[#513426]">{product.allergens}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Curated Cross-Sell */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-[#E4D7C3] pt-14">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A743B] uppercase">
            Pair It With
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#1B100B] sm:text-3xl">
            More from CacaoBloom
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onViewProduct={(nextSlug) => navigate({ page: 'product', slug: nextSlug })}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
