import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  ImageUp,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { convertInrToWords, formatInr } from '../../shared/currency.ts';
import type { DynamicQrQuote, PublicOrderSummary } from '../../shared/types.ts';
import { useCart } from '../context/CartContext.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { CustomerRoute } from '../components/Navbar.tsx';

interface PaymentPageProps {
  navigate: (next: CustomerRoute) => void;
  onOrderCreated: (order: PublicOrderSummary) => void;
}

export function PaymentPage({ navigate, onOrderCreated }: PaymentPageProps) {
  const { settings } = useStore();
  const {
    items,
    enrichedItems,
    checkoutDraft,
    clearCart,
    subtotalInr,
    deliveryChargeInr,
    grandTotalInr,
  } = useCart();

  const [quote, setQuote] = useState<DynamicQrQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [qrView, setQrView] = useState<'dynamic' | 'original'>('dynamic');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrNumber, setUtrNumber] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const clientRequestIdRef = useRef(
    `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchDynamicQuote = useCallback(async () => {
    if (items.length === 0) return;
    try {
      setQuoteLoading(true);
      setQuoteError(null);
      const res = await fetch('/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not generate dynamic UPI QR code.');
      }
      setQuote(json as DynamicQrQuote);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Unable to generate UPI QR.');
    } finally {
      setQuoteLoading(false);
    }
  }, [items]);

  useEffect(() => {
    fetchDynamicQuote();
  }, [fetchDynamicQuote]);

  useEffect(() => {
    if (!proofFile) {
      setProofPreview(null);
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  if (enrichedItems.length === 0 || !checkoutDraft) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#241610]">
          Complete delivery details first
        </h1>
        <p className="mt-2 text-sm text-[#6D4735]">
          Please review your cart and enter your delivery address before making payment.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: enrichedItems.length === 0 ? 'shop' : 'checkout' })}
          className="mt-6 min-h-[44px] rounded-md bg-[#241610] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] cursor-pointer"
        >
          {enrichedItems.length === 0 ? 'Shop Chocolates' : 'Go to Checkout'}
        </button>
      </div>
    );
  }

  const displaySubtotal = quote?.subtotalInr ?? subtotalInr;
  const displayDelivery = quote?.deliveryChargeInr ?? deliveryChargeInr;
  const displayGrandTotal = quote?.grandTotalInr ?? grandTotalInr;
  const displayAmountFormatted = quote?.amountFormatted ?? displayGrandTotal.toFixed(2);
  const displayWords = quote?.amountInWords ?? convertInrToWords(displayGrandTotal);
  const activeUpiId = quote?.upiId ?? settings.upiIdDisplay ?? 'e.vibitha@ptyes';
  const activeMerchant =
    quote?.merchantName ?? settings.merchantNameDisplay ?? 'Vibitha Sri Yazhine E';
  const originalQrSrc =
    quote?.originalQrUrl ?? settings.upiQrUrl ?? '/assets/aistudio/qr_code_7ffb4b5b.jpeg';

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Ignore clipboard failures gracefully.
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSubmitError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitError('Please upload a JPG, PNG, or WebP payment screenshot.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Payment proof image must be 5 MB or smaller.');
      return;
    }
    setProofFile(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanedUtr = utrNumber.trim();
    if (cleanedUtr.length < 6 || !/^[a-zA-Z0-9._-]+$/.test(cleanedUtr)) {
      setSubmitError('Enter a valid UTR / UPI transaction reference number (letters & digits).');
      return;
    }
    if (!proofFile) {
      setSubmitError('Please upload your payment screenshot or proof image.');
      return;
    }

    if (submitLockRef.current) return;
    try {
      submitLockRef.current = true;
      setSubmitting(true);
      const fd = new FormData();
      fd.append('customerName', checkoutDraft.customerName);
      fd.append('email', checkoutDraft.email);
      fd.append('mobile', checkoutDraft.mobile);
      fd.append('utrNumber', cleanedUtr);
      fd.append('address', JSON.stringify(checkoutDraft.address));
      fd.append('items', JSON.stringify(items));
      if (quote) {
        fd.append('paymentReference', quote.paymentReference);
        fd.append('expectedAmountInr', String(quote.grandTotalInr));
      }
      fd.append('clientRequestId', clientRequestIdRef.current);
      fd.append('proof', proofFile);

      const res = await fetch('/api/orders', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.code === 'AMOUNT_MISMATCH') {
          await fetchDynamicQuote();
        }
        throw new Error(json.error || 'Could not submit your order.');
      }

      clearCart();
      onOrderCreated(json.order as PublicOrderSummary);
      navigate({ page: 'confirmation', orderId: json.order.orderId });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate({ page: 'checkout' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6D4735] hover:text-[#241610] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Delivery Details</span>
      </button>

      <div className="mt-5 border-b border-[#E6DCCB] pb-6">
        <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">
          Step 2 of 2
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
          Dynamic UPI QR Payment
        </h1>
        <p className="mt-2 text-sm text-[#513426]">
          Scan this order-specific Paytm UPI QR code — your exact payable amount{' '}
          <strong className="tabular-nums text-[#241610]">{formatInr(displayGrandTotal)}</strong>{' '}
          is embedded automatically in the QR. Then enter your UTR reference and upload payment
          proof for manual owner verification.
        </p>
      </div>

      {quoteError && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          <span>{quoteError}</span>
          <button
            type="button"
            onClick={fetchDynamicQuote}
            className="inline-flex items-center gap-1.5 rounded bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Dynamic Paytm UPI QR Card */}
        <section className="rounded-md border border-[#E6DCCB] bg-white p-6 lg:col-span-6">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#95713B] uppercase">
              Exact Payable Amount
            </p>
            <div className="mt-1 font-display text-4xl font-semibold tabular-nums text-[#241610]">
              {formatInr(displayGrandTotal)}
            </div>
            <p className="mt-1.5 text-xs text-[#513426]">{displayWords}</p>
          </div>

          {/* Segmented Toggle: Dynamic Amount QR vs Original Uploaded QR */}
          <div className="mt-5 flex items-center gap-1 rounded-md bg-[#F3EDE3] p-1">
            <button
              type="button"
              onClick={() => setQrView('dynamic')}
              className={`flex-1 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                qrView === 'dynamic'
                  ? 'bg-white text-[#241610] shadow-xs'
                  : 'text-[#6D4735] hover:text-[#241610]'
              }`}
            >
              Dynamic Amount QR (₹{displayAmountFormatted})
            </button>
            <button
              type="button"
              onClick={() => setQrView('original')}
              className={`flex-1 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                qrView === 'original'
                  ? 'bg-white text-[#241610] shadow-xs'
                  : 'text-[#6D4735] hover:text-[#241610]'
              }`}
            >
              Original Paytm QR
            </button>
          </div>

          {qrView === 'dynamic' ? (
            <div className="mt-5 overflow-hidden rounded-xl border border-[#DCE5F0] bg-white shadow-xs">
              {/* Top Paytm Merchant Header */}
              <div className="bg-[#00BAF2] px-4 pt-4 pb-3 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-white">
                    {activeMerchant}
                  </span>
                  <BadgeCheck className="h-4 w-4 text-white" aria-hidden="true" />
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-white/90">
                  Verified Paytm UPI · Amount locked to ₹{displayAmountFormatted}
                </div>
              </div>

              {/* Dynamic QR Frame with Paytm navy lower band */}
              <div className="relative bg-gradient-to-b from-[#00BAF2] via-[#00BAF2] to-[#002E6E] px-5 pb-5">
                <div className="rounded-xl bg-white p-4 text-center shadow-sm">
                  <div className="mb-2 flex items-center justify-center gap-1.5 text-sm font-extrabold tracking-tight">
                    <span className="text-[#002E6E]">pay</span>
                    <span className="text-[#00BAF2]">tm</span>
                    <span className="text-[#E11D48]" aria-hidden="true">♥</span>
                    <span className="font-black italic text-[#1F2937]">UPI</span>
                  </div>

                  {quoteLoading ? (
                    <div className="mx-auto flex h-[240px] w-[240px] items-center justify-center rounded bg-[#FAF7F2]">
                      <Loader2 className="h-6 w-6 animate-spin text-[#002E6E]" />
                    </div>
                  ) : quote?.qrDataUrl ? (
                    <img
                      src={quote.qrDataUrl}
                      alt={`Dynamic Paytm UPI QR code for exactly ₹${displayAmountFormatted}`}
                      className="mx-auto h-[240px] w-[240px] object-contain"
                    />
                  ) : (
                    <div className="mx-auto flex h-[240px] w-[240px] items-center justify-center rounded bg-[#FAF7F2] px-4 text-xs text-[#6D4735]">
                      Unable to load dynamic QR. Tap Retry above.
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#1F2937]">
                      {activeUpiId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#E2E8F0] px-2 text-[11px] font-medium text-[#002E6E] hover:bg-[#F8FAFC] cursor-pointer"
                      aria-label="Copy UPI ID"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="h-3 w-3 text-[#166534]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {quote?.paymentReference && (
                    <div className="mt-2 font-mono text-[11px] text-[#64748B]">
                      Payment Ref: {quote.paymentReference}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-white/95">
                  <span>Scan with Paytm, PhonePe, Google Pay, or BHIM</span>
                </div>
              </div>

              {/* Action Bar for Mobile UPI Deep Link & Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DCCB] bg-[#FAF7F2] px-4 py-3">
                {quote?.upiUri ? (
                  <a
                    href={quote.upiUri}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#002E6E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#001F4D]"
                  >
                    <span>Open UPI App (₹{displayAmountFormatted})</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={quoteLoading}
                  onClick={fetchDynamicQuote}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E6DCCB] bg-white px-3 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#F3EDE3] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${quoteLoading ? 'animate-spin' : ''}`} />
                  <span>Regenerate QR</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-md border border-[#E6DCCB] bg-[#FAF7F2] p-4 text-center">
              <img
                src={originalQrSrc}
                alt="Original uploaded Paytm UPI QR code for Vibitha Sri Yazhine E"
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[380px] w-full rounded object-contain"
              />
              <p className="mt-3 text-xs leading-relaxed text-[#513426]">
                Original uploaded Paytm merchant QR for <strong>{activeMerchant}</strong> (
                <span className="font-mono">{activeUpiId}</span>). When using this static copy,
                please enter exactly <strong>₹{displayAmountFormatted}</strong> manually.
              </p>
            </div>
          )}

          <dl className="mt-5 space-y-2 border-t border-[#E6DCCB] pt-4 text-xs text-[#513426]">
            <div className="flex justify-between">
              <dt>Product Subtotal</dt>
              <dd className="tabular-nums">{formatInr(displaySubtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery Charge</dt>
              <dd className="tabular-nums">{formatInr(displayDelivery)}</dd>
            </div>
            <div className="flex justify-between font-semibold text-[#241610]">
              <dt>Final Total</dt>
              <dd className="tabular-nums">{formatInr(displayGrandTotal)}</dd>
            </div>
          </dl>
        </section>

        {/* Proof Submission Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col rounded-md border border-[#E6DCCB] bg-white p-6 lg:col-span-6"
        >
          <h2 className="font-display text-2xl font-semibold text-[#241610]">
            Submit Payment Proof
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#6D4735]">
            Your order is saved with payment status{' '}
            <strong className="text-[#241610]">Pending Verification</strong>. It is never
            marked paid automatically until the owner checks your UTR and payment screenshot.
          </p>

          {submitError && (
            <div className="mt-4 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
              {submitError}
            </div>
          )}

          <div className="mt-5">
            <label className="block text-xs font-medium text-[#513426]">
              UTR / UPI Transaction Reference Number *
              <input
                required
                type="text"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g. 435612987451"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-white px-3.5 font-mono text-sm text-[#241610] placeholder:font-sans placeholder:text-[#8E6C59] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-5">
            <span className="block text-xs font-medium text-[#513426]">
              Payment Screenshot / Proof (JPG, PNG, WebP · max 5 MB) *
            </span>
            <label className="mt-1.5 flex min-h-[180px] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#C8B89D] bg-[#FAF7F2] px-4 py-6 text-center transition-colors hover:border-[#B08A4E]">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              {proofPreview ? (
                <div className="flex flex-col items-center">
                  <img
                    src={proofPreview}
                    alt="Selected payment proof preview"
                    className="max-h-40 rounded border border-[#E6DCCB] object-contain"
                  />
                  <span className="mt-2 text-xs font-medium text-[#241610]">
                    {proofFile?.name} (Click to replace)
                  </span>
                </div>
              ) : (
                <>
                  <ImageUp className="h-7 w-7 text-[#95713B]" strokeWidth={1.6} />
                  <span className="mt-2 text-sm font-medium text-[#241610]">
                    Upload payment screenshot
                  </span>
                  <span className="mt-1 text-xs text-[#6D4735]">
                    Stored securely for owner verification only
                  </span>
                </>
              )}
            </label>
          </div>

          <div className="mt-5 space-y-1 rounded border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 py-3 text-xs text-[#513426]">
            {quote?.paymentReference && (
              <div className="flex justify-between gap-2">
                <span>Order Payment Ref</span>
                <strong className="font-mono text-[#241610]">{quote.paymentReference}</strong>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span>Exact Order Amount</span>
              <strong className="font-mono tabular-nums text-[#241610]">
                ₹{displayAmountFormatted}
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span>Status on Submission</span>
              <strong className="text-[#95713B]">Pending Verification</strong>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || quoteLoading}
            className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[#241610] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#3A241A] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting Payment Proof...</span>
              </>
            ) : (
              <span>Submit Payment Proof</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
