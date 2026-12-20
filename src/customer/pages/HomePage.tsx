import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { ChocolateDripDivider } from '../components/ChocolateDripDivider.tsx';
import { FloatingCacao } from '../components/FloatingCacao.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';

gsap.registerPlugin(ScrollTrigger);

const HeroScene3D = lazy(() => import('../three/HeroScene3D.tsx'));

interface HomePageProps {
  navigate: (next: CustomerRoute) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_cacao_bloom_1797741529929.jpg';

const WHY_ITEMS = [
  {
    num: '01',
    title: 'Freshly Dipped Daily',
    description:
      'Every strawberry, grape, citrus segment, apple wedge, and roasted nut cluster is dipped in small batches after your order is confirmed.',
  },
  {
    num: '02',
    title: 'Two Signature Finishes',
    description:
      'Choose glossy tempered Dark Chocolate or silky ivory White Chocolate on every pack of five handcrafted pieces.',
  },
  {
    num: '03',
    title: 'Transparent INR Pricing',
    description:
      'Simple flat ₹50 delivery per order with itemized receipts displaying both numeric totals and Indian Rupees in words.',
  },
  {
    num: '04',
    title: 'Direct Owner Verification',
    description:
      'Pay with the dynamic exact-amount Paytm UPI QR code; every transaction is verified directly before fresh preparation begins.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'We ordered Strawberry Bliss in Dark Chocolate and Pomegranate Magic for our anniversary dinner. Both boxes arrived chilled with a crisp snap that felt genuinely artisanal.',
    name: 'Ananya Deshmukh',
    role: 'Home Baker & Hospitality Host',
    city: 'Pune',
  },
  {
    quote:
      'The Nutty Chocolate Crunch paired with Orange Choco Kiss converted my whole family from store-bought boxes. Ordering with the UPI proof step was straightforward and transparent.',
    name: 'Karthik Subramanian',
    role: 'Product Designer',
    city: 'Bengaluru',
  },
  {
    quote:
      'Having the option to choose Dark or White chocolate per pack made gifting effortless. Choco Grapes disappeared within ten minutes of opening the box.',
    name: 'Meera Nair',
    role: 'Creative Director',
    city: 'Kochi',
  },
];

export function HomePage({ navigate }: HomePageProps) {
  const { products, settings, loading } = useStore();
  const [chocolateFocus, setChocolateFocus] = useState<'dark' | 'white'>('dark');
  const pageRef = useRef<HTMLDivElement | null>(null);
  const collectionRef = useRef<HTMLElement | null>(null);

  // GSAP ScrollTrigger reveals (respecting prefers-reduced-motion)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.cb-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.78,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, pageRef);

    return () => ctx.revert();
  }, [products.length]);

  const scrollToCollection = () => {
    collectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div ref={pageRef} className="overflow-x-clip">
      {/* SECTION 1: CINEMATIC 3D CHOCOLATE HERO */}
      <section className="relative flex min-h-[100svh] w-full items-center overflow-hidden bg-[#120906] pt-16 text-[#FAF6EE]">
        {/* Atmospheric studio backdrop image (also graceful fallback while 3D initializes) */}
        <img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-28"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_48%,rgba(104,58,31,0.45)_0%,rgba(18,9,6,0.9)_62%,#120906_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#120906]/96 via-[#120906]/72 to-transparent"
        />

        {/* Lazy-loaded real interactive Three.js hero scene */}
        <div className="absolute inset-0 z-10">
          <Suspense fallback={null}>
            <HeroScene3D />
          </Suspense>
        </div>

        {/* Semantic DOM Hero Copy (left-balanced, crisp legibility, zero backdrop-blur over WebGL) */}
        <div className="relative z-20 mx-auto flex w-full max-w-6xl flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-lg rounded-lg bg-[#120906]/42 p-2 sm:bg-transparent sm:p-0"
          >
            <p className="text-xs font-semibold tracking-[0.32em] text-[#DEC087] uppercase">
              Cacao Bloom
            </p>

            <h1
              className="mt-4 font-display text-5xl leading-[1.06] font-semibold tracking-tight text-[#FAF6EE] sm:text-6xl lg:text-[4.25rem]"
              style={{ textWrap: 'balance' }}
            >
              Discover the Art of Chocolate.
            </h1>

            <p className="mt-4 font-display text-xl italic text-[#DEC087] sm:text-2xl">
              {settings.tagline}
            </p>

            <p className="mt-5 max-w-md text-base leading-relaxed text-[#E4D7C3]/90">
              Seven original fruit and roasted nut creations, hand-dipped fresh in rich Dark
              or silky White chocolate. Five sculpted bites per pack, flat ₹
              {settings.deliveryChargeInr} delivery.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCollection}
                className="btn-gold-sheen inline-flex min-h-[50px] items-center gap-2.5 rounded-md bg-[#C8A56B] px-7 py-3 text-sm font-semibold tracking-wide text-[#120906] transition-colors hover:bg-[#DEC087] cursor-pointer"
              >
                <span>Explore Chocolates</span>
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop' })}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-md border border-[#C8A56B]/60 bg-[#1B100B]/70 px-6 py-3 text-sm font-medium text-[#FAF6EE] transition-colors hover:border-[#DEC087] hover:text-[#DEC087] cursor-pointer"
              >
                <span>Shop Collection</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </div>

        {/* Subtle bottom scroll cue */}
        <button
          type="button"
          onClick={scrollToCollection}
          aria-label="Scroll to chocolate collection"
          className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] tracking-[0.22em] text-[#E4D7C3]/75 uppercase transition-colors hover:text-[#DEC087] sm:flex cursor-pointer"
        >
          <span>Scroll</span>
          <span className="animate-drip h-7 w-[1px] bg-gradient-to-b from-[#DEC087] to-transparent" />
        </button>
      </section>

      {/* Sculpted melted-chocolate transition */}
      <ChocolateDripDivider topColor="#120906" bottomColor="#FAF6EE" />

      {/* SECTION 2: DISCOVER OUR CHOCOLATE COLLECTION */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 lg:px-8">
        <div className="cb-reveal grid grid-cols-1 items-end gap-8 border-b border-[#E4D7C3] pb-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A743B] uppercase">
              Discover Our Collection
            </p>
            <h2
              className="mt-3 font-display text-3xl leading-[1.16] font-semibold text-[#1B100B] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Fresh fruit meets tempered luxury in every bite.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-base leading-relaxed text-[#513426]">
              Prepared fresh to order in small batches — choose your signature chocolate
              coating for each box of five pieces and enjoy direct owner-verified ordering.
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 text-xs text-[#6D4735] sm:grid-cols-4 lg:grid-cols-2">
              <div>
                <dt className="font-semibold text-[#1B100B] tabular-nums">7 Creations</dt>
                <dd>Original fruit & nut menu</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#1B100B] tabular-nums">5 Pieces</dt>
                <dd>Hand-dipped per pack</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* SECTION 3: ALL SEVEN FRUIT & NUT CHOCOLATE PRODUCTS (3D GALLERY) */}
      <section
        ref={collectionRef}
        id="collection"
        className="mx-auto max-w-6xl px-4 pt-4 pb-24 sm:px-6 lg:px-8"
      >
        <div className="cb-reveal flex flex-col items-start justify-between gap-4 pb-10 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#9A743B] uppercase">
              Seven Original Selections
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#1B100B] sm:text-4xl">
              The CacaoBloom Gallery
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="gold-underline inline-flex items-center gap-1.5 text-sm font-medium text-[#1B100B] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Filter full menu</span>
            <ArrowRight className="h-4 w-4 text-[#9A743B]" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[440px] animate-pulse rounded-lg border border-[#E4D7C3] bg-[#F3ECE0]/70"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div key={product.id} className="cb-reveal h-full">
                <ProductCard
                  product={product}
                  onViewProduct={(slug) => navigate({ page: 'product', slug })}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sculpted transition into deep chocolate tasting showcase */}
      <ChocolateDripDivider topColor="#FAF6EE" bottomColor="#1B100B" flip />

      {/* SECTION 4: DARK VS WHITE CHOCOLATE EXPERIENCE */}
      <section className="relative overflow-hidden bg-[#1B100B] py-24 text-[#FAF6EE]">
        <FloatingCacao />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="cb-reveal text-center">
            <p className="text-xs font-semibold tracking-[0.24em] text-[#DEC087] uppercase">
              Choose Your Temper
            </p>
            <h2
              className="mt-3 font-display text-3xl font-semibold text-[#FAF6EE] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Dark vs White Chocolate Experience
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#E4D7C3]/85">
              Every pack of five can be finished in either bold, glossy Dark Chocolate or
              velvety ivory White Chocolate. Compare both finishes below.
            </p>
          </div>

          <div className="cb-reveal mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Dark Chocolate Card */}
            <button
              type="button"
              onClick={() => setChocolateFocus('dark')}
              className={`group flex flex-col justify-between rounded-xl border p-8 text-left transition-all duration-300 sm:p-10 cursor-pointer ${
                chocolateFocus === 'dark'
                  ? 'border-[#C8A56B] bg-gradient-to-br from-[#2B170E] to-[#120906] shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                  : 'border-[#3A241A] bg-[#21120B] hover:border-[#C8A56B]/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-[0.22em] text-[#DEC087] uppercase">
                    Signature Finish
                  </span>
                  <span className="h-4 w-4 rounded-full border border-[#DEC087]/70 bg-[#1B100B]" />
                </div>
                <h3 className="mt-4 font-display text-3xl font-semibold text-[#FAF6EE]">
                  Rich Dark Chocolate
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#E4D7C3]/90">
                  Deep roasted cocoa intensity tempered to a glossy mirror snap. Balances the
                  bright acidity of fresh strawberries, orange wheels, and jewel-like
                  pomegranate arils.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#3A241A] pt-5 text-xs text-[#DEC087]">
                  <span>Crisp Snap</span>
                  <span aria-hidden="true">·</span>
                  <span>Deep Cocoa Notes</span>
                  <span aria-hidden="true">·</span>
                  <span>Less Sweet Finish</span>
                </div>
              </div>
              <div className="mt-8">
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate({ page: 'shop' });
                  }}
                  className="gold-underline inline-flex items-center gap-2 text-sm font-medium text-[#FAF6EE]"
                >
                  <span>Shop Dark Selections</span>
                  <ArrowRight className="h-4 w-4 text-[#DEC087]" />
                </span>
              </div>
            </button>

            {/* White Chocolate Card */}
            <button
              type="button"
              onClick={() => setChocolateFocus('white')}
              className={`group flex flex-col justify-between rounded-xl border p-8 text-left transition-all duration-300 sm:p-10 cursor-pointer ${
                chocolateFocus === 'white'
                  ? 'border-[#C8A56B] bg-gradient-to-br from-[#FDFBF7] to-[#EDE2CE] text-[#1B100B] shadow-[0_20px_50px_rgba(0,0,0,0.4)]'
                  : 'border-[#E4D7C3]/25 bg-[#F3ECE0] text-[#1B100B] hover:border-[#C8A56B]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-[0.22em] text-[#9A743B] uppercase">
                    Velvet Finish
                  </span>
                  <span className="h-4 w-4 rounded-full border border-[#9A743B] bg-[#FAF6EE]" />
                </div>
                <h3 className="mt-4 font-display text-3xl font-semibold text-[#1B100B]">
                  Silky White Chocolate
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#513426]">
                  Creamy ivory cocoa butter sweetness crafted for a melt-in-the-mouth drape.
                  Highlights juicy grapes, caramelized banana coins, and crisp apple slices.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#D8C9B2] pt-5 text-xs text-[#6D4735]">
                  <span>Creamy Melt</span>
                  <span aria-hidden="true">·</span>
                  <span>Warm Vanilla Hint</span>
                  <span aria-hidden="true">·</span>
                  <span>Silky Ivory Glaze</span>
                </div>
              </div>
              <div className="mt-8">
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate({ page: 'shop' });
                  }}
                  className="gold-underline inline-flex items-center gap-2 text-sm font-medium text-[#1B100B]"
                >
                  <span>Shop White Selections</span>
                  <ArrowRight className="h-4 w-4 text-[#9A743B]" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <ChocolateDripDivider topColor="#1B100B" bottomColor="#F3ECE0" />

      {/* SECTION 5: WHY CHOOSE CACAOBLOOM */}
      <section className="bg-[#F3ECE0] py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="cb-reveal max-w-xl">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A743B] uppercase">
              Our Craft
            </p>
            <h2
              className="mt-2 font-display text-3xl font-semibold text-[#1B100B] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Why Choose CacaoBloom
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_ITEMS.map((item) => (
              <div
                key={item.num}
                className="cb-reveal border-t border-[#C8A56B]/55 pt-6 transition-colors hover:border-[#1B100B]"
              >
                <span className="font-mono text-xs font-semibold text-[#9A743B]">
                  {item.num}.
                </span>
                <h3 className="mt-3 font-display text-xl font-semibold text-[#1B100B]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#513426]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: OUR CHOCOLATE STORY */}
      <section className="bg-[#FAF6EE] py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="cb-reveal overflow-hidden rounded-lg border border-[#E4D7C3] bg-[#1B100B] lg:col-span-6">
            <img
              src={HERO_IMAGE}
              alt="Freshly hand-dipped CacaoBloom chocolates crafted in small batches"
              referrerPolicy="no-referrer"
              className="h-full min-h-[340px] w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
            />
          </div>
          <div className="cb-reveal flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A743B] uppercase">
              Our Chocolate Story
            </p>
            <h2
              className="mt-3 font-display text-3xl font-semibold text-[#1B100B] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Crafted with patience, dipped to order.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#513426]">
              CacaoBloom began with a simple idea: fresh fruit and roasted nuts deserve real,
              glossy chocolate — not overly sweet shelf coatings. Every pack of five pieces is
              dipped only after your order is confirmed so the crunch, freshness, and shine
              arrive just as intended.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#513426]">
              From Strawberry Bliss to Nutty Chocolate Crunch, each recipe pairs natural
              texture with your choice of bold Dark or silky White chocolate.
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate({ page: 'about' })}
                className="gold-underline inline-flex items-center gap-2 text-sm font-semibold text-[#1B100B] cursor-pointer"
              >
                <span>Read our full story</span>
                <ArrowRight className="h-4 w-4 text-[#9A743B]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: CUSTOMER REVIEWS */}
      <section className="border-t border-[#E4D7C3] bg-[#FDFBF7] py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="cb-reveal max-w-xl">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A743B] uppercase">
              Tasting Notes from Guests
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#1B100B] sm:text-4xl">
              Shared Moments
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure
                key={t.name}
                className="cb-reveal flex flex-col justify-between rounded-lg border border-[#E4D7C3] bg-[#FAF6EE] p-8 transition-all duration-300 hover:-translate-y-1 hover:border-[#C8A56B]/80 hover:shadow-md"
              >
                <blockquote className="font-display text-base leading-relaxed text-[#1B100B] italic">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-7 border-t border-[#E4D7C3] pt-4 text-xs text-[#6D4735]">
                  <div className="font-semibold text-[#1B100B]">{t.name}</div>
                  <div className="mt-0.5">
                    {t.role} · {t.city}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: FINAL SHOP NOW EXPERIENCE */}
      <section className="molten-gradient relative overflow-hidden py-24 text-[#FAF6EE]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(200,165,107,0.16),transparent_65%)]"
        />
        <div className="cb-reveal relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#DEC087] uppercase">
            Handcrafted Fresh Daily
          </p>
          <h2
            className="mt-4 font-display text-4xl font-semibold text-[#FAF6EE] sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Bring Home the Art of Chocolate.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-[#E4D7C3]/90">
            Select your favourite fruit and roasted nut bites in Dark or White chocolate,
            complete your exact-amount Paytm UPI payment, and let us prepare your box fresh.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="btn-gold-sheen inline-flex min-h-[50px] items-center gap-2 rounded-md bg-[#C8A56B] px-8 py-3 text-sm font-semibold tracking-wide text-[#120906] transition-colors hover:bg-[#DEC087] cursor-pointer"
            >
              <span>Shop Collection</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
