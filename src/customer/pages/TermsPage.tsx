import { useStore } from '../context/StoreContext.tsx';

export function TermsPage() {
  const { settings } = useStore();
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">Legal</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
        Terms and Conditions
      </h1>
      <p className="mt-2 text-xs text-[#6D4735]">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#513426]">
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            1. Pricing & Delivery Charges
          </h2>
          <p className="mt-2">
            All prices are listed in Indian Rupees (INR). Every pack contains 5 handcrafted
            pieces. A flat delivery charge of ₹{settings.deliveryChargeInr} applies once per
            order. All order totals are calculated and verified on our backend server.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            2. UPI Payment Verification
          </h2>
          <p className="mt-2">
            Submitting a UTR reference and payment screenshot creates an order with status
            “Pending Verification.” Orders are never marked paid automatically; preparation
            starts only after manual verification by CacaoBloom.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            3. Fresh Perishable Products
          </h2>
          <p className="mt-2">
            Because our chocolates coat fresh fruit and roasted nuts, please refrigerate upon
            arrival and consume within the recommended window listed on each product page.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            4. Cancellations & Support
          </h2>
          <p className="mt-2">
            If a payment cannot be verified, the order may be cancelled with a written reason.
            For assistance or refund inquiries, contact{' '}
            <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-[#241610] underline">
              {settings.supportEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
