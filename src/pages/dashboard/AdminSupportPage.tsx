import { useEffect, useState, useCallback } from 'react';
import { LifeBuoy, CheckCircle2, Clock, User, ChevronDown, ChevronUp, Send, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTyping } from '@/lib/useTyping';
import { Navigate } from 'react-router-dom';

interface SupportTicket {
  id: string;
  user_id: string;
  transcript: string | null;
  status: 'open' | 'resolved';
  admin_note: string | null;
  created_at: string;
}

interface ThreadMessage {
  id: string;
  sender_type: 'user' | 'admin';
  body: string;
  created_at: string;
}

export function AdminSupportPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<(SupportTicket & { username?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open');

  const fetchTickets = useCallback(async () => {
    let query = supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
    if (filter !== 'all') query = query.eq('status', filter);
    const { data } = await query;
    const rows = (data as SupportTicket[]) || [];

    const userIds = [...new Set(rows.map((t) => t.user_id))];
    const usernameById: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profileRows } = await supabase.from('profiles').select('id, username').in('id', userIds);
      for (const p of profileRows || []) usernameById[p.id] = p.username;
    }

    setTickets(rows.map((t) => ({ ...t, username: usernameById[t.user_id] })));
    setLoading(false);
  }, [filter]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  // New and updated tickets appear without a refresh (realtime, with a 15s fallback poll).
  useEffect(() => {
    const channel = supabase
      .channel('admin-support-tickets')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_tickets' }, () => { fetchTickets(); })
      .subscribe();
    const poll = window.setInterval(fetchTickets, 15000);
    return () => {
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [fetchTickets]);

  if (profile && !profile.is_platform_admin) {
    return <Navigate to="/dashboard" replace />;
  }

  const resolve = async (id: string) => {
    await supabase.from('support_tickets').update({ status: 'resolved', updated_at: new Date().toISOString() }).eq('id', id);
    fetchTickets();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
        <LifeBuoy size={22} /> Support Tickets
      </h1>
      <p className="mt-1 text-sm text-text-muted">Requests escalated from the AI support chat.</p>

      <div className="mt-4 flex gap-2">
        {(['open', 'resolved', 'all'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-surface-2 text-text-muted hover:bg-surface-3'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-text-subtle">Loading…</p>
      ) : tickets.length === 0 ? (
        <p className="mt-6 text-sm text-text-subtle">No {filter !== 'all' ? filter : ''} tickets.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {tickets.map((t, i) => (
            <div key={t.id} style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }} className="row-rise rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <User size={14} /> @{t.username || 'unknown'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-text-subtle">
                    <Clock size={11} /> {new Date(t.created_at).toLocaleString('en-NG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    t.status === 'open' ? 'bg-gold-500/10 text-gold-600 dark:text-gold-400' : 'bg-success-500/10 text-success-600 dark:text-success-400'
                  }`}>
                    {t.status}
                  </span>
                </div>
              </div>
              <pre className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-xs text-text-muted">
                {t.transcript}
              </pre>

              <LiveThread ticketId={t.id} />

              {t.status === 'open' && (
                <button
                  onClick={() => resolve(t.id)}
                  className="mt-3 flex items-center gap-1.5 rounded-lg bg-success-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-success-700"
                >
                  <CheckCircle2 size={13} /> Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Fallback view of the live WhatsApp-bridged thread — shown regardless of whether
// WhatsApp delivery actually worked, so nothing typed by a user is ever silently lost.
// You can also reply from right here; it lands in the user's Vela chat the same way
// a WhatsApp reply would, since both write to the same support_ticket_messages table.
function LiveThread({ ticketId }: { ticketId: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const { profile: adminProfile } = useAuth();
  const { someoneTyping, notifyTyping } = useTyping(`ticket-${ticketId}`, adminProfile?.id);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('support_ticket_messages')
      .select('id, sender_type, body, created_at')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });
    setMessages((data as ThreadMessage[]) || []);
    setLoading(false);
  }, [ticketId]);

  // Always loads and listens, so admin replies and user messages show without opening the thread first.
  useEffect(() => {
    load();
    const channel = supabase
      .channel(`admin-ticket-${ticketId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_ticket_messages', filter: `ticket_id=eq.${ticketId}` }, () => { load(); })
      .subscribe();
    const poll = window.setInterval(load, 5000);
    return () => {
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [ticketId, load]);

  const sendReply = async () => {
    if (!reply.trim() || sending) return;
    setSending(true);
    const text = reply.trim();
    setReply('');
    await supabase.from('support_ticket_messages').insert({ ticket_id: ticketId, sender_type: 'admin', body: text });
    setSending(false);
  };

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
      >
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        {open ? 'Hide live thread' : 'View live thread (in case WhatsApp missed it)'}
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-border bg-surface-2 p-3">
          {loading ? (
            <p className="text-xs text-text-subtle">Loading…</p>
          ) : messages.length === 0 ? (
            <p className="text-xs text-text-subtle">No messages in this thread yet.</p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                    m.sender_type === 'admin' ? 'bg-primary-600 text-white' : 'bg-surface text-text border border-border'
                  }`}>
                    {m.body}
                  </div>
                </div>
              ))}
            </div>
          )}

          {someoneTyping && (
            <div className="mt-2 flex items-center gap-2 text-xs text-text-subtle">
              <span className="flex gap-0.5">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:300ms]" />
              </span>
              User is typing…
            </div>
          )}
          <div className="mt-3 flex items-center gap-2">
            <input
              value={reply}
              onChange={(e) => { setReply(e.target.value); notifyTyping(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') sendReply(); }}
              placeholder="Reply here if WhatsApp isn't working..."
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary-500"
            />
            <button
              onClick={sendReply}
              disabled={sending || !reply.trim()}
              className="flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
