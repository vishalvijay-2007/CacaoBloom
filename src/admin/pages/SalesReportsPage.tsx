import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr } from '../../shared/currency.ts';
import type { DashboardStats } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';

interface SalesReportsPageProps {
  realtimeVersion: number;
}

export function SalesReportsPage({ realtimeVersion }: SalesReportsPageProps) {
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
      setError(err instanceof Error ? err.message : 'Unable to load sales reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, realtimeVersion]);

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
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
        {error || 'Sales report data unavailable.'}
      </div>
    );
  }

  const chocolateSplit = [
    {
      name: 'Dark Chocolate',
      units: stats.darkChocolateUnits,
      revenueInr: stats.darkChocolateRevenueInr,
      color: '#241610',
    },
    {
      name: 'White Chocolate',
      units: stats.whiteChocolateUnits,
      revenueInr: stats.whiteChocolateRevenueInr,
      color: '#C8A56B',
    },
  ];

  const totalUnits = stats.darkChocolateUnits + stats.whiteChocolateUnits;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Sales & Product Reports
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Calculated directly from stored orders, payments, and product line items.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-md border border-[#E2DAD0] bg-white px-5 py-4">
          <div className="text-xs font-medium text-[#6D4735]">Total Orders</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#241610]">
            {stats.totalOrders.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-5 py-4">
          <div className="text-xs font-medium text-[#6D4735]">Verified Revenue</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#166534]">
            {formatInr(stats.verifiedRevenueInr)}
          </div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-5 py-4">
          <div className="text-xs font-medium text-[#6D4735]">Pending Payments</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#92400E]">
            {stats.pendingPaymentVerification.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-md border border-[#E2DAD0] bg-white px-5 py-4">
          <div className="text-xs font-medium text-[#6D4735]">Rejected Payments</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#991B1B]">
            {stats.rejectedPayments.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Dark vs White Chocolate Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-[#E2DAD0] bg-white p-5 lg:col-span-6">
          <h2 className="font-display text-lg font-semibold text-[#241610]">
            Dark vs. White Chocolate Sales
          </h2>
          <p className="mt-1 text-xs text-[#6D4735]">
            Total packs ordered (excluding cancelled or rejected orders).
          </p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chocolateSplit}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE3" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#241610' }} />
                <YAxis tickFormatter={(v: number) => `₹${v}`} tick={{ fontSize: 11, fill: '#6D4735' }} />
                <Tooltip
                  formatter={(value) => [formatInr(Number(value ?? 0)), 'Item Revenue']}
                  contentStyle={{ borderColor: '#E2DAD0', fontSize: '12px', borderRadius: '6px' }}
                />
                <Bar dataKey="revenueInr" radius={[4, 4, 0, 0]}>
                  {chocolateSplit.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EFEAE3] pt-4 text-xs">
            <div>
              <div className="font-medium text-[#6D4735]">Dark Chocolate</div>
              <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#241610]">
                {formatInr(stats.darkChocolateRevenueInr)}
              </div>
              <div className="text-[#6D4735] tabular-nums">
                {stats.darkChocolateUnits} packs (
                {totalUnits > 0 ? Math.round((stats.darkChocolateUnits / totalUnits) * 100) : 0}%)
              </div>
            </div>
            <div>
              <div className="font-medium text-[#6D4735]">White Chocolate</div>
              <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#95713B]">
                {formatInr(stats.whiteChocolateRevenueInr)}
              </div>
              <div className="text-[#6D4735] tabular-nums">
                {stats.whiteChocolateUnits} packs (
                {totalUnits > 0 ? Math.round((stats.whiteChocolateUnits / totalUnits) * 100) : 0}%)
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Sales */}
        <div className="rounded-md border border-[#E2DAD0] bg-white p-5 lg:col-span-6">
          <h2 className="font-display text-lg font-semibold text-[#241610]">
            Monthly Sales (Last 6 Months)
          </h2>
          <p className="mt-1 text-xs text-[#6D4735]">Verified revenue grouped by calendar month.</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6D4735' }} />
                <YAxis tickFormatter={(v: number) => `₹${v}`} tick={{ fontSize: 11, fill: '#6D4735' }} />
                <Tooltip
                  formatter={(value) => [formatInr(Number(value ?? 0)), 'Verified Revenue']}
                  contentStyle={{ borderColor: '#E2DAD0', fontSize: '12px', borderRadius: '6px' }}
                />
                <Bar dataKey="revenueInr" fill="#6D4735" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Daily Sales (Last 14 Days) */}
      <div className="rounded-md border border-[#E2DAD0] bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-[#241610]">
          Daily Sales (Last 14 Days)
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
              <YAxis tickFormatter={(v: number) => `₹${v}`} tick={{ fontSize: 11, fill: '#6D4735' }} />
              <Tooltip
                formatter={(value) => [formatInr(Number(value ?? 0)), 'Verified Revenue']}
                contentStyle={{ borderColor: '#E2DAD0', fontSize: '12px', borderRadius: '6px' }}
              />
              <Bar dataKey="revenueInr" fill="#241610" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Best-Selling Chocolates Table */}
      <div className="rounded-md border border-[#E2DAD0] bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-[#241610]">
          Best-Selling Chocolates
        </h2>
        {stats.bestSellingProducts.length === 0 ? (
          <p className="mt-4 text-sm text-[#6D4735]">
            Product sales rankings will appear once orders arrive.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DAD0] text-[11px] font-medium tracking-wider text-[#6D4735] uppercase">
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4 text-right">Dark Packs</th>
                  <th className="py-2.5 pr-4 text-right">White Packs</th>
                  <th className="py-2.5 pr-4 text-right">Total Packs</th>
                  <th className="py-2.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE3]">
                {stats.bestSellingProducts.map((p) => (
                  <tr key={p.productId}>
                    <td className="py-3 pr-4 font-medium text-[#241610]">{p.name}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#513426]">
                      {p.darkUnits}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#95713B]">
                      {p.whiteUnits}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums text-[#241610]">
                      {p.unitsSold}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold tabular-nums text-[#241610]">
                      {formatInr(p.revenueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
