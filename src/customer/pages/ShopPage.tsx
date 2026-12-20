import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { ChocolateDripDivider } from '../components/ChocolateDripDivider.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';

interface ShopPageProps {
  navigate: (next: CustomerRoute) => void;
}

const CATEGORIES = ['All', 'Fruit Dipped', 'Signature', 'Crunch & Nut'] as const;

export function ShopPage({ navigate }: ShopPageProps) {
  const { products, loading, error } = useStore();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, category, search]);

  return (
    <div>
      <section className="relative overflow-hidden bg-[#120906] pt-14 pb-16 text-[#FAF6EE]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,rgba(110,62,32,0.38),transparent_65%)]"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.26em] text-[#DEC087] uppercase">
            Original Boutique Menu
          </p>
          <h1
            className="mt-3 font-display text-4xl font-semibold text-[#FAF6EE] sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Our Chocolates
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[#E4D7C3]/90">
            Seven freshly handcrafted fruit and roasted nut selections. Five pieces per pack,
            coated in your choice of Dark Chocolate or White Chocolate.
          </p>
        </div>
      </section>

      <ChocolateDripDivider topColor="#120906" bottomColor="#FAF6EE" />

      <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:px-8">
        {/* Interactive Filter Toolbar */}
        <div className="flex flex-col gap-4 border-y border-[#E4D7C3] py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E4D7C3]/80 bg-[#F3ECE0] p-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B100B] text-[#FAF6EE] shadow-xs'
                      : 'text-[#6D4735] hover:text-[#1B100B]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <label className="relative flex w-full items-center sm:w-64">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6D4735]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chocolates..."
              className="min-h-[42px] w-full rounded-md border border-[#E4D7C3] bg-[#FDFBF7] pr-3 pl-9 text-sm text-[#1B100B] placeholder:text-[#8E6C59] focus:border-[#C8A56B] focus:outline-none"
            />
          </label>
        </div>

        {error && (
          <div className="mt-8 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[430px] animate-pulse rounded-lg border border-[#E4D7C3] bg-[#F3ECE0]/60"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-16 rounded-lg border border-[#E4D7C3] bg-[#FDFBF7] px-6 py-16 text-center">
            <p className="font-display text-2xl text-[#1B100B]">No chocolates match that filter</p>
            <p className="mt-2 text-sm text-[#6D4735]">
              Try clearing your search or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setSearch('');
              }}
              className="mt-5 min-h-[42px] rounded-md bg-[#1B100B] px-5 py-2 text-xs font-medium text-[#FAF6EE] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(idx * 0.05, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="h-full"
              >
                <ProductCard
                  product={product}
                  onViewProduct={(slug) => navigate({ page: 'product', slug })}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
