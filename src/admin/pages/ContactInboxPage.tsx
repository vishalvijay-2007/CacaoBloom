import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Loader2,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type { ContactMessageRecord } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';

interface ContactInboxPageProps {
  realtimeVersion: number;
  onCountsChanged: () => void;
  initialMessageId?: string | null;
  onClearFocus?: () => void;
}

export function ContactInboxPage({
  realtimeVersion,
  onCountsChanged,
  initialMessageId,
  onClearFocus,
}: ContactInboxPageProps) {
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'archived'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (filter !== 'all') params.set('filter', filter);
      const res = await adminFetch<{
        messages: ContactMessageRecord[];
        unreadCount: number;
      }>(`/api/admin/contacts?${params.toString()}`);
      setMessages(res.messages || []);
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Contact Us inbox.');
    } finally {
      setLoading(false);
    }
  }, [search, filter, onCountsChanged]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages, realtimeVersion]);

  useEffect(() => {
    if (!initialMessageId || messages.length === 0) return;
    const match = messages.find((m) => m.id === initialMessageId);
    if (match) {
      setSelectedId(match.id);
      onClearFocus?.();
    }
  }, [initialMessageId, messages, onClearFocus]);

  const selected = messages.find((m) => m.id === selectedId) || null;

  const patchMessage = async (
    id: string,
    patch: { isRead?: boolean; archived?: boolean }
  ) => {
    try {
      setBusyId(id);
      const res = await adminFetch<{ message: ContactMessageRecord }>(
        `/api/admin/contacts/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }
      );
      if (patch.archived !== undefined) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        if (selectedId === id) setSelectedId(null);
      } else {
        setMessages((prev) =>
          prev.map((m) => (m.id === id ? res.message : m))
        );
      }
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update message status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenMessage = async (msg: ContactMessageRecord) => {
    setSelectedId(msg.id);
    setConfirmDeleteId(null);
    setReplyFeedback(null);
    setReplyText('');
    if (!msg.isRead) {
      await patchMessage(msg.id, { isRead: true });
    }
  };

  const handleSendReply = async () => {
    if (!selected || !replyText.trim()) return;
    try {
      setReplyBusy(true);
      setReplyFeedback(null);
      const res = await adminFetch<{
        message: ContactMessageRecord;
        reply: { sent: boolean; error?: string };
      }>(`/api/admin/contacts/${encodeURIComponent(selected.id)}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body: replyText.trim() }),
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === selected.id ? res.message : m))
      );
      setReplyFeedback({
        text: 'Internal note saved inside Admin Inbox. No external email was sent.',
        ok: true,
      });
      setReplyText('');
      onCountsChanged();
    } catch (err) {
      setReplyFeedback({
        text: err instanceof Error ? err.message : 'Failed to save internal note.',
        ok: false,
      });
    } finally {
      setReplyBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setBusyId(id);
      await adminFetch(`/api/admin/contacts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selectedId === id) setSelectedId(null);
      setConfirmDeleteId(null);
      onCountsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Contact Us Inbox
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            All visitor inquiries are saved securely and displayed exclusively inside this private
            Admin Website. External email, SMS, and WhatsApp notifications are disabled.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMessages}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E2DAD0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6D4735]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, subject, or message..."
            className="min-h-[40px] w-full rounded-md border border-[#E2DAD0] bg-white pr-3 pl-9 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {(['all', 'unread', 'read', 'archived'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f);
                setSelectedId(null);
              }}
              className={`min-h-[40px] rounded-md border px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                filter === f
                  ? 'border-[#241610] bg-[#241610] text-[#FAF7F2]'
                  : 'border-[#E2DAD0] bg-white text-[#513426] hover:bg-[#FAF7F2]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Message List */}
        <div className="rounded-md border border-[#E2DAD0] bg-white lg:col-span-5">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#6D4735]">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6D4735]">
              No Contact Us messages found in this view.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAE3]">
              {messages.map((msg) => {
                const isSelected = msg.id === selectedId;
                return (
                  <li key={msg.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenMessage(msg)}
                      className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F3EDE3]'
                          : !msg.isRead
                          ? 'bg-[#FFFDF9] hover:bg-[#FAF7F2]'
                          : 'bg-white hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {!msg.isRead && (
                            <span
                              aria-label="Unread"
                              className="h-2 w-2 shrink-0 rounded-full bg-[#C8A56B]"
                            />
                          )}
                          <span
                            className={`truncate text-sm text-[#241610] ${
                              !msg.isRead ? 'font-semibold' : 'font-medium'
                            }`}
                          >
                            {msg.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-[#8E6C59]">
                          {new Date(msg.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-[#513426]">
                        {msg.subject || 'General Inquiry'}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-[#6D4735]">{msg.message}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Reading & Reply Pane */}
        <div className="rounded-md border border-[#E2DAD0] bg-white p-6 lg:col-span-7">
          {!selected ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-sm text-[#6D4735]">
              <Mail className="h-8 w-8 text-[#C8A56B]" strokeWidth={1.5} />
              <p className="mt-3">Select a message from the inbox to read or reply.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE3] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-2xl font-semibold text-[#241610]">
                      {selected.subject || 'General Inquiry'}
                    </h2>
                    <span
                      className={`text-xs font-semibold ${
                        selected.isRead ? 'text-[#6D4735]' : 'text-[#95713B]'
                      }`}
                    >
                      · {selected.isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6D4735]">
                    Submitted on{' '}
                    {new Date(selected.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === selected.id}
                    onClick={() => patchMessage(selected.id, { isRead: !selected.isRead })}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#E2DAD0] px-3 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                  >
                    {selected.isRead ? (
                      <>
                        <Mail className="h-3.5 w-3.5" />
                        <span>Mark Unread</span>
                      </>
                    ) : (
                      <>
                        <MailOpen className="h-3.5 w-3.5" />
                        <span>Mark Read</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === selected.id}
                    onClick={() =>
                      patchMessage(selected.id, { archived: !selected.archived })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#E2DAD0] px-3 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                  >
                    {selected.archived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        <span>Unarchive</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        <span>Archive</span>
                      </>
                    )}
                  </button>

                  {confirmDeleteId === selected.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === selected.id}
                        onClick={() => handleDelete(selected.id)}
                        className="min-h-[36px] rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] rounded-md border border-[#E2DAD0] px-2.5 py-1.5 text-xs text-[#513426] hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#DC2626]/30 px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 rounded-md bg-[#FAF7F2] p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[#6D4735]">Customer Name</dt>
                  <dd className="mt-0.5 font-semibold text-[#241610]">{selected.name}</dd>
                </div>
                <div>
                  <dt className="text-[#6D4735]">Email Address</dt>
                  <dd className="mt-0.5 font-mono text-[#241610] break-all">{selected.email}</dd>
                </div>
                <div>
                  <dt className="text-[#6D4735]">Phone Number</dt>
                  <dd className="mt-0.5 font-mono text-[#241610]">
                    {selected.mobile || 'Not provided'}
                  </dd>
                </div>
              </dl>

              <div className="whitespace-pre-wrap rounded-md border border-[#EFEAE3] bg-white p-4 text-sm leading-relaxed text-[#241610]">
                {selected.message}
              </div>

              {/* Internal Notes History */}
              {(selected.replies || []).length > 0 && (
                <div className="space-y-2 border-t border-[#EFEAE3] pt-4">
                  <h3 className="text-xs font-semibold text-[#241610]">Internal Notes</h3>
                  {selected.replies!.map((r, idx) => (
                    <div key={idx} className="rounded bg-[#FAF7F2] p-3 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="font-mono text-[#6D4735]">
                          {new Date(r.timestamp).toLocaleString('en-IN')} · {r.sentBy}
                        </span>
                        <span className="font-semibold text-[#6D4735]">
                          Internal Only
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[#241610]">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Internal Note Composer */}
              <div className="border-t border-[#EFEAE3] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#241610]">
                    Internal Admin Note
                  </h3>
                  <span className="text-[11px] font-medium text-[#6D4735]">
                    External Email Disabled (Admin Only)
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Record a private note regarding ${selected.name}'s message...`}
                  className="mt-2 w-full rounded-md border border-[#E2DAD0] p-3 text-xs text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                />
                {replyFeedback && (
                  <p
                    className={`mt-2 text-xs ${
                      replyFeedback.ok ? 'text-[#166534]' : 'text-[#991B1B]'
                    }`}
                  >
                    {replyFeedback.text}
                  </p>
                )}
                <button
                  type="button"
                  disabled={replyBusy || !replyText.trim()}
                  onClick={handleSendReply}
                  className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#241610] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#3A241A] disabled:opacity-50 cursor-pointer"
                >
                  {replyBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Save Internal Note</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
