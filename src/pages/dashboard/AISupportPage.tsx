import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useTyping } from '@/lib/useTyping';
import { Send, Sparkles, Check, Plus, MessageSquare, Trash2, Menu, X, MessageCircle } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant' | 'team';
  content: string;
  id?: string; // only set for live-thread rows (support_ticket_messages), used to avoid re-appending on reconnect
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: Message[];
  ticketId?: string;
}

const VELA_AVATAR = (
  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-accent-500 text-white shadow-soft">
    <Sparkles size={16} />
  </div>
);

const TEAM_AVATAR = (
  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-500 to-amber-600 text-white shadow-soft">
    <MessageCircle size={16} />
  </div>
);

const SUGGESTIONS_SELLER = [
  "How do I get paid?",
  "What is the inspection window?",
  "How does the credit score work?",
  "What happens if the buyer disputes?",
];

const SUGGESTIONS_BUYER = [
  "How does escrow protect me?",
  "What if the goods are substandard?",
  "How do I fund a contract?",
  "When do funds get released?",
];

export function AISupportPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  
  // Multi-chat memory state
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticketSent, setTicketSent] = useState(false);
  const [ticketBusy, setTicketBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [ticketResolved, setTicketResolved] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  // "Typing…" shared with the admin dashboard, only while a human ticket is open.
  const { someoneTyping: adminTyping, notifyTyping } = useTyping(activeTicketId ? `ticket-${activeTicketId}` : null, profile?.id);

  const isSeller = profile?.role === 'seller';
  const isCooperative = profile?.entity_type === 'cooperative';
  const suggestions = isSeller ? SUGGESTIONS_SELLER : SUGGESTIONS_BUYER;

  // Initialize or load chat sessions on mount
  useEffect(() => {
    const welcomeMsg: Message = {
      role: 'assistant',
      content: `Hi${profile?.first_name ? `, ${profile.first_name}` : ''}! I'm Vela. I can help you with contracts, escrow, the Nexus Hub, credit scores, disputes, and anything else on VeloGrow. What do you need?`,
    };

    // Load from LocalStorage as default cache/fallback
    const saved = localStorage.getItem(`vela_chats_${profile?.id || 'guest'}`);
    if (saved) {
      try {
        const parsed: ChatSession[] = JSON.parse(saved);
        if (parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          setMessages(parsed[0].messages);
          if (parsed[0].ticketId) {
            setActiveTicketId(parsed[0].ticketId);
            setTicketSent(true);
          }
          return;
        }
      } catch (e) {
        console.error("Failed to parse saved chats", e);
      }
    }

    // Default first session if none exist
    const initialId = crypto.randomUUID();
    const initialSession: ChatSession = {
      id: initialId,
      title: 'New Conversation',
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      messages: [welcomeMsg],
    };

    setSessions([initialSession]);
    setActiveSessionId(initialId);
    setMessages([welcomeMsg]);
  }, [profile?.id]);  // was [profile]: auth refreshes replace the object and wiped the chat

  // Sync state to local storage whenever sessions change
  useEffect(() => {
    if (sessions.length > 0 && profile?.id) {
      localStorage.setItem(`vela_chats_${profile.id}`, JSON.stringify(sessions));
    }
  }, [sessions, profile]);

  // Keep the cached chat in sync with the live thread, so returning to the page shows admin replies.
  useEffect(() => {
    if (!activeSessionId) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, messages, ticketId: activeTicketId ?? s.ticketId } : s))
    );
  }, [messages, activeTicketId, activeSessionId]);

  // Auto scroll messages to bottom
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  // Live thread: load the history, then keep it fresh via realtime AND a 4-second poll
  // (the poll is the fallback if the realtime socket drops, same idea as the contract chat).
  useEffect(() => {
    if (!activeTicketId) return;
    let cancelled = false;

    const loadThread = async () => {
      const { data } = await supabase
        .from('support_ticket_messages')
        .select('id, sender_type, body')
        .eq('ticket_id', activeTicketId)
        .order('created_at', { ascending: true });
      if (cancelled || !data) return;
      setMessages((prev) => {
        let next = prev;
        for (const row of data) {
          if (next.some((m) => m.id === row.id)) continue;
          const role: Message['role'] = row.sender_type === 'admin' ? 'team' : 'user';
          // Replace our own optimistic message instead of showing it twice.
          const pending = role === 'user'
            ? next.findIndex((m) => !m.id && m.role === 'user' && m.content === row.body)
            : -1;
          if (next === prev) next = [...prev];
          if (pending >= 0) next[pending] = { ...next[pending], id: row.id };
          else next.push({ role, content: row.body, id: row.id });
        }
        return next;
      });
    };

    const checkResolved = async () => {
      const { data } = await supabase.from('support_tickets').select('status').eq('id', activeTicketId).maybeSingle();
      if (!cancelled && data?.status === 'resolved') setTicketResolved(true);
    };

    loadThread();
    checkResolved();
    const poll = window.setInterval(loadThread, 4000);

    const channel = supabase
      .channel(`ticket-${activeTicketId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_ticket_messages', filter: `ticket_id=eq.${activeTicketId}` }, () => { loadThread(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'support_tickets', filter: `id=eq.${activeTicketId}` }, (payload) => {
        if ((payload.new as { status: string }).status === 'resolved') {
          setTicketResolved(true);
          setMessages((prev) => [...prev, { role: 'team', content: 'This conversation has been marked resolved. Start a new chat if you need anything else.' }]);
        }
      })
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [activeTicketId]);

  // Switch between existing sessions
  const switchSession = (id: string) => {
    const target = sessions.find((s) => s.id === id);
    if (target) {
      setActiveSessionId(id);
      setMessages(target.messages);
      setActiveTicketId(target.ticketId || null);
      setTicketResolved(false);
      setTicketSent(!!target.ticketId);
    }
  };

  // Create a brand new session
  const startNewChat = () => {
    const welcomeMsg: Message = {
      role: 'assistant',
      content: `Hi${profile?.first_name ? `, ${profile.first_name}` : ''}! How else can I assist you today?`,
    };
    const newId = crypto.randomUUID();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Conversation',
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      messages: [welcomeMsg],
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newId);
    setMessages([welcomeMsg]);
    setActiveTicketId(null);
    setTicketResolved(false);
    setTicketSent(false);
  };

  // Delete a specific session
  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const filtered = sessions.filter((s) => s.id !== id);
    setSessions(filtered);

    if (activeSessionId === id) {
      if (filtered.length > 0) {
        setActiveSessionId(filtered[0].id);
        setMessages(filtered[0].messages);
      } else {
        startNewChat();
      }
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || busy) return;
    setError('');

    // Live thread mode: connected to a human, don't touch Vela at all.
    if (activeTicketId && !ticketResolved) {
      const userMsg: Message = { role: 'user', content: text };
      setMessages((prev) => [...prev, userMsg]); // show it immediately — don't wait on the network for your own message to appear
      setInput('');
      setBusy(true);
      try {
        const { data: saved, error: insertErr } = await supabase
          .from('support_ticket_messages')
          .insert({ ticket_id: activeTicketId, sender_type: 'user', body: text })
          .select('id')
          .single();
        if (insertErr) throw insertErr;
        setMessages((prev) => prev.map((m) => (m === userMsg ? { ...m, id: saved.id } : m)));
        // Fire-and-forget relay to the admin's WhatsApp — the message is already saved either way.
        supabase.functions.invoke('whatsapp-send', {
          body: { ticketId: activeTicketId, username: profile?.username, body: text },
        });
      } catch (err) {
        setError(
          err instanceof Error && /support_ticket_messages/i.test(err.message)
            ? "Couldn't reach the live thread — the support_ticket_messages migration may not be applied yet on this Supabase project."
            : "That message didn't save to the thread, but it's shown here. Try again if it's important."
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    const userMsg: Message = { role: 'user', content: text };
    const updatedMessages = [...messages, userMsg];
    
    setMessages(updatedMessages);
    setInput('');
    setBusy(true);

    // Dynamic session title from the first question
    const updatedTitle = messages.length <= 1 ? text.slice(0, 30) + (text.length > 30 ? '...' : '') : undefined;

    // Update active session in list
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSessionId
          ? {
              ...s,
              title: updatedTitle || s.title,
              messages: updatedMessages,
              updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : s
      )
    );

    try {
      const { data, error: fnError } = await supabase.functions.invoke('vela-chat', {
        body: {
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          userMode: profile?.role || 'seller',
          entityType: profile?.entity_type || 'individual',
        },
      });
      if (fnError) throw new Error(fnError.message || 'Request to Vela failed');
      if (data?.error) throw new Error(data.error);
      if (!data?.response) throw new Error('No response from Vela');

      // Parse out a [[NAVIGATE:/path]] tag if Vela included one, without showing it to the user
      const navMatch = /\[\[NAVIGATE:(\/dashboard[a-zA-Z0-9/_-]*)\]\]/.exec(data.response);
      const cleanText = data.response.replace(/\[\[NAVIGATE:[^\]]*\]\]/g, '').trim();

      const assistantMsg: Message = { role: 'assistant', content: cleanText };
      const finalMessages = [...updatedMessages, assistantMsg];

      setMessages(finalMessages);

      // Save complete thread turn back to state
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId ? { ...s, messages: finalMessages } : s
        )
      );

      if (navMatch) {
        setTimeout(() => navigate(navMatch[1]), 900);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vela is unavailable right now. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };

  const talkToHuman = async () => {
    if (!profile || ticketBusy || activeTicketId) return;
    setTicketBusy(true);

    const fullTranscript = messages.map((m) => `${m.role === 'user' ? 'User' : 'Vela'}: ${m.content}`).join('\n\n');
    const lastIssue = [...messages].reverse().find((m) => m.role === 'user')?.content || 'I need help with something on VeloGrow.';

    try {
      const { data, error: ticketErr } = await supabase.functions.invoke('create-support-ticket', {
        body: { transcript: fullTranscript || 'User requested human support with no prior conversation.' },
      });
      if (ticketErr || data?.error) throw new Error(data?.error || ticketErr?.message || 'Could not reach support');

      const ticketId: string = data.ticketId;
      setActiveTicketId(ticketId);
      setTicketSent(true);
      setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? { ...s, ticketId } : s)));

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "You're connected — type your message below and it'll go straight to the VeloGrow team. They'll reply right here. This chat stays connected until they mark it resolved; start a new chat any time you want Vela again." },
      ]);

      // Send the first live message so the admin isn't left guessing what the issue is.
      supabase.functions.invoke('whatsapp-send', { body: { ticketId, username: profile.username, body: lastIssue } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach support right now. Try again shortly.');
    } finally {
      setTicketBusy(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
      {/* Nutshell-style History Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64 border-r' : 'w-0'
        } border-border bg-surface/50 transition-all duration-300 flex flex-col overflow-hidden shrink-0`}
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <button
            onClick={startNewChat}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
          >
            <Plus size={14} /> New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-text-subtle">
            Chat Threads
          </p>
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => switchSession(session.id)}
              className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                session.id === activeSessionId
                  ? 'bg-primary-500/10 text-primary-600 font-semibold dark:text-primary-400'
                  : 'text-text-muted hover:bg-surface-2 hover:text-text'
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <MessageSquare size={14} className="shrink-0" />
                <span className="truncate">{session.title}</span>
              </div>
              <button
                onClick={(e) => deleteSession(e, session.id)}
                className="opacity-0 group-hover:opacity-100 text-text-subtle hover:text-error-500 transition-opacity p-1"
                title="Delete chat"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg border border-border p-1.5 text-text-muted hover:bg-surface-2"
              title="Toggle History Sidebar"
            >
              {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            {VELA_AVATAR}
            <div>
              <h1 className="font-display text-base font-extrabold leading-tight">Vela</h1>
              <p className="text-xs text-text-muted">
                AI assistant for {isCooperative ? 'Cooperative' : 'Individual'} {isSeller ? 'Sellers' : 'Buyers'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={talkToHuman}
              disabled={ticketBusy || !!activeTicketId}
              className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-text-muted hover:bg-surface-2 hover:text-text disabled:opacity-60"
            >
              {activeTicketId ? <Check size={14} className="text-primary-500" /> : <MessageCircle size={14} />}
              {activeTicketId ? (ticketResolved ? 'Resolved' : 'Connected') : 'Talk to a human'}
            </button>
          </div>
        </div>

        {/* Message Feed */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.map((msg, i) => (
              <motion.div
                key={msg.id || i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {msg.role === 'assistant' ? (
                  VELA_AVATAR
                ) : msg.role === 'team' ? (
                  TEAM_AVATAR
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm font-bold text-text-muted">
                    {(profile?.username?.[0] || 'U').toUpperCase()}
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : msg.role === 'team'
                      ? 'bg-gold-500/10 border border-gold-500/30 text-text shadow-sm'
                      : 'bg-surface border border-border text-text shadow-sm'
                  }`}
                >
                  {msg.role === 'team' && (
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-gold-600 dark:text-gold-400">VeloGrow Team</p>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </motion.div>
            ))}

            {/* Support agent typing (admin dashboard) */}
            {adminTyping && activeTicketId && (
              <div className="flex items-center gap-2 text-xs text-text-subtle">
                <span className="flex gap-0.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:300ms]" />
                </span>
                Support is typing…
              </div>
            )}

            {/* Thinking indicator */}
            <AnimatePresence>
              {busy && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex gap-3"
                >
                  {VELA_AVATAR}
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface-2 shadow-card px-4 py-3">
                    <span className="text-sm text-text-muted">Vela is thinking</span>
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                          className="h-1.5 w-1.5 rounded-full bg-primary-500"
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Message */}
            {error && (
              <div className="mx-auto max-w-md rounded-xl bg-error-500/10 p-3 text-sm text-error-600 dark:text-error-500">
                {error}
              </div>
            )}

            {/* Quick Suggestions */}
            {messages.length <= 1 && !busy && (
              <div className="pt-4">
                <p className="mb-3 text-xs font-semibold text-text-subtle">Try asking:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => sendMessage(s)}
                      className="rounded-full border border-border bg-surface-2 px-4 py-2 text-xs font-medium text-text-muted transition-colors hover:border-primary-500/30 hover:text-text"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Controls */}
        <div className="border-t border-border p-4">
          <div className="mx-auto max-w-3xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ticketResolved) sendMessage(input);
              }}
              className="flex items-end gap-2"
            >
              <div className="relative flex-1">
                <textarea
                  value={input}
                  onChange={(e) => { setInput(e.target.value); if (activeTicketId) notifyTyping(); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (!ticketResolved) sendMessage(input);
                    }
                  }}
                  placeholder={ticketResolved ? 'This conversation is resolved — start a new chat' : activeTicketId ? 'Message the VeloGrow team...' : 'Ask Vela anything...'}
                  disabled={ticketResolved}
                  rows={1}
                  className="w-full resize-none rounded-2xl border px-4 py-3 text-sm outline-none transition-all placeholder:opacity-60 disabled:opacity-60"
                  style={{
                    maxHeight: '120px',
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={busy || !input.trim() || ticketResolved}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-600 text-white transition-colors hover:bg-primary-700 disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            </form>
            <p className="mt-2 text-center text-xs text-text-subtle">
              Vela knows you're a {isCooperative ? 'Cooperative' : 'Individual'} {isSeller ? 'Seller' : 'Buyer'} · Need a human? Email velogrowescrow@gmail.com
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}