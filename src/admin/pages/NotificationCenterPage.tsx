import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  Inbox,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type {
  AdminNotificationCategory,
  AdminNotificationRecord,
} from '../../shared/types.ts';
import { adminFetch } from '../api.ts';
import type { AdminSection } from '../components/AdminSidebar.tsx';

interface NotificationCenterPageProps {
  realtimeVersion: number;
  onCountsChanged: () => void;
  onNavigateTarget: (target: AdminSection, opts?: { orderId?: string; messageId?: string }) => void;
}

const CATEGORIES: Array<{ id: AdminNotificationCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'payment', label: 'Payments' },
  { id: 'resubmission', label: 'Resubmissions' },
  { id: 'order', label: 'Orders' },
  { id: 'contact', label: 'Contact Us' },
  { id: 'cancellation', label: 'Cancellations' },
];

export function NotificationCenterPage({
  realtimeVersion,
  onCountsChanged,
  onNavigateTarget,
}: NotificationCenterPageProps) {
  const [items, setItems] = useState<AdminNotificationRecord[]>([]);
  const [category, setCategory] = useState<AdminNotificationCategory | 'all'>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (unreadOnly) params.set('unreadOnly', 'true');
      const res = await adminFetch<{ notifications: AdminNotificationRecord[] }>(
        `/api/admin/notifications/feed?${params.toString()}`
      );
      setItems(res.notifications || []);
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [category, unreadOnly, onCountsChanged]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed, realtimeVersion]);

  const toggleRead = async (item: AdminNotificationRecord) => {
    try {
      setBusyId(item.id);
      const res = await adminFetch<{ notification: AdminNotificationRecord }>(
        `/api/admin/notifications/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isRead: !item.isRead }),
        }
      );
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? res.notification : n))
      );
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update notification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true);
      await adminFetch('/api/admin/notifications/mark-all-read', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all notifications read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenItem = async (item: AdminNotificationRecord) => {
    if (!item.isRead) {
      try {
        await adminFetch(`/api/admin/notifications/${encodeURIComponent(item.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ isRead: true }),
        });
        onCountsChanged();
      } catch {
        // Proceed with navigation even if read toggle fails transiently
      }
    }
    if (item.category === 'contact') {
      onNavigateTarget('inbox', { messageId: item.messageId });
    } else if (item.category === 'payment' || item.category === 'resubmission') {
      onNavigateTarget('payments', { orderId: item.orderId });
    } else {
      onNavigateTarget('orders', { orderId: item.orderId });
    }
  };

  const getIcon = (cat: AdminNotificationCategory) => {
    if (cat === 'payment' || cat === 'resubmission') return ShieldCheck;
    if (cat === 'contact') return Inbox;
    if (cat === 'cancellation') return AlertTriangle;
    if (cat === 'order') return ShoppingBag;
    return Bell;
  };

  const getCategoryLabel = (cat: AdminNotificationCategory) => {
    switch (cat) {
      case 'payment':
        return 'Payment Proof';
      case 'resubmission':
        return 'Resubmitted Proof';
      case 'contact':
        return 'Contact Us';
      case 'cancellation':
        return 'Cancellation Request';
      case 'order':
        return 'Order Activity';
      default:
        return 'System';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Notification Center
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Every order, payment proof, approval, rejection, Contact Us message, and cancellation
            request appears exclusively here inside the private Admin Website. Email, SMS, and
            WhatsApp notifications are completely disabled.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll || items.every((i) => i.isRead)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark All Read</span>
          </button>
          <button
            type="button"
            onClick={loadFeed}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Category Filters & Unread Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[36px] rounded-md border px-3 py-1 text-xs font-medium cursor-pointer ${
                category === c.id
                  ? 'border-[#241610] bg-[#241610] text-[#FAF7F2]'
                  : 'border-[#E2DAD0] bg-white text-[#513426] hover:bg-[#FAF7F2]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#513426]">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="h-4 w-4 rounded border-[#C8B89D]"
          />
          <span>Unread only</span>
        </label>
      </div>

      {error && (
        <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="rounded-md border border-[#E2DAD0] bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#6D4735]">
            Loading notifications...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#6D4735]">
            <Bell className="mx-auto h-7 w-7 text-[#C8A56B]" strokeWidth={1.5} />
            <p className="mt-3">No notifications match this filter right now.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EFEAE3]">
            {items.map((item) => {
              const Icon = getIcon(item.category);
              return (
                <li
                  key={item.id}
                  className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                    item.isRead ? 'bg-white' : 'bg-[#FFFDF6]'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                        item.category === 'cancellation'
                          ? 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#991B1B]'
                          : 'border-[#E6DCCB] bg-[#FAF7F2] text-[#95713B]'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 rounded-full bg-[#C8A56B]"
                          />
                        )}
                        <span className="text-[11px] font-semibold tracking-wider text-[#95713B] uppercase">
                          {getCategoryLabel(item.category)}
                        </span>
                        <span className="font-mono text-[11px] text-[#8E6C59]">
                          {new Date(item.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      <h2 className="mt-1 text-sm font-semibold text-[#241610]">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#513426]">
                        {item.message}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#6D4735]">
                        {item.orderId && <span>Order: {item.orderId}</span>}
                        {item.utrNumber && <span>UTR: {item.utrNumber}</span>}
                        {typeof item.amountInr === 'number' && (
                          <span>Amount: {formatInr(item.amountInr)}</span>
                        )}
                        {item.productSummary && (
                          <span className="font-sans">{item.productSummary}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#241610] px-3 py-1 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
                    >
                      <span>
                        {item.category === 'contact'
                          ? 'Open Message'
                          : item.category === 'payment' || item.category === 'resubmission'
                          ? 'Verify Payment'
                          : 'View Order'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => toggleRead(item)}
                      className="min-h-[30px] rounded border border-[#E2DAD0] px-2.5 py-0.5 text-[11px] font-medium text-[#513426] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                    >
                      {item.isRead ? 'Mark Unread' : 'Mark Read'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
