import { CheckCircle2, Clock } from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { PublicOrderSummary } from '../../shared/types.ts';
import type { CustomerRoute } from '../components/Navbar.tsx';

interface OrderConfirmationPageProps {
  order: PublicOrderSummary | null;
  orderId: string;
  navigate: (next: CustomerRoute) => void;
}

export function OrderConfirmationPage({
  order,
  orderId,
  navigate,
}: OrderConfirmationPageProps) {

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#241610]">
          Order Reference: <span className="font-mono">{orderId}</span>
        </h1>
        <p className="mt-3 text-sm text-[#6D4735]">
          Your order has been registered securely.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-6 min-h-[44px] rounded-md bg-[#241610] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-md border border-[#E6DCCB] bg-white p-8">
        <div className="flex flex-col items-start gap-4 border-b border-[#E6DCCB] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#95713B]">
              <Clock className="h-4 w-4" />
              <span>Order Received · Payment Pending</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[#241610]">
              Thank you, {order.customerName}
            </h1>
            <p className="mt-1 text-sm text-[#513426]">
              Your payment screenshot has been submitted safely. We will begin preparing your
              chocolates once the owner verifies your UPI transfer.
            </p>
          </div>
          <div className="shrink-0 rounded border border-[#E6DCCB] bg-[#FAF7F2] px-4 py-2.5 text-left sm:text-right">
            <div className="text-[11px] font-medium tracking-wider text-[#6D4735] uppercase">
              Order ID
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#241610]">
              {order.orderId}
            </div>
          </div>
        </div>

        {/* Status Summary */}
        <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-[#6D4735]">Payment Status</dt>
            <dd className="mt-1 font-semibold text-[#95713B]">{order.paymentStatus}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6D4735]">Order Status</dt>
            <dd className="mt-1 font-semibold text-[#241610]">{order.orderStatus}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6D4735]">UTR Reference</dt>
            <dd className="mt-1 font-mono text-xs font-medium text-[#241610]">
              {order.utrNumber}
            </dd>
            {order.paymentReference && (
              <dd className="mt-0.5 font-mono text-[11px] text-[#6D4735]">
                QR Ref: {order.paymentReference}
              </dd>
            )}
          </div>
        </dl>

        {/* Purchased Items */}
        <div className="mt-8 border-t border-[#E6DCCB] pt-6">
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            Ordered Chocolates
          </h2>
          <ul className="mt-4 divide-y divide-[#F3EDE3]">
            {order.items.map((item, idx) => (
              <li
                key={`${item.productId}-${item.chocolateType}-${idx}`}
                className="flex items-start justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <div className="font-medium text-[#241610]">{item.name}</div>
                  <div className="text-xs text-[#6D4735]">
                    {item.chocolateType} · {item.piecesPerPack} pcs/pack · Qty {item.quantity} ×{' '}
                    {formatInr(item.unitPriceInr)}
                  </div>
                </div>
                <div className="font-semibold tabular-nums text-[#241610]">
                  {formatInr(item.lineTotalInr)}
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-[#E6DCCB] pt-4 text-sm">
            <div className="flex justify-between text-[#513426]">
              <dt>Product Subtotal</dt>
              <dd className="tabular-nums">{formatInr(order.subtotalInr)}</dd>
            </div>
            <div className="flex justify-between text-[#513426]">
              <dt>Delivery Charge</dt>
              <dd className="tabular-nums">{formatInr(order.deliveryChargeInr)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#E6DCCB] pt-3 text-base font-semibold text-[#241610]">
              <dt>Grand Total</dt>
              <dd className="tabular-nums">{formatInr(order.grandTotalInr)}</dd>
            </div>
          </dl>

          <p className="mt-4 rounded bg-[#F3EDE3] px-3.5 py-2.5 text-xs text-[#3A241A]">
            <strong>Amount in Words:</strong> {order.amountInWords}
          </p>
        </div>

        {/* Delivery Address */}
        <div className="mt-8 border-t border-[#E6DCCB] pt-6 text-sm">
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            Delivery Details
          </h2>
          <p className="mt-2 leading-relaxed text-[#513426]">
            {order.customerName} ({order.mobileMasked} · {order.emailMasked})
            <br />
            {order.address.houseNumber}, {order.address.streetName}, {order.address.area}
            <br />
            {order.address.city}, {order.address.district}, {order.address.state} –{' '}
            {order.address.pinCode}
            {order.address.deliveryInstructions && (
              <>
                <br />
                <span className="text-xs text-[#6D4735]">
                  Note: {order.address.deliveryInstructions}
                </span>
              </>
            )}
          </p>
        </div>

        {/* Confirmation Notice */}
        <div className="mt-6 flex items-start gap-2.5 rounded-md border border-[#15803D]/30 bg-[#F0FDF4] px-4 py-3 text-xs text-[#166534]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          <span>
            Your order has been received securely with Order ID {order.orderId}. Our team will
            verify your UPI payment proof inside our order portal before preparing your chocolates.
          </span>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="min-h-[44px] rounded-md bg-[#241610] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
