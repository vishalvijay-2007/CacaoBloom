import {
  BarChart3,
  Bell,
  Inbox,
  LogOut,
  Package,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminNotificationCounts } from '../../shared/types.ts';

export type AdminSection =
  | 'overview'
  | 'notifications'
  | 'orders'
  | 'payments'
  | 'inbox'
  | 'reports'
  | 'products'
  | 'customers'
  | 'settings';

interface AdminSidebarProps {
  active: AdminSection;
  onSelect: (section: AdminSection) => void;
  ownerEmail: string;
  counts: AdminNotificationCounts;
  liveConnected: boolean;
  onLogout: () => void;
}

const ITEMS: Array<{ id: AdminSection; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Dashboard', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'orders', label: 'All Orders', icon: ReceiptIndianRupee },
  { id: 'payments', label: 'Payment Verification', icon: ShieldCheck },
  { id: 'inbox', label: 'Contact Inbox', icon: Inbox },
  { id: 'reports', label: 'Sales Reports', icon: TrendingUp },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminSidebar({
  active,
  onSelect,
  ownerEmail,
  counts,
  liveConnected,
  onLogout,
}: AdminSidebarProps) {
  const getBadge = (id: AdminSection): number => {
    if (id === 'notifications') return counts.unreadNotifications;
    if (id === 'payments') return counts.pendingPaymentOrders;
    if (id === 'orders') return counts.pendingCancellations;
    if (id === 'inbox') return counts.unreadMessages;
    return 0;
  };

  return (
    <aside className="flex w-full flex-col border-b border-[#3A241A] bg-[#1B100B] text-[#E6DCCB] lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="border-b border-[#3A241A] px-6 py-5">
        <div className="flex items-center">
          <img
            src="/assets/aistudio/logo_fbf7b000.jpeg"
            alt="CacaoBloom Logo"
            className="h-8 w-auto max-w-[140px] object-contain filter brightness-110"
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-[#C8A56B]">
          <span>Owner Console</span>
          <span className="flex items-center gap-1.5 text-[11px] text-[#E6DCCB]/75">
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'bg-[#22C55E]' : 'bg-[#D97706]'
              }`}
            />
            {liveConnected ? 'Live' : 'Syncing'}
          </span>
        </div>
      </div>

      <nav className="flex flex-1 gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:py-5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const badge = getBadge(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex min-h-[40px] items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#3A241A] text-[#FAF7F2]'
                  : 'text-[#E6DCCB]/75 hover:bg-[#2B1A12] hover:text-[#FAF7F2]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0 text-[#C8A56B]" strokeWidth={1.75} />
                <span>{item.label}</span>
              </span>
              {badge > 0 && (
                <span
                  aria-label={`${badge} pending`}
                  className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#C8A56B] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-[#1B100B] tabular-nums"
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="hidden border-t border-[#3A241A] px-5 py-4 lg:block">
        <div className="truncate text-xs text-[#E6DCCB]/80">{ownerEmail}</div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#C8A56B] hover:text-[#FAF7F2] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
