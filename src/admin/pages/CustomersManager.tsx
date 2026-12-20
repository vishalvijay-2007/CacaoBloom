import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, Search } from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { CustomerRecord } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';

interface EnrichedCustomer extends CustomerRecord {
  orders: Array<{
    orderId: string;
    grandTotalInr: number;
    paymentStatus: string;
    orderStatus: string;
    createdAt: string;
  }>;
}

interface CustomersManagerProps {
  realtimeVersion: number;
  onOpenOrder?: (orderId: string) => void;
}

export function CustomersManager({ realtimeVersion, onOpenOrder }: CustomersManagerProps) {
  const [customers, setCustomers] = useState<EnrichedCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminFetch<{ customers: EnrichedCustomer[] }>('/api/admin/customers');
      setCustomers(res.customers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, realtimeVersion]);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.email.toLowerCase().includes(query) ||
          c.mobile.toLowerCase().includes(query)
      )
    : customers;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Customer Management
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Private directory of customers with addresses, order history, and verified purchase
            totals.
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

      <label className="relative flex max-w-md items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6D4735]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name, email, or phone..."
          className="min-h-[40px] w-full rounded-md border border-[#E2DAD0] bg-white pr-3 pl-9 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
        />
      </label>

      {error && (
        <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-[#6D4735]">Loading customers...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-[#E2DAD0] bg-white p-12 text-center text-sm text-[#6D4735]">
          {customers.length === 0
            ? 'Customer profiles will appear here automatically after the first order is placed.'
            : 'No customers match your search.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => (
            <div key={c.id} className="rounded-md border border-[#E2DAD0] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE3] pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#241610]">
                    {c.name}
                  </h2>
                  <p className="text-xs text-[#6D4735]">
                    {c.email} · {c.mobile}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-xs text-[#6D4735]">
                    {c.totalOrders} order{c.totalOrders === 1 ? '' : 's'}
                  </div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#166534]">
                    {formatInr(c.totalSpentVerifiedInr)} verified
                  </div>
                </div>
              </div>

              {c.addresses[0] && (
                <p className="mt-3 text-xs text-[#513426]">
                  <strong>Delivery Address:</strong> {c.addresses[0].houseNumber},{' '}
                  {c.addresses[0].streetName}, {c.addresses[0].area}, {c.addresses[0].city},{' '}
                  {c.addresses[0].district}, {c.addresses[0].state} – {c.addresses[0].pinCode}
                </p>
              )}

              {c.orders.length > 0 && (
                <div className="mt-4 overflow-x-auto border-t border-[#F3EDE3] pt-3">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[11px] font-medium text-[#6D4735]">
                        <th className="py-1.5 pr-3">Order ID</th>
                        <th className="py-1.5 pr-3">Date</th>
                        <th className="py-1.5 pr-3">Payment</th>
                        <th className="py-1.5 pr-3">Status</th>
                        <th className="py-1.5 pr-3 text-right">Total</th>
                        {onOpenOrder && <th className="py-1.5 text-right">Open</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FAF7F2]">
                      {c.orders.map((o) => (
                        <tr key={o.orderId}>
                          <td className="py-1.5 pr-3 font-mono text-[#241610]">{o.orderId}</td>
                          <td className="py-1.5 pr-3 font-mono text-[11px] text-[#6D4735]">
                            {new Date(o.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-1.5 pr-3 text-[#513426]">{o.paymentStatus}</td>
                          <td className="py-1.5 pr-3 text-[#513426]">{o.orderStatus}</td>
                          <td className="py-1.5 pr-3 text-right font-mono font-semibold tabular-nums text-[#241610]">
                            {formatInr(o.grandTotalInr)}
                          </td>
                          {onOpenOrder && (
                            <td className="py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => onOpenOrder(o.orderId)}
                                className="inline-flex items-center gap-1 font-medium text-[#95713B] hover:text-[#241610] cursor-pointer"
                              >
                                <span>Inspect</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
