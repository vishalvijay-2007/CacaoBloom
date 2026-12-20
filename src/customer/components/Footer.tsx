import { useStore } from '../context/StoreContext.tsx';
import { BrandMark } from './BrandMark.tsx';
import type { CustomerRoute } from './Navbar.tsx';

interface FooterProps {
  navigate: (next: CustomerRoute) => void;
}

export function Footer({ navigate }: FooterProps) {
  const { settings } = useStore();

  return (
    <footer className="border-t border-[#3A241A] bg-[#1B100B] text-[#E6DCCB]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandMark tone="light" size="md" />
            <p className="mt-3 text-sm tracking-wide text-[#C8A56B]">
              {settings.tagline}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#E6DCCB]/80">
              Handcrafted chocolate-dipped fruits and roasted nuts, prepared fresh in small
              batches with your choice of Dark or White chocolate. Every pack contains 5 pieces.
            </p>
            <p className="mt-5 text-sm text-[#FAF7F2]">
              <a
                href={`mailto:${settings.supportEmail}`}
                className="underline decoration-[#B08A4E] underline-offset-4 transition-colors hover:text-[#C8A56B]"
              >
                {settings.supportEmail}
              </a>
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-sans text-xs font-semibold tracking-[0.12em] text-[#C8A56B] uppercase">
              Store
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'shop' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Our Chocolates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'cart' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Shopping Bag
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-sans text-xs font-semibold tracking-[0.12em] text-[#C8A56B] uppercase">
              Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'about' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  About CacaoBloom
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'contact' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'privacy' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'terms' })}
                  className="text-[#E6DCCB]/85 transition-colors hover:text-[#FAF7F2] cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#3A241A] pt-6 text-xs text-[#E6DCCB]/65 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CacaoBloom. All rights reserved.</p>
          <p>Flat ₹{settings.deliveryChargeInr} delivery across eligible locations · Manual UPI verification</p>
        </div>
      </div>
    </footer>
  );
}
