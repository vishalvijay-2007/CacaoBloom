import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  RefreshCw,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { OrderRecord, PaymentStatus } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';
import { OrderProofViewer } from '../components/OrderProofViewer.tsx';

interface PaymentVerificationPageProps {
  realtimeVersion: number;
  onCountsChanged?: () => void;
}

const FILTER_TABS: Array<{ id: PaymentStatus | 'all'; label: string }> = [
  { id: 'Pending Verification', label: 'Pending Verification' },
  { id: 'Verified', label: 'Verified' },
  { id: 'Rejected', label: 'Rejected' },
  { id: 'all', label: 'All Payments' },
];

export function PaymentVerificationPage({
  realtimeVersion,
  onCountsChanged,
}: PaymentVerificationPageProps) {
  const [filter, setFilter] = useState<PaymentStatus | 'all'>('Pending Verification');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [copiedUtrId, setCopiedUtrId] = useState<string | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [zoomOrder, setZoomOrder] = useState<OrderRecord | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [feedback, setFeedback] = useState<{ orderId: string; text: string; ok: boolean } | null>(
    null
  );

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (filter !== 'all') params.set('paymentStatus', filter);
      params.set('sort', 'newest');
      const res = await adminFetch<{ orders: OrderRecord[] }>(
        `/api/admin/orders?${params.toString()}`
      );
      setOrders(res.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load payment records.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments, realtimeVersion]);

  const handleCopyUtr = async (orderId: string, utr: string) => {
    try {
      await navigator.clipboard.writeText(utr);
      setCopiedUtrId(orderId);
      window.setTimeout(() => setCopiedUtrId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openZoom = (order: OrderRecord) => {
    setZoomLevel(1);
    setZoomOrder(order);
  };

  const handleDecision = async (orderId: string, action: 'verify' | 'reject') => {
    const reason = (reasons[orderId] || '').trim();
    if (action === 'reject' && !reason) {
      setFeedback({
        orderId,
        text: 'Please enter a rejection reason before rejecting this payment.',
        ok: false,
      });
      return;
    }
    try {
      setBusyOrderId(orderId);
      setFeedback(null);
      await adminFetch<{ order: OrderRecord }>(
        `/api/admin/orders/${encodeURIComponent(orderId)}/verify-payment`,
        {
          method: 'POST',
          body: JSON.stringify({ action, reason }),
        }
      );
      setFeedback({
        orderId,
        text:
          action === 'verify'
            ? `Order ${orderId} payment approved. Recorded in Admin Notification Center.`
            : `Order ${orderId} payment rejected. Recorded in Admin Notification Center.`,
        ok: true,
      });
      setReasons((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      await loadPayments();
      onCountsChanged?.();
    } catch (err) {
      setFeedback({
        orderId,
        text: err instanceof Error ? err.message : 'Could not update payment status.',
        ok: false,
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Payment Verification
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Inspect every customer payment screenshot, copy UTR references, and approve or reject
            manually. All notifications stay strictly inside this private Admin Website.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPayments}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.id
                ? 'border-[#241610] bg-[#241610] text-[#FAF7F2]'
                : 'border-[#E2DAD0] bg-white text-[#513426] hover:bg-[#FAF7F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-md border px-4 py-3 text-xs ${
            feedback.ok
              ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#166534]'
              : 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-96 animate-pulse rounded-md bg-[#EAE4DC]" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-md border border-[#E2DAD0] bg-white p-12 text-center text-sm text-[#6D4735]">
          {filter === 'Pending Verification'
            ? 'All customer UPI payments have been reviewed.'
            : 'No payments found for this filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {orders.map((order) => {
            const isBusy = busyOrderId === order.orderId;
            const historyOpen = Boolean(expandedHistory[order.orderId]);
            const paymentHistory = order.history.filter((h) => h.type === 'payment');
            return (
              <div
                key={order.orderId}
                className="flex flex-col rounded-md border border-[#E2DAD0] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFEAE3] pb-3.5">
                  <div>
                    <div className="font-mono text-xs text-[#6D4735]">{order.orderId}</div>
                    <h2 className="mt-0.5 font-display text-xl font-semibold text-[#241610]">
                      {order.customerName}
                    </h2>
                    <div className="text-xs text-[#6D4735]">
                      {order.email} · {order.mobile}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8E6C59]">
                      Submitted{' '}
                      {new Date(order.updatedAt || order.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-semibold tabular-nums text-[#241610]">
                      {formatInr(order.grandTotalInr)}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        order.payment.status === 'Verified'
                          ? 'text-[#166534]'
                          : order.payment.status === 'Rejected'
                          ? 'text-[#991B1B]'
                          : 'text-[#92400E]'
                      }`}
                    >
                      {order.payment.status}
                    </div>
                  </div>
                </div>

                {/* Ordered Items Summary */}
                <ul className="mt-3 space-y-1 text-xs text-[#3A241A]">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        <strong>{item.name}</strong> ({item.chocolateType}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums text-[#6D4735]">
                        {formatInr(item.lineTotalInr)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* UTR with Copy button */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded bg-[#FAF7F2] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[#6D4735]">UTR: </span>
                    <strong className="font-mono text-[#241610] break-all">
                      {order.payment.utrNumber}
                    </strong>
                    {order.payment.paymentReference && (
                      <div className="font-mono text-[11px] text-[#6D4735]">
                        QR Ref: {order.payment.paymentReference}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyUtr(order.orderId, order.payment.utrNumber)}
                    className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded border border-[#E2DAD0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#241610] hover:bg-[#EFEAE3] cursor-pointer"
                  >
                    {copiedUtrId === order.orderId ? (
                      <>
                        <Check className="h-3 w-3 text-[#166534]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy UTR</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 text-[11px] text-[#513426]">{order.amountInWords}</p>

                {/* Proof Screenshot with Zoom button */}
                <div className="mt-3">
                  <OrderProofViewer
                    proofUrl={order.payment.proofUrl}
                    className="h-56 w-full rounded border border-[#E2DAD0] bg-[#FAF7F2] object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => openZoom(order)}
                    className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#241610] hover:bg-[#EFEAE3] cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>Zoom & Inspect Screenshot</span>
                  </button>
                </div>

                {order.payment.rejectionReason && (
                  <p className="mt-3 rounded border border-[#DC2626]/25 bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                    Rejection reason: {order.payment.rejectionReason}
                  </p>
                )}

                {order.payment.status === 'Pending Verification' && (
                  <div className="mt-4 space-y-2.5 border-t border-[#EFEAE3] pt-4">
                    <input
                      type="text"
                      value={reasons[order.orderId] || ''}
                      onChange={(e) =>
                        setReasons((prev) => ({ ...prev, [order.orderId]: e.target.value }))
                      }
                      placeholder="Rejection reason (required if rejecting payment)"
                      className="min-h-[38px] w-full rounded-md border border-[#E2DAD0] px-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(order.orderId, 'verify')}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#166534] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>Approve Payment</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(order.orderId, 'reject')}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#991B1B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject Payment</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Collapsible Verification History */}
                <div className="mt-4 border-t border-[#EFEAE3] pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedHistory((prev) => ({
                        ...prev,
                        [order.orderId]: !prev[order.orderId],
                      }))
                    }
                    className="flex w-full items-center justify-between text-xs font-medium text-[#513426] hover:text-[#241610] cursor-pointer"
                  >
                    <span>Verification History ({paymentHistory.length})</span>
                    {historyOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {historyOpen && (
                    <ul className="mt-2 space-y-2 text-[11px]">
                      {paymentHistory
                        .slice()
                        .reverse()
                        .map((h, idx) => (
                          <li key={idx} className="rounded bg-[#FAF7F2] px-3 py-2">
                            <div className="flex justify-between gap-2">
                              <strong className="text-[#241610]">{h.status}</strong>
                              <span className="font-mono text-[#8E6C59]">
                                {new Date(h.timestamp).toLocaleString('en-IN', {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[#6D4735]">
                              {h.note} ({h.changedBy})
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Zoom & Inspect Modal */}
      {zoomOrder && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#1B100B]/90 p-4 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FAF7F2]">
            <div>
              <span className="font-mono text-[#C8A56B]">{zoomOrder.orderId}</span> ·{' '}
              <strong>{zoomOrder.customerName}</strong> · UTR:{' '}
              <span className="font-mono">{zoomOrder.payment.utrNumber}</span> ·{' '}
              <span className="font-mono font-semibold">
                {formatInr(zoomOrder.grandTotalInr)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E6DCCB]/30 hover:bg-white/10 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="w-12 text-center font-mono tabular-nums">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E6DCCB]/30 hover:bg-white/10 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                className="rounded border border-[#E6DCCB]/30 px-2.5 py-1 hover:bg-white/10 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setZoomOrder(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E6DCCB]/30 hover:bg-white/10 cursor-pointer"
                aria-label="Close zoom preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto rounded-md bg-black/40 p-4 text-center">
            <div
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'top center',
              }}
              className="inline-block transition-transform"
            >
              <OrderProofViewer
                proofUrl={zoomOrder.payment.proofUrl}
                className="max-h-[75vh] max-w-full rounded object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
