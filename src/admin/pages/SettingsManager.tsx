import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImageUp, Loader2 } from 'lucide-react';
import type {
  AuditLogRecord,
  IntegrationStatus,
  SiteSettings,
} from '../../shared/types.ts';
import { adminFetch } from '../api.ts';

export function SettingsManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingScope, setUploadingScope] = useState<'logo' | 'qr' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadLogs = async () => {
    try {
      const auditRes = await adminFetch<{ logs: AuditLogRecord[] }>(
        '/api/admin/audit-logs?limit=50'
      );
      setAuditLogs(auditRes.logs || []);
    } catch {
      // Keep UI responsive
    }
  };

  const load = async () => {
    const res = await adminFetch<{ settings: SiteSettings; integrations: IntegrationStatus }>(
      '/api/admin/settings'
    );
    setSettings(res.settings);
    setIntegrations(res.integrations);
    await loadLogs();
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (scope: 'logo' | 'qr', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingScope(scope);
      setMessage(null);
      const fd = new FormData();
      fd.append('image', file);
      const res = await adminFetch<{ url: string }>(`/api/admin/upload/${scope}`, {
        method: 'POST',
        body: fd,
      });
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              logoUrl: scope === 'logo' ? res.url : prev.logoUrl,
              upiQrUrl: scope === 'qr' ? res.url : prev.upiQrUrl,
            }
          : prev
      );
      setMessage(
        scope === 'logo'
          ? 'Original CacaoBloom logo uploaded and live on the customer storefront.'
          : 'Original Paytm UPI QR code uploaded untouched and live at checkout.'
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingScope(null);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      setSaving(true);
      setMessage(null);
      const res = await adminFetch<{ settings: SiteSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          brandName: settings.brandName,
          tagline: settings.tagline,
          supportEmail: settings.supportEmail,
          deliveryChargeInr: settings.deliveryChargeInr,
          upiIdDisplay: settings.upiIdDisplay,
          merchantNameDisplay: settings.merchantNameDisplay,
          estimatedDeliveryText: settings.estimatedDeliveryText,
        }),
      });
      setSettings(res.settings);
      setMessage('Store settings saved.');
      await loadLogs();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="p-8 text-sm text-[#6D4735]">Loading settings...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DAD0] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#241610]">
          Settings & Logs
        </h1>
        <p className="mt-1 text-sm text-[#6D4735]">
          Manage brand assets, Paytm UPI QR settings, notification policy, and admin audit trail.
        </p>
      </div>

      {message && (
        <div className="rounded-md border border-[#C8A56B]/50 bg-[#FFFDF6] px-4 py-3 text-xs text-[#241610]">
          {message}
        </div>
      )}

      {/* Admin-Only Notification Policy */}
      {integrations && (
        <div className="rounded-md border border-[#E2DAD0] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#241610]">
                Notification Policy — Admin Website Only
              </h2>
              <p className="mt-1 text-xs text-[#6D4735]">
                All orders, payment screenshots, UTR numbers, approvals, rejections, and Contact Us
                messages appear strictly inside this private Admin Website. Every external
                messaging service is permanently disabled.
              </p>
            </div>
            <span className="rounded border border-[#15803D]/30 bg-[#F0FDF4] px-3 py-1 text-[11px] font-semibold text-[#166534]">
              External Messaging: Disabled
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            {[integrations.channels.email, integrations.channels.sms, integrations.channels.whatsapp].map(
              (ch) => (
                <div
                  key={ch.label}
                  className="rounded-md border border-[#E2DAD0] bg-[#FAF7F2] px-4 py-3"
                >
                  <div className="font-semibold text-[#241610]">{ch.label}</div>
                  <div className="mt-1 font-medium text-[#6D4735]">{ch.detail}</div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Original Asset Uploads */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-md border border-[#E2DAD0] bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            Original CacaoBloom Logo
          </h2>
          <p className="mt-1 text-xs text-[#6D4735]">
            Displayed across the Customer Website header, hero, and footer.
          </p>
          <div className="mt-4 flex h-40 items-center justify-center rounded border border-[#EFEAE3] bg-[#FAF7F2] p-4">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Uploaded CacaoBloom logo"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-[#6D4735]">No logo uploaded yet</span>
            )}
          </div>
          <label className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#241610] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A241A]">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUpload('logo', e)}
              className="sr-only"
            />
            {uploadingScope === 'logo' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImageUp className="h-3.5 w-3.5" />
            )}
            <span>Upload Original Logo</span>
          </label>
        </div>

        <div className="rounded-md border border-[#E2DAD0] bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-[#241610]">
            Original Paytm UPI QR Code
          </h2>
          <p className="mt-1 text-xs text-[#6D4735]">
            Preserved untouched as merchant reference alongside dynamic order-amount QR codes.
          </p>
          <div className="mt-4 flex h-40 items-center justify-center rounded border border-[#EFEAE3] bg-[#FAF7F2] p-4">
            {settings.upiQrUrl ? (
              <img
                src={settings.upiQrUrl}
                alt="Uploaded original Paytm UPI QR code"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-[#6D4735]">No QR code uploaded yet</span>
            )}
          </div>
          <label className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#241610] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A241A]">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUpload('qr', e)}
              className="sr-only"
            />
            {uploadingScope === 'qr' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImageUp className="h-3.5 w-3.5" />
            )}
            <span>Upload Original Paytm QR</span>
          </label>
        </div>
      </div>

      {/* Store Configuration Form */}
      <form onSubmit={handleSave} className="rounded-md border border-[#E2DAD0] bg-white p-6">
        <h2 className="font-display text-xl font-semibold text-[#241610]">
          Store Configuration
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <label className="block font-medium text-[#513426]">
            Brand Name
            <input
              type="text"
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
            />
          </label>
          <label className="block font-medium text-[#513426]">
            Tagline
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
            />
          </label>
          <label className="block font-medium text-[#513426]">
            Default Estimated Delivery Message
            <input
              type="text"
              value={settings.estimatedDeliveryText || ''}
              onChange={(e) =>
                setSettings({ ...settings, estimatedDeliveryText: e.target.value })
              }
              placeholder="e.g. Delivered in 1–3 business days"
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
            />
          </label>
          <label className="block font-medium text-[#513426]">
            Flat Delivery Charge (INR)
            <input
              type="number"
              min={0}
              value={settings.deliveryChargeInr}
              onChange={(e) =>
                setSettings({ ...settings, deliveryChargeInr: Number(e.target.value) })
              }
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
            />
          </label>
          <label className="block font-medium text-[#513426]">
            Verified Paytm UPI ID (used in dynamic QR)
            <input
              type="text"
              value={settings.upiIdDisplay}
              onChange={(e) => setSettings({ ...settings, upiIdDisplay: e.target.value })}
              placeholder="e.vibitha@ptyes"
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 font-mono text-sm text-[#241610]"
            />
          </label>
          <label className="block font-medium text-[#513426] sm:col-span-2">
            Verified Merchant / Account Name
            <input
              type="text"
              value={settings.merchantNameDisplay}
              onChange={(e) =>
                setSettings({ ...settings, merchantNameDisplay: e.target.value })
              }
              placeholder="Vibitha Sri Yazhine E"
              className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#241610] px-6 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#3A241A] disabled:opacity-60 cursor-pointer"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Save Settings</span>
        </button>
      </form>

      {/* Admin Audit Logs */}
      <div className="rounded-md border border-[#E2DAD0] bg-white p-6">
        <h2 className="font-display text-xl font-semibold text-[#241610]">
          Admin Audit Log
        </h2>
        <p className="mt-1 text-xs text-[#6D4735]">
          Timestamped record of owner approvals, rejections, status updates, and inbox actions.
        </p>
        <div className="mt-4 overflow-x-auto">
          {auditLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6D4735]">
              Owner actions will appear here as orders and messages are managed.
            </p>
          ) : (
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DAD0] text-[11px] font-medium text-[#6D4735] uppercase">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE3]">
                {auditLogs.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-[#6D4735]">
                      {new Date(entry.timestamp).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-[#241610]">{entry.actor}</td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] font-semibold text-[#95713B]">
                      {entry.action}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-[#513426]">
                      {entry.targetId}
                    </td>
                    <td className="py-2.5 text-[#513426]">{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
