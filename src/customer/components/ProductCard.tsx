import { useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { ChocolateType, Product } from '../../shared/types.ts';
import { useCart } from '../context/CartContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
  onViewProduct: (slug: string) => void;
}

export function ProductCard({ product, onViewProduct }: ProductCardProps) {
  const { addItem } = useCart();
  const [selectedType, setSelectedType] = useState<ChocolateType>(
    product.chocolateOptions[0] || 'Dark Chocolate'
  );
  const [addedFlash, setAddedFlash] = useState(false);
  const cardRef = useRef<HTMLElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const card = cardRef.current;
    if (!card) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotX = (0.5 - py) * 7.5;
    const rotY = (px - 0.5) * 9.5;
    card.style.transform = `perspective(1050px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(6px)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(360px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(222, 192, 135, 0.22), transparent 60%)`;
    }
  };

  const handleMouseLeave = () => {
    const card = cardRef.current;
    if (card) {
      card.style.transform = 'perspective(1050px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  const handleAdd = () => {
    addItem(product.id, selectedType, 1);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1100);
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: 'perspective(1050px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
        transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 280ms ease, border-color 280ms ease',
        willChange: 'transform',
      }}
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-[#E4D7C3] bg-[#FDFBF7] shadow-[0_6px_22px_rgba(27,16,11,0.06)] hover:border-[#C8A56B]/85 hover:shadow-[0_18px_40px_rgba(27,16,11,0.14)]"
    >
      {/* Pointer-tracking champagne gold highlight sheen */}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300"
      />

      <button
        type="button"
        onClick={() => onViewProduct(product.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3ECE0] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8A56B]"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual
          product={product}
          className="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120906]/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded bg-[#120906]/82 px-2.5 py-1 text-[11px] font-medium tracking-wide text-[#FAF6EE] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <span>Inspect & 3D</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#DEC087]" />
        </span>

        {!product.available && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#120906]/65">
            <span className="text-xs font-medium tracking-[0.2em] text-[#FAF6EE] uppercase">
              Currently Unavailable
            </span>
          </div>
        )}
      </button>

      <div className="relative z-20 flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-[#6D4735]">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.piecesPerPack} pcs / pack</span>
        </div>

        <button
          type="button"
          onClick={() => onViewProduct(product.slug)}
          className="mt-1.5 text-left cursor-pointer"
        >
          <h3 className="font-display text-xl font-semibold text-[#1B100B] transition-colors group-hover:text-[#6D4735]">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#513426]">
          {product.description}
        </p>

        {/* Dark vs White Chocolate Selector */}
        <div className="mt-4 flex items-center gap-1 rounded-md border border-[#E4D7C3]/80 bg-[#F3ECE0] p-1">
          {product.chocolateOptions.map((option) => {
            const active = selectedType === option;
            const isDark = option === 'Dark Chocolate';
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSelectedType(option)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-[#1B100B] text-[#FAF6EE] shadow-xs'
                      : 'border border-[#C8A56B]/50 bg-[#FDFBF7] text-[#1B100B] shadow-xs'
                    : 'text-[#513426] hover:text-[#1B100B]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-2.5 w-2.5 rounded-full border ${
                    isDark
                      ? 'border-[#C8A56B]/50 bg-[#2B160D]'
                      : 'border-[#C8A56B] bg-[#F5EAD6]'
                  }`}
                />
                <span>{isDark ? 'Dark' : 'White'}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EAE0D0] pt-4">
          <div className="tabular-nums text-lg font-semibold text-[#1B100B]">
            {formatInr(product.priceInr)}
          </div>
          <button
            type="button"
            disabled={!product.available}
            onClick={handleAdd}
            className={`btn-gold-sheen inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:bg-[#E4D7C3] disabled:text-[#6D4735] cursor-pointer ${
              addedFlash
                ? 'bg-[#9A743B] text-[#FAF6EE]'
                : 'bg-[#1B100B] text-[#FAF6EE] hover:bg-[#3A241A]'
            }`}
          >
            {addedFlash ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <span>{product.available ? 'Add to Cart' : 'Unavailable'}</span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
