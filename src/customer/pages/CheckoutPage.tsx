import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { convertInrToWords, formatInr } from '../../shared/currency.ts';
import { useCart, type CustomerCheckoutDraft } from '../context/CartContext.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';

interface CheckoutPageProps {
  navigate: (next: CustomerRoute) => void;
}

const EMPTY_DRAFT: CustomerCheckoutDraft = {
  customerName: '',
  email: '',
  mobile: '',
  address: {
    houseNumber: '',
    streetName: '',
    area: '',
    city: '',
    district: '',
    state: '',
    pinCode: '',
    deliveryInstructions: '',
  },
};

export function CheckoutPage({ navigate }: CheckoutPageProps) {
  const {
    enrichedItems,
    subtotalInr,
    deliveryChargeInr,
    grandTotalInr,
    checkoutDraft,
    setCheckoutDraft,
  } = useCart();

  const [form, setForm] = useState<CustomerCheckoutDraft>(checkoutDraft || EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);

  if (enrichedItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#241610]">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-[#6D4735]">
          Please add at least one chocolate pack before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-6 min-h-[44px] rounded-md bg-[#241610] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] cursor-pointer"
        >
          Shop Chocolates
        </button>
      </div>
    );
  }

  const updateAddress = (field: keyof CustomerCheckoutDraft['address'], value: string) => {
    setForm((prev) => ({
      ...prev,
      address: { ...prev.address, [field]: value },
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    const a = form.address;
    if (
      !a.houseNumber.trim() ||
      !a.streetName.trim() ||
      !a.area.trim() ||
      !a.city.trim() ||
      !a.district.trim() ||
      !a.state.trim()
    ) {
      setError('Please fill in all required delivery address fields.');
      return;
    }
    if (!/^\d{6}$/.test(a.pinCode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setCheckoutDraft({
      customerName: form.customerName.trim(),
      email: form.email.trim().toLowerCase(),
      mobile: form.mobile.trim(),
      address: {
        houseNumber: a.houseNumber.trim(),
        streetName: a.streetName.trim(),
        area: a.area.trim(),
        city: a.city.trim(),
        district: a.district.trim(),
        state: a.state.trim(),
        pinCode: a.pinCode.trim(),
        deliveryInstructions: (a.deliveryInstructions || '').trim(),
      },
    });
    navigate({ page: 'payment' });
  };

  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-white px-3.5 text-sm text-[#241610] placeholder:text-[#8E6C59] focus:border-[#B08A4E] focus:outline-none';

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate({ page: 'cart' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6D4735] hover:text-[#241610] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Shopping Cart</span>
      </button>

      <div className="mt-5 border-b border-[#E6DCCB] pb-6">
        <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">
          Step 1 of 2
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
          Delivery Details
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {error && (
            <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <section>
            <h2 className="font-display text-xl font-semibold text-[#241610]">
              Customer Information
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#513426]">
                  Full Name *
                  <input
                    required
                    type="text"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  Email Address *
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  Mobile Number (10 digits) *
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(e) =>
                      setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })
                    }
                    placeholder="9876543210"
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="border-t border-[#E6DCCB] pt-8">
            <h2 className="font-display text-xl font-semibold text-[#241610]">
              Delivery Address
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  House No. / Flat No. *
                  <input
                    required
                    type="text"
                    value={form.address.houseNumber}
                    onChange={(e) => updateAddress('houseNumber', e.target.value)}
                    placeholder="Flat 4B, Pearl Residency"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  Street Name *
                  <input
                    required
                    type="text"
                    value={form.address.streetName}
                    onChange={(e) => updateAddress('streetName', e.target.value)}
                    placeholder="MG Road"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  Area *
                  <input
                    required
                    type="text"
                    value={form.address.area}
                    onChange={(e) => updateAddress('area', e.target.value)}
                    placeholder="Indiranagar"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  City *
                  <input
                    required
                    type="text"
                    value={form.address.city}
                    onChange={(e) => updateAddress('city', e.target.value)}
                    placeholder="Bengaluru"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  District *
                  <input
                    required
                    type="text"
                    value={form.address.district}
                    onChange={(e) => updateAddress('district', e.target.value)}
                    placeholder="Bengaluru Urban"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  State *
                  <input
                    required
                    type="text"
                    value={form.address.state}
                    onChange={(e) => updateAddress('state', e.target.value)}
                    placeholder="Karnataka"
                    className={inputClass}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#513426]">
                  PIN Code (6 digits) *
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.address.pinCode}
                    onChange={(e) =>
                      updateAddress('pinCode', e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="560038"
                    className={inputClass}
                  />
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#513426]">
                  Delivery Instructions (optional)
                  <textarea
                    rows={3}
                    value={form.address.deliveryInstructions || ''}
                    onChange={(e) => updateAddress('deliveryInstructions', e.target.value)}
                    placeholder="Landmark, preferred delivery window, or gate code"
                    className="mt-1.5 w-full rounded-md border border-[#E6DCCB] bg-white px-3.5 py-2.5 text-sm text-[#241610] placeholder:text-[#8E6C59] focus:border-[#B08A4E] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </section>
        </div>

        {/* Complete Order Review Panel */}
        <aside className="lg:col-span-5">
          <div className="rounded-md border border-[#E6DCCB] bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-[#241610]">
              Review Your Order
            </h2>

            <ul className="mt-5 divide-y divide-[#F3EDE3]">
              {enrichedItems.map(({ item, product, lineTotalInr }) => (
                <li
                  key={`${item.productId}-${item.chocolateType}`}
                  className="flex items-start justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <div className="font-medium text-[#241610]">
                      {product.name} × {item.quantity}
                    </div>
                    <div className="text-xs text-[#6D4735]">
                      {item.chocolateType} · {product.piecesPerPack} pcs/pack
                    </div>
                  </div>
                  <div className="font-medium tabular-nums text-[#241610]">
                    {formatInr(lineTotalInr)}
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2.5 border-t border-[#E6DCCB] pt-4 text-sm">
              <div className="flex justify-between text-[#513426]">
                <dt>Product Subtotal</dt>
                <dd className="tabular-nums">{formatInr(subtotalInr)}</dd>
              </div>
              <div className="flex justify-between text-[#513426]">
                <dt>Delivery Charge</dt>
                <dd className="tabular-nums">{formatInr(deliveryChargeInr)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E6DCCB] pt-3 text-base font-semibold text-[#241610]">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatInr(grandTotalInr)}</dd>
              </div>
            </dl>

            <p className="mt-4 rounded bg-[#F3EDE3] px-3 py-2.5 text-xs text-[#3A241A]">
              <span className="font-semibold">Amount in Words:</span>{' '}
              {convertInrToWords(grandTotalInr)}
            </p>

            <button
              type="submit"
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#241610] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#3A241A] cursor-pointer"
            >
              <span>Continue to UPI Payment</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
