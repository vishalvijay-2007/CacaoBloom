import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { OrderRecord, OrderStatus, PaymentStatus } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';
import { OrderProofViewer } from '../components/OrderProofViewer.tsx';

const ORDER_STATUSES: OrderStatus[] = [
  'New Order',
  'Payment Pending',
  'Payment Verified',
  'Preparing Chocolate',
  'Order Ready',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending Verification',
  'Verified',
  'Rejected',
  'Refunded',
];

interface OrdersManagerProps {
  realtimeVersion: number;
  initialOrderId?: string | null;
  onClearFocus?: () => void;
  onCountsChanged?: () => void;
}

export function OrdersManager({
  realtimeVersion,
  initialOrderId,
  onClearFocus,
  onCountsChanged,
}: OrdersManagerProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [selected, setSelected] = useState<OrderRecord | null>(null);

  const [rejectReason, setRejectReason] = useState('');
  const [newStatus, setNewStatus] = useState<OrderStatus>('Preparing Chocolate');
  const [statusNote, setStatusNote] = useState('');
  const [cancelNote, setCancelNote] = useState('');

  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (paymentFilter !== 'all') params.set('paymentStatus', paymentFilter);
      params.set('sort', sortBy);
      const res = await adminFetch<{ orders: OrderRecord[] }>(
        `/api/admin/orders?${params.toString()}`
      );
      const list = res.orders || [];
      setOrders(list);
      setSelected((prev) =>
        prev ? list.find((o) => o.orderId === prev.orderId) || prev : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter, sortBy]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, realtimeVersion]);

  const openOrder = useCallback((order: OrderRecord) => {
    setSelected(order);
    setNewStatus(order.orderStatus);
    setRejectReason('');
    setStatusNote('');
    setCancelNote('');
    setActionMessage(null);
  }, []);

  useEffect(() => {
    if (!initialOrderId || orders.length === 0) return;
    const match = orders.find((o) => o.orderId === initialOrderId);
    if (match) {
      openOrder(match);
      onClearFocus?.();
    }
  }, [initialOrderId, orders, openOrder, onClearFocus]);

  const applyUpdatedOrder = (order: OrderRecord, message: string) => {
    setSelected(order);
    setNewStatus(order.orderStatus);
    setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? order : o)));
    setActionMessage(message);
    onCountsChanged?.();
  };

  const handlePaymentAction = async (action: 'verify' | 'reject' | 'refund') => {
    if (!selected) return;
    if (action === 'reject' && !rejectReason.trim()) {
      setActionMessage('Please enter a reason before rejecting payment.');
      return;
    }
    try {
      setActionBusy(true);
      setActionMessage(null);
      const res = await adminFetch<{
        order: OrderRecord;
        notificationResult: { summary: string };
      }>(`/api/admin/orders/${encodeURIComponent(selected.orderId)}/verify-payment`, {
        method: 'POST',
        body: JSON.stringify({ action, reason: rejectReason.trim() }),
      });
      applyUpdatedOrder(
        res.order,
        `Payment updated to ${res.order.payment.status}. Recorded inside Admin Notification Center.`
      );
      setRejectReason('');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to update payment.');
    } finally {
      setActionBusy(false);
    }
  };



  const handleStatusUpdate = async () => {
    if (!selected) return;
    try {
      setActionBusy(true);
      setActionMessage(null);
      const res = await adminFetch<{
        order: OrderRecord;
      }>(`/api/admin/orders/${encodeURIComponent(selected.orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus: newStatus, note: statusNote.trim() }),
      });
      applyUpdatedOrder(
        res.order,
        `Status updated to ${res.order.orderStatus}.`
      );
      setStatusNote('');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleResolveCancel = async (decision: 'approve' | 'decline') => {
    if (!selected) return;
    try {
      setActionBusy(true);
      setActionMessage(null);
      const res = await adminFetch<{
        order: OrderRecord;
      }>(`/api/admin/orders/${encodeURIComponent(selected.orderId)}/resolve-cancel`, {
        method: 'POST',
        body: JSON.stringify({ decision, note: cancelNote.trim() }),
      });
      applyUpdatedOrder(
        res.order,
        `Cancellation request ${decision}d.`
      );
      setCancelNote('');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to resolve cancellation.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            All Orders
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Complete customer details, ordered items, payment proofs, UTR references, and internal
            order status updates. All notifications remain inside this private Admin Website.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters & Sorting */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6D4735]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, mobile, email, or UTR..."
            className="min-h-[40px] w-full rounded-md border border-[#E2DAD0] bg-white pr-3 pl-9 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="min-h-[40px] rounded-md border border-[#E2DAD0] bg-white px-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
          >
            <option value="all">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[40px] rounded-md border border-[#E2DAD0] bg-white px-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
          >
            <option value="all">All Order Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'newest' | 'oldest' | 'highest' | 'lowest')
            }
            className="min-h-[40px] rounded-md border border-[#E2DAD0] bg-white px-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="highest">Sort: Highest Total</option>
            <option value="lowest">Sort: Lowest Total</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="rounded-md border border-[#E2DAD0] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#6D4735]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#6D4735]">
            No orders found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EFEAE3] bg-[#FAF7F2] text-xs text-[#6D4735]">
                <tr>
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Date & Time</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">UTR</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE3]">
                {orders.map((order) => (
                  <tr key={order.orderId} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#241610]">
                      <div>{order.orderId}</div>
                      {order.cancellationRequest?.status === 'Pending' && (
                        <span className="mt-0.5 inline-block text-[10px] font-sans font-semibold text-[#991B1B]">
                          Cancellation Requested
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#6D4735]">
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#241610]">{order.customerName}</div>
                      <div className="text-xs text-[#6D4735]">{order.mobile}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#513426]">
                      {order.payment.utrNumber}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#241610]">
                      {order.payment.status}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#513426]">
                      {order.orderStatus}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#241610]">
                      {formatInr(order.grandTotalInr)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(order)}
                        className="rounded border border-[#E2DAD0] px-3 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail & Workflow Slide-Over */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#1B100B]/50">
          <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EFEAE3] pb-4">
              <div>
                <div className="font-mono text-xs text-[#6D4735]">
                  {selected.orderId} ·{' '}
                  {new Date(selected.createdAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </div>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#241610]">
                  {selected.customerName}
                </h2>
                <p className="text-xs text-[#6D4735]">
                  {selected.email} · {selected.mobile}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-9 w-9 items-center justify-center rounded hover:bg-[#FAF7F2] cursor-pointer"
                aria-label="Close order details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {actionMessage && (
              <div className="mt-4 rounded border border-[#C8A56B]/50 bg-[#FFFDF6] p-3 text-xs text-[#241610]">
                {actionMessage}
              </div>
            )}

            <div className="mt-5 space-y-6 text-sm">
              {/* Cancellation Request Banner */}
              {selected.cancellationRequest && (
                <section className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#991B1B]">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      Cancellation Request ({selected.cancellationRequest.status})
                    </span>
                  </div>
                  <p className="mt-1 text-[#7F1D1D]">
                    Reason: {selected.cancellationRequest.reason}
                  </p>
                  {selected.cancellationRequest.status === 'Pending' && (
                    <div className="mt-3 space-y-2">
                      <input
                        type="text"
                        value={cancelNote}
                        onChange={(e) => setCancelNote(e.target.value)}
                        placeholder="Optional response note for customer"
                        className="min-h-[36px] w-full rounded border border-[#DC2626]/30 bg-white px-3 text-xs text-[#241610]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleResolveCancel('approve')}
                          className="rounded bg-[#991B1B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                        >
                          Approve Cancellation
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleResolveCancel('decline')}
                          className="rounded border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                        >
                          Decline Request
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}              <section className="rounded-md border border-[#C8A56B]/50 bg-[#FFFDF7] p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-[#241610]">Order Status</h3>
                  <span className="font-mono text-xs font-semibold text-[#95713B]">
                    Current: {selected.orderStatus}
                  </span>
                </div>
                <div className="flex flex-col gap-2 border-t border-[#EFEAE3] pt-3 sm:flex-row">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                    className="min-h-[38px] flex-1 rounded-md border border-[#E2DAD0] bg-white px-3 text-xs text-[#241610]"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleStatusUpdate}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-4 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                  >
                    <span>Update Status</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional customer note when changing status manually"
                  className="mt-2 min-h-[36px] w-full rounded-md border border-[#E2DAD0] bg-white px-3 text-xs text-[#241610]"
                />
              </section>

              {/* Complete Customer & Delivery Address */}
              <section className="border-t border-[#EFEAE3] pt-4">
                <h3 className="font-semibold text-[#241610]">
                  Customer & Complete Delivery Address
                </h3>
                <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 rounded-md bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#6D4735]">Full Name</dt>
                    <dd className="font-medium text-[#241610]">{selected.customerName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">Mobile Number</dt>
                    <dd className="font-mono font-medium text-[#241610]">{selected.mobile}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#6D4735]">Email Address</dt>
                    <dd className="font-mono text-[#241610] break-all">{selected.email}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">House / Flat</dt>
                    <dd className="text-[#241610]">{selected.address.houseNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">Street</dt>
                    <dd className="text-[#241610]">{selected.address.streetName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">Area</dt>
                    <dd className="text-[#241610]">{selected.address.area}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">City</dt>
                    <dd className="text-[#241610]">{selected.address.city}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">District</dt>
                    <dd className="text-[#241610]">{selected.address.district}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6D4735]">State & PIN Code</dt>
                    <dd className="font-mono text-[#241610]">
                      {selected.address.state} – {selected.address.pinCode}
                    </dd>
                  </div>
                  {selected.address.deliveryInstructions && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#6D4735]">Instructions</dt>
                      <dd className="text-[#241610]">
                        {selected.address.deliveryInstructions}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              {/* Items & Totals */}
              <section className="border-t border-[#EFEAE3] pt-4">
                <h3 className="font-semibold text-[#241610]">Ordered Chocolates</h3>
                <ul className="mt-2 divide-y divide-[#EFEAE3]">
                  {selected.items.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                      <div className="flex items-center gap-3">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-11 w-11 shrink-0 rounded border border-[#E2DAD0] object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#E2DAD0] bg-[#FAF7F2] font-display text-xs font-semibold text-[#6D4735]">
                            CB
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-[#241610]">{item.name}</div>
                          <div className="text-[#6D4735]">
                            {item.chocolateType} · {item.quantity} × {formatInr(item.unitPriceInr)}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-[#241610]">
                        {formatInr(item.lineTotalInr)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1 border-t border-[#EFEAE3] pt-2 text-xs">
                  <div className="flex justify-between text-[#6D4735]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatInr(selected.subtotalInr)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6D4735]">
                    <span>Delivery Charge</span>
                    <span className="font-mono tabular-nums">
                      {formatInr(selected.deliveryChargeInr)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#241610]">
                    <span>Final Amount</span>
                    <span className="font-mono tabular-nums">
                      {formatInr(selected.grandTotalInr)}
                    </span>
                  </div>
                  <p className="pt-1 text-[#513426]">{selected.amountInWords}</p>
                </div>
              </section>

              {/* Order Status Timestamps */}
              {selected.dispatch && (selected.dispatch.readyAt || selected.dispatch.deliveredAt) && (
                <section className="border-t border-[#EFEAE3] pt-4 text-xs">
                  <h3 className="font-semibold text-[#241610]">Order Milestones</h3>
                  <div className="mt-2 space-y-1 rounded bg-[#FAF7F2] p-3 text-[#513426]">
                    {selected.dispatch.readyAt && (
                      <div>
                        <strong>Marked Ready:</strong>{' '}
                        {new Date(selected.dispatch.readyAt).toLocaleString('en-IN')}
                      </div>
                    )}
                    {selected.dispatch.deliveredAt && (
                      <div>
                        <strong>Delivered At:</strong>{' '}
                        {new Date(selected.dispatch.deliveredAt).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Payment Proof Verification */}
              <section className="border-t border-[#EFEAE3] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#241610]">
                    UPI Payment Verification
                  </h3>
                  <span className="text-xs font-semibold text-[#95713B]">
                    {selected.payment.status}
                  </span>
                </div>
                <div className="mt-1 space-y-0.5 font-mono text-xs text-[#6D4735]">
                  <div>UTR: {selected.payment.utrNumber}</div>
                  {selected.payment.paymentReference && (
                    <div>QR Ref: {selected.payment.paymentReference}</div>
                  )}
                  {typeof selected.payment.expectedAmountInr === 'number' && (
                    <div>Expected Amount: {formatInr(selected.payment.expectedAmountInr)}</div>
                  )}
                </div>
                <div className="mt-3">
                  <OrderProofViewer proofUrl={selected.payment.proofUrl} />
                </div>

                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason (required when rejecting payment)"
                    className="min-h-[38px] w-full rounded-md border border-[#E2DAD0] px-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handlePaymentAction('verify')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#166534] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve Payment</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handlePaymentAction('reject')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#991B1B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject Payment</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handlePaymentAction('refund')}
                      className="min-h-[38px] rounded-md border border-[#E2DAD0] px-4 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                  </div>
                </div>
              </section>

              {/* Audit History */}
              <section className="border-t border-[#EFEAE3] pt-4">
                <h3 className="font-semibold text-[#241610]">Order Status History</h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {selected.history
                    .slice()
                    .reverse()
                    .map((h, idx) => (
                      <li key={idx} className="border-b border-[#F3EDE3] pb-2">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-[#241610]">{h.status}</span>
                          <span className="font-mono text-[#8E6C59]">
                            {new Date(h.timestamp).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="text-[#6D4735]">
                          {h.note} ({h.changedBy})
                        </div>
                      </li>
                    ))}
                </ul>
              </section>

              {/* Internal Notification Policy */}
              <section className="border-t border-[#EFEAE3] pt-4 pb-6">
                <h3 className="font-semibold text-[#241610]">
                  Notification Policy
                </h3>
                <p className="mt-1 text-xs text-[#6D4735]">
                  External Email, SMS, and WhatsApp notifications are disabled. All updates for
                  this order are recorded inside the private Admin Website only.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
