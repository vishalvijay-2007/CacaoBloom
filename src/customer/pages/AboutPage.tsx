import { useStore } from '../context/StoreContext.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';

interface AboutPageProps {
  navigate: (next: CustomerRoute) => void;
}

export function AboutPage({ navigate }: AboutPageProps) {
  const { settings } = useStore();

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">
        Our Story
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610] sm:text-5xl">
        About CacaoBloom
      </h1>
      <p className="mt-4 text-lg font-medium text-[#95713B]">{settings.tagline}</p>

      <div className="mt-8 space-y-5 text-base leading-relaxed text-[#513426]">
        <p>
          CacaoBloom began with a simple belief: fine chocolate tastes extraordinary when it
          meets crisp, fresh fruit and slow-roasted nuts. Rather than heavy sugar fillings or
          shelf-stable preservatives, every CacaoBloom box is dipped fresh to order in glossy
          Dark Chocolate or velvety White Chocolate.
        </p>
        <p>
          Our original collection features seven carefully balanced pairings — from Strawberry
          Bliss and Pomegranate Magic to Orange Choco Kiss and Nutty Chocolate Crunch. Every
          selection comes neatly packed with 5 generous pieces, ready to share or savor alone.
        </p>
        <p>
          We maintain complete transparency from the moment you place your order: flat ₹
          {settings.deliveryChargeInr} delivery, itemized totals expressed in both digits and
          Indian Rupees in words, and personal UPI payment verification so every order receives
          dedicated attention.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#E6DCCB] pt-10 sm:grid-cols-3">
        <div>
          <div className="font-display text-3xl font-semibold tabular-nums text-[#241610]">7</div>
          <div className="mt-1 text-sm text-[#6D4735]">Original signature recipes</div>
        </div>
        <div>
          <div className="font-display text-3xl font-semibold tabular-nums text-[#241610]">5</div>
          <div className="mt-1 text-sm text-[#6D4735]">Handcrafted pieces per pack</div>
        </div>
        <div>
          <div className="font-display text-3xl font-semibold tabular-nums text-[#241610]">2</div>
          <div className="mt-1 text-sm text-[#6D4735]">Dark & White chocolate finishes</div>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="min-h-[46px] rounded-md bg-[#241610] px-7 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
        >
          Explore Our Chocolates
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'contact' })}
          className="min-h-[46px] rounded-md border border-[#E6DCCB] px-7 py-2.5 text-sm font-medium text-[#241610] hover:bg-[#F3EDE3] cursor-pointer"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
}
