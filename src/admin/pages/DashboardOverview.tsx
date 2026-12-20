import { useCallback, useEffect, useState } from 'react';
import { Bell, Inbox, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr } from '../../shared/currency.ts';
import type { DashboardStats } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';
import type { AdminSection } from '../components/AdminSidebar.tsx';

interface DashboardOverviewProps {
  onNavigate: (section: AdminSection) => void;
  realtimeVersion: number;
}

export function DashboardOverview({ onNavigate, realtimeVersion }: DashboardOverviewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminFetch<DashboardStats>('/api/admin/dashboard');
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, realtimeVersion]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-md bg-[#EAE4DC]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-md bg-[#EAE4DC]" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-5 text-sm text-[#991B1B]">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const primaryKpis = [
    { label: 'Total Orders Received', value: stats.totalOrders.toLocaleString('en-IN') },
    { label: 'Total Paid Orders', value: stats.totalPaidOrders.toLocaleString('en-IN') },
    {
      label: 'Pending Verification',
      value: stats.pendingPaymentVerification.toLocaleString('en-IN'),
    },
    { label: 'Total Customers', value: stats.totalCustomers.toLocaleString('en-IN') },
    { label: 'Total Sales Revenue', value: formatInr(stats.verifiedRevenueInr) },
  ];

  const workflowKpis = [
    { label: 'New Orders', value: stats.newOrders },
    { label: 'Payment Pending', value: stats.paymentPendingOrders },
    { label: 'Payment Verified', value: stats.paymentVerifiedOrders },
    { label: 'Preparing Chocolate', value: stats.preparingOrders },
    { label: 'Order Ready', value: stats.readyOrders },
    { label: 'Delivered', value: stats.deliveredOrders },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Owner Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Live overview of orders, payments, sales revenue, customers, and Contact Us messages.
            All notifications stay inside this private Admin Website only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-2 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-2 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 text-[#95713B]" />
            <span>Notifications ({stats.unreadNotifications})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="min-h-[40px] rounded-md bg-[#241610] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
          >
            All Orders
          </button>
        </div>
      </div>

      {/* Live Action Alerts */}
      {(stats.pendingPaymentVerification > 0 ||
        stats.unreadMessages > 0 ||
        stats.pendingCancellations > 0) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.pendingPaymentVerification > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="flex items-center gap-3 rounded-md border border-[#C8A56B]/50 bg-[#FFFDF7] px-4 py-3.5 text-left hover:bg-[#FAF4E4] cursor-pointer"
            >
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#95713B]" />
              <div>
                <div className="text-xs font-semibold text-[#241610]">
                  {stats.pendingPaymentVerification} payment proof
                  {stats.pendingPaymentVerification === 1 ? '' : 's'} to verify
                </div>
                <div className="text-[11px] text-[#6D4735]">Open Payment Verification</div>
              </div>
            </button>
          )}
          {stats.unreadMessages > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="flex items-center gap-3 rounded-md border border-[#C8A56B]/50 bg-[#FFFDF7] px-4 py-3.5 text-left hover:bg-[#FAF4E4] cursor-pointer"
            >
              <Inbox className="h-5 w-5 shrink-0 text-[#95713B]" />
              <div>
                <div className="text-xs font-semibold text-[#241610]">
                  {stats.unreadMessages} unread Contact Us message
                  {stats.unreadMessages === 1 ? '' : 's'}
                </div>
                <div className="text-[11px] text-[#6D4735]">Open Contact Inbox</div>
              </div>
            </button>
          )}
          {stats.pendingCancellations > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="flex items-center gap-3 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3.5 text-left hover:bg-[#FEE2E2] cursor-pointer"
            >
              <Bell className="h-5 w-5 shrink-0 text-[#991B1B]" />
              <div>
                <div className="text-xs font-semibold text-[#991B1B]">
                  {stats.pendingCancellations} cancellation request
                  {stats.pendingCancellations === 1 ? '' : 's'}
                </div>
                <div className="text-[11px] text-[#7F1D1D]">Review in All Orders</div>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {primaryKpis.map((kpi) => (
          <div key={kpi.label} className="rounded-md border border-[#E2DAD0] bg-white px-5 py-4">
            <div className="text-xs font-medium text-[#6D4735]">{kpi.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#241610]">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Order Status Breakdown */}
      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-[#241610]">
          Order Status Overview
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {workflowKpis.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate('orders')}
              className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3 text-left hover:border-[#C8A56B] cursor-pointer"
            >
              <div className="text-[11px] font-medium text-[#6D4735]">{item.label}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#241610]">
                {item.value}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Sales Chart & Best Sellers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-[#E2DAD0] bg-white p-5 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[#241610]">
            Verified Revenue (Last 14 Days)
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dailySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fontSize: 11, fill: '#6D4735' }}
                />
                <YAxis
                  tickFormatter={(v: number) => `₹${v}`}
                  tick={{ fontSize: 11, fill: '#6D4735' }}
                />
                <Tooltip
                  formatter={(value) => [formatInr(Number(value ?? 0)), 'Verified Revenue']}
                  contentStyle={{
                    borderColor: '#E2DAD0',
                    fontSize: '12px',
                    borderRadius: '6px',
                  }}
                />
                <Bar dataKey="revenueInr" fill="#241610" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-md border border-[#E2DAD0] bg-white p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[#241610]">
            Best-Selling Products
          </h2>
          {stats.bestSellingProducts.length === 0 ? (
            <p className="mt-6 text-sm text-[#6D4735]">
              Best-selling products will appear once customer orders arrive.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EFEAE3] text-sm">
              {stats.bestSellingProducts.map((p) => (
                <li key={p.productId} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-medium text-[#241610]">{p.name}</div>
                    <div className="text-xs text-[#6D4735] tabular-nums">
                      {p.unitsSold} pack{p.unitsSold === 1 ? '' : 's'} ordered
                    </div>
                  </div>
                  <div className="font-mono text-xs font-semibold tabular-nums text-[#241610]">
                    {formatInr(p.revenueInr)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Integration Status Summary */}
      <div className="grid grid-cols-1 gap-4 border-t border-[#E2DAD0] pt-6 sm:grid-cols-4 text-xs">
        <div className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3">
          <div className="text-[#6D4735]">Database</div>
          <div className="mt-1 font-semibold text-[#241610]">
            {stats.integrations.database === 'mongodb' ? 'MongoDB Atlas' : 'Local Persistent Store'}
          </div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3">
          <div className="text-[#6D4735]">Notification Mode</div>
          <div className="mt-1 font-semibold text-[#166534]">Admin Website Only</div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3">
          <div className="text-[#6D4735]">External Messaging</div>
          <div className="mt-1 font-semibold text-[#241610]">
            Email, SMS & WhatsApp Disabled
          </div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3">
          <div className="text-[#6D4735]">Proof Storage</div>
          <div className="mt-1 font-semibold text-[#241610]">
            {stats.integrations.storage === 'cloudinary_configured'
              ? 'Cloudinary Private'
              : 'Secure Local Disk'}
          </div>
        </div>
      </div>

      {/* Recent Orders & Latest Payment Submissions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-[#E2DAD0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EFEAE3] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#241610]">
              Recent Customer Orders
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-medium text-[#6D4735] underline hover:text-[#241610] cursor-pointer"
            >
              View all
            </button>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#6D4735]">
              No orders have been submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EFEAE3] bg-[#FAF7F2] text-xs text-[#6D4735]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Order ID</th>
                    <th className="px-5 py-2.5 font-medium">Customer</th>
                    <th className="px-5 py-2.5 font-medium">Payment</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE3]">
                  {stats.recentOrders.map((order) => (
                    <tr key={order.orderId} className="hover:bg-[#FAF7F2]/60">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-[#241610]">
                        {order.orderId}
                      </td>
                      <td className="px-5 py-3 text-[#241610]">{order.customerName}</td>
                      <td className="px-5 py-3 text-xs text-[#513426]">{order.payment.status}</td>
                      <td className="px-5 py-3 text-xs text-[#513426]">{order.orderStatus}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#241610]">
                        {formatInr(order.grandTotalInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-md border border-[#E2DAD0] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EFEAE3] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#241610]">
              Latest Payment Submissions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-[#6D4735] underline hover:text-[#241610] cursor-pointer"
            >
              Verify
            </button>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#6D4735]">
              Payment submissions will appear here after checkout.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFEAE3]">
              {stats.recentOrders.slice(0, 6).map((order) => (
                <li
                  key={`pay-${order.orderId}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#241610]">
                      {order.customerName} · <span className="font-mono">{order.orderId}</span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-[#6D4735]">
                      UTR: {order.payment.utrNumber}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono font-semibold tabular-nums text-[#241610]">
                      {formatInr(order.grandTotalInr)}
                    </div>
                    <div className="text-[11px] text-[#95713B]">{order.payment.status}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
