import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import type {
  AdminNotificationCounts,
  AdminRealtimeEvent,
} from '../shared/types.ts';
import { adminFetch, getAdminToken, setAdminToken } from './api.ts';
import { AdminSidebar, type AdminSection } from './components/AdminSidebar.tsx';
import { AdminAuthPage, type AdminUser } from './pages/AdminAuthPage.tsx';
import { ContactInboxPage } from './pages/ContactInboxPage.tsx';
import { CustomersManager } from './pages/CustomersManager.tsx';
import { DashboardOverview } from './pages/DashboardOverview.tsx';
import { NotificationCenterPage } from './pages/NotificationCenterPage.tsx';
import { OrdersManager } from './pages/OrdersManager.tsx';
import { PaymentVerificationPage } from './pages/PaymentVerificationPage.tsx';
import { ProductsManager } from './pages/ProductsManager.tsx';
import { SalesReportsPage } from './pages/SalesReportsPage.tsx';
import { SettingsManager } from './pages/SettingsManager.tsx';

interface LiveToast {
  id: number;
  kind: 'payment' | 'contact' | 'cancellation' | 'info';
  title: string;
  target: AdminSection;
  orderId?: string;
  messageId?: string;
  customer?: string;
  productSummary?: string;
  utrNumber?: string;
  amountInr?: number;
  paymentStatus?: string;
  submittedAt?: string;
  detail?: string;
}

const INITIAL_COUNTS: AdminNotificationCounts = {
  pendingPaymentOrders: 0,
  unreadMessages: 0,
  unreadNotifications: 0,
  pendingCancellations: 0,
  totalOrders: 0,
};

export default function AdminApp() {
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [section, setSection] = useState<AdminSection>('overview');
  const [focusOrderId, setFocusOrderId] = useState<string | null>(null);
  const [focusMessageId, setFocusMessageId] = useState<string | null>(null);
  const [counts, setCounts] = useState<AdminNotificationCounts>(INITIAL_COUNTS);
  const [liveConnected, setLiveConnected] = useState(false);
  const [realtimeVersion, setRealtimeVersion] = useState(0);
  const [toast, setToast] = useState<LiveToast | null>(null);
  const seenEventIdsRef = useRef<Set<string>>(new Set());

  const refreshCounts = useCallback(async () => {
    if (!getAdminToken()) return;
    try {
      const next = await adminFetch<AdminNotificationCounts>('/api/admin/notifications');
      setCounts(next);
    } catch {
      // Ignore transient fetch errors
    }
  }, []);

  const navigateTarget = useCallback(
    (target: AdminSection, opts?: { orderId?: string; messageId?: string }) => {
      setFocusOrderId(opts?.orderId || null);
      setFocusMessageId(opts?.messageId || null);
      setSection(target);
    },
    []
  );

  useEffect(() => {
    adminFetch<{ needsSetup: boolean }>('/api/admin/auth/status')
      .then((res) => setNeedsSetup(Boolean(res.needsSetup)))
      .catch(() => setNeedsSetup(false))
      .finally(() => setChecking(false));
  }, []);

  // Authenticated WebSocket connection for instant owner notifications + reconnect
  useEffect(() => {
    if (!user) {
      setLiveConnected(false);
      setCounts(INITIAL_COUNTS);
      return;
    }

    refreshCounts();

    let closedByUs = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      const token = getAdminToken();
      if (!token || closedByUs) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws/admin`);
      ws = socket;

      socket.onopen = () => {
        attempt = 0;
        socket.send(JSON.stringify({ type: 'auth', token }));
      };

      socket.onmessage = (event) => {
        let data: AdminRealtimeEvent;
        try {
          data = JSON.parse(String(event.data)) as AdminRealtimeEvent;
        } catch {
          return;
        }

        if (data.type === 'auth:ok') {
          setLiveConnected(true);
          setCounts(data.counts);
          return;
        }

        if ('counts' in data && data.counts) {
          setCounts(data.counts);
        }

        if (data.type === 'notification:created') {
          const n = data.notification;
          if (!seenEventIdsRef.current.has(`notif:${n.id}`)) {
            seenEventIdsRef.current.add(`notif:${n.id}`);
            if (n.category === 'cancellation') {
              setToast({
                id: Date.now(),
                kind: 'cancellation',
                title: n.title,
                detail: n.message,
                orderId: n.orderId,
                target: 'orders',
              });
            }
          }
          setRealtimeVersion((v) => v + 1);
          return;
        }

        if (
          data.type === 'order:created' ||
          (data.type === 'order:updated' && data.isResubmission)
        ) {
          const dedupeKey =
            data.type === 'order:created'
              ? `order:${data.orderId}`
              : `resubmit:${data.orderId}:${data.order.payment.utrNumber}:${data.order.updatedAt}`;
          if (!seenEventIdsRef.current.has(dedupeKey)) {
            seenEventIdsRef.current.add(dedupeKey);
            const firstItem = data.order.items[0];
            const extraCount = Math.max(0, data.order.items.length - 1);
            const productSummary = firstItem
              ? `${firstItem.name} · ${firstItem.chocolateType} · Qty ${firstItem.quantity}${
                  extraCount > 0 ? ` (+${extraCount} more)` : ''
                }`
              : 'Handcrafted chocolate order';
            setToast({
              id: Date.now(),
              kind: 'payment',
              title:
                data.type === 'order:created'
                  ? 'NEW ORDER & PAYMENT PROOF RECEIVED!'
                  : 'CORRECTED PAYMENT PROOF RECEIVED!',
              target: 'payments',
              orderId: data.order.orderId,
              customer: data.order.customerName,
              productSummary,
              utrNumber: data.order.payment.utrNumber,
              amountInr: data.order.grandTotalInr,
              paymentStatus: data.order.payment.status,
              submittedAt: data.order.updatedAt || data.order.createdAt,
            });
          }
          setRealtimeVersion((v) => v + 1);
        } else if (data.type === 'contact:created') {
          const dedupeKey = `contact:${data.messageId}`;
          if (!seenEventIdsRef.current.has(dedupeKey)) {
            seenEventIdsRef.current.add(dedupeKey);
            setToast({
              id: Date.now(),
              kind: 'contact',
              title: `New Message from ${data.message.name}`,
              detail: data.message.subject || 'Contact Us inquiry received',
              messageId: data.messageId,
              target: 'inbox',
            });
          }
          setRealtimeVersion((v) => v + 1);
        } else if (
          data.type === 'order:updated' ||
          data.type === 'contact:updated' ||
          data.type === 'contact:deleted' ||
          data.type === 'counts:updated'
        ) {
          setRealtimeVersion((v) => v + 1);
        }
      };

      socket.onclose = () => {
        setLiveConnected(false);
        if (!closedByUs) {
          attempt = Math.min(attempt + 1, 6);
          const delayMs = Math.min(15000, 1000 * 2 ** (attempt - 1));
          reconnectTimer = window.setTimeout(() => {
            refreshCounts();
            connect();
          }, delayMs);
        }
      };

      socket.onerror = () => {
        setLiveConnected(false);
      };
    };

    connect();

    return () => {
      closedByUs = true;
      setLiveConnected(false);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }, [user, refreshCounts]);

  // Fallback refresh polling whenever WebSocket is disconnected
  useEffect(() => {
    if (!user || liveConnected) return;
    const timer = window.setInterval(() => {
      refreshCounts();
      setRealtimeVersion((v) => v + 1);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user, liveConnected, refreshCounts]);

  const handleLogout = () => {
    setAdminToken(null);
    setUser(null);
    setToast(null);
    setFocusOrderId(null);
    setFocusMessageId(null);
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] text-sm text-[#6D4735]">
        Loading Owner Portal...
      </div>
    );
  }

  if (!user) {
    return (
      <AdminAuthPage
        needsSetup={needsSetup}
        onAuthenticated={(admin) => {
          setNeedsSetup(false);
          setUser(admin);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F4F0] lg:flex-row">
      <AdminSidebar
        active={section}
        onSelect={(s) => navigateTarget(s)}
        ownerEmail={user.email}
        counts={counts}
        liveConnected={liveConnected}
        onLogout={handleLogout}
      />

      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-10">
        {toast && (
          <div className="mx-auto mb-6 max-w-6xl rounded-md border border-[#C8A56B]/70 bg-[#1B100B] p-4 text-xs text-[#FAF7F2] shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A56B]" />
                <div>
                  <div className="font-semibold tracking-wide text-[#C8A56B]">
                    {toast.title}
                  </div>
                  {toast.kind === 'payment' ? (
                    <div className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1 text-[#E6DCCB] sm:grid-cols-2">
                      <div>
                        Order ID: <span className="font-mono text-white">{toast.orderId}</span>
                      </div>
                      <div>
                        Customer: <span className="text-white">{toast.customer}</span>
                      </div>
                      <div>
                        Product: <span className="text-white">{toast.productSummary}</span>
                      </div>
                      <div>
                        UTR: <span className="font-mono text-white">{toast.utrNumber}</span>
                      </div>
                      <div>
                        Amount:{' '}
                        <span className="font-mono font-semibold text-white">
                          ₹{toast.amountInr?.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        Status: <span className="text-[#FDE68A]">{toast.paymentStatus}</span>
                      </div>
                      {toast.submittedAt && (
                        <div className="sm:col-span-2 text-[#E6DCCB]/75">
                          Submitted:{' '}
                          {new Date(toast.submittedAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-[#E6DCCB]">{toast.detail}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigateTarget(toast.target, {
                          orderId: toast.orderId,
                          messageId: toast.messageId,
                        });
                        setToast(null);
                      }}
                      className="inline-flex min-h-[34px] items-center rounded bg-[#C8A56B] px-3.5 py-1 text-xs font-semibold text-[#1B100B] hover:bg-[#D9BA82] cursor-pointer"
                    >
                      {toast.kind === 'payment'
                        ? 'View Image & Verify Payment'
                        : toast.kind === 'cancellation'
                        ? 'Review Order'
                        : 'Open Inbox'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigateTarget('notifications');
                        setToast(null);
                      }}
                      className="inline-flex min-h-[34px] items-center rounded border border-[#E6DCCB]/30 px-3 py-1 text-xs font-medium text-[#E6DCCB] hover:bg-white/10 cursor-pointer"
                    >
                      Notification Center
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="rounded p-1 text-[#E6DCCB]/70 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-6xl">
          {section === 'overview' && (
            <DashboardOverview
              onNavigate={(s) => navigateTarget(s)}
              realtimeVersion={realtimeVersion}
            />
          )}
          {section === 'notifications' && (
            <NotificationCenterPage
              realtimeVersion={realtimeVersion}
              onCountsChanged={refreshCounts}
              onNavigateTarget={navigateTarget}
            />
          )}
          {section === 'orders' && (
            <OrdersManager
              realtimeVersion={realtimeVersion}
              initialOrderId={focusOrderId}
              onClearFocus={() => setFocusOrderId(null)}
              onCountsChanged={refreshCounts}
            />
          )}
          {section === 'payments' && (
            <PaymentVerificationPage
              realtimeVersion={realtimeVersion}
              onCountsChanged={refreshCounts}
            />
          )}
          {section === 'inbox' && (
            <ContactInboxPage
              realtimeVersion={realtimeVersion}
              onCountsChanged={refreshCounts}
              initialMessageId={focusMessageId}
              onClearFocus={() => setFocusMessageId(null)}
            />
          )}
          {section === 'reports' && <SalesReportsPage realtimeVersion={realtimeVersion} />}
          {section === 'products' && <ProductsManager />}
          {section === 'customers' && (
            <CustomersManager
              realtimeVersion={realtimeVersion}
              onOpenOrder={(orderId) => navigateTarget('orders', { orderId })}
            />
          )}
          {section === 'settings' && <SettingsManager />}
        </div>
      </main>
    </div>
  );
}
