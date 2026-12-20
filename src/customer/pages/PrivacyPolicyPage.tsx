import { useStore } from '../context/StoreContext.tsx';

export function PrivacyPolicyPage() {
  const { settings } = useStore();
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">Legal</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-[#6D4735]">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#513426]">
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            1. Information We Collect
          </h2>
          <p className="mt-2">
            When you place an order with CacaoBloom, we collect your name, email address, mobile
            number, complete delivery address, optional delivery instructions, UTR / UPI
            transaction reference number, and uploaded payment proof screenshot solely to fulfill
            and verify your order.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            2. Protection of Payment Proofs
          </h2>
          <p className="mt-2">
            Uploaded payment screenshots are stored privately and are never publicly accessible.
            Only the authorized CacaoBloom owner can access payment proofs for manual payment
            verification.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            3. Order Records & Privacy
          </h2>
          <p className="mt-2">
            Your contact information is stored strictly inside CacaoBloom&apos;s private order
            management portal for order verification and delivery coordination. We do not send
            automated external marketing messages, nor do we sell or rent customer information to
            third parties.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            4. Contact for Privacy Requests
          </h2>
          <p className="mt-2">
            To request correction or deletion of your personal order records, please email{' '}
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
