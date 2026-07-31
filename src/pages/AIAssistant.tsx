import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Sparkles, MapPin, ChevronRight, RefreshCw } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { getAIResponse, defaultContext } from '../services/aiAssistant';
import type { TripContext } from '../services/aiAssistant';
import { blrDeliveries, formatINR } from '../utils/mockData';
import AIEarningsExplainer from '../components/AIEarningsExplainer';
import type { ChatMessage } from '../types';

// ── Suggestion chips ──────────────────────────────────────────────────────────
const SUGGESTIONS = [
  'Was my last fare fair?',
  'How much did I actually earn after fuel?',
  'Should I accept this order?',
  'Should I raise a complaint?',
  'What are my rights as a gig worker?',
  'When are the best hours to work in Bengaluru?',
  'Tell me about Rapido vs Swiggy earnings',
  'Give me my weekly summary',
];

const PLATFORM_COLORS: Record<string, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

// ── Markdown-lite renderer (bold + bullet lines) ──────────────────────────────
function renderMessage(text: string) {
  return text.split('\n').map((line, i) => {
    // Bold: **text**
    const parts = line.split(/\*\*(.*?)\*\*/g).map((part, j) =>
      j % 2 === 1 ? <strong key={j} className="font-semibold text-ink">{part}</strong> : part
    );
    return <p key={i} className={line.startsWith('•') ? 'pl-1' : ''}>{parts}</p>;
  });
}

// ── Trip selector ─────────────────────────────────────────────────────────────
const recentTrips = blrDeliveries.filter(d => d.status === 'completed').slice(-5).reverse();

export default function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: '0',
    role: 'assistant',
    content: getAIResponse('hello'),
    timestamp: new Date(),
  }]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [ctx, setCtx]           = useState<TripContext>(defaultContext);
  const [showTrips, setShowTrips] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date() };
    setMessages(m => [...m, userMsg]);
    setInput('');
    setLoading(true);
    // Simulate slight thinking delay for UX
    await new Promise(r => setTimeout(r, 600 + Math.random() * 400));
    const reply = getAIResponse(text, ctx);
    setMessages(m => [...m, { id: (Date.now() + 1).toString(), role: 'assistant', content: reply, timestamp: new Date() }]);
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const selectTrip = (trip: typeof recentTrips[0]) => {
    setCtx({
      platform: trip.platform,
      fare:     trip.fare,
      distance: trip.distance,
      duration: trip.duration,
      pickup:   trip.pickup,
      drop:     trip.drop,
      time:     trip.time,
      date:     trip.date,
    });
    setShowTrips(false);
    setMessages(m => [...m, {
      id: Date.now().toString(),
      role: 'assistant',
      content: `✅ Context switched to your ${trip.platform} trip on ${trip.date} — ${trip.pickup} → ${trip.drop} (${trip.distance} km, ${formatINR(trip.fare)}). Ask me anything about this trip!`,
      timestamp: new Date(),
    }]);
  };

  const reset = () => {
    setMessages([{ id: '0', role: 'assistant', content: getAIResponse('hello'), timestamp: new Date() }]);
    setCtx(defaultContext);
    setInput('');
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-[calc(100vh-7rem)] gap-4 px-5 py-5 lg:px-6">
      <PageHeader
        title="AI Assistant"
        subtitle="Ask anything about your fares, earnings, rights, and Bengaluru gig work."
        actions={
          <button onClick={reset} className="btn-ghost flex items-center gap-1.5 text-xs">
            <RefreshCw size={13} /> New chat
          </button>
        }
      />

      <div className="flex flex-1 gap-4 min-h-0">
        {/* ── Chat panel ── */}
        <div className="flex-1 flex flex-col card overflow-hidden min-h-0">

          {/* Active trip context bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-surface-border bg-surface-raised">
            <div className="flex items-center gap-2 text-xs text-ink-secondary">
              <MapPin size={12} className="text-brand-500" />
              <span>Context:</span>
              <span className="font-semibold px-2 py-0.5 rounded-full text-white text-[11px]"
                style={{ backgroundColor: PLATFORM_COLORS[ctx.platform] }}>
                {ctx.platform}
              </span>
              <span className="text-ink-muted">{ctx.pickup} → {ctx.drop}</span>
              <span className="font-semibold text-ink">{formatINR(ctx.fare)}</span>
              <span className="text-ink-muted">· {ctx.distance} km · {ctx.date}</span>
            </div>
            <button onClick={() => setShowTrips(v => !v)}
              className="text-xs text-brand-600 hover:text-brand-700 font-semibold flex items-center gap-1">
              Switch trip <ChevronRight size={12} className={`transition-transform ${showTrips ? 'rotate-90' : ''}`} />
            </button>
          </div>

          {/* Trip switcher dropdown */}
          <AnimatePresence>
            {showTrips && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-surface-border">
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-surface-raised">
                  {recentTrips.map(trip => (
                    <button key={trip.id} onClick={() => selectTrip(trip)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all hover:border-brand-300 hover:bg-brand-50
                        ${ctx.platform === trip.platform && ctx.fare === trip.fare ? 'border-brand-400 bg-brand-50' : 'border-surface-border bg-surface-card hover:border-brand-200'}`}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="px-1.5 py-0.5 rounded-full text-white text-[10px] font-bold"
                          style={{ backgroundColor: PLATFORM_COLORS[trip.platform] }}>
                          {trip.platform}
                        </span>
                        <span className="text-ink-muted">{trip.date} · {trip.time}</span>
                      </div>
                      <p className="font-semibold text-ink truncate">{trip.pickup} → {trip.drop}</p>
                      <p className="text-ink-secondary mt-0.5">{formatINR(trip.fare)} · {trip.distance} km · {trip.duration} min</p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
            <AnimatePresence initial={false}>
              {messages.map(msg => (
                <motion.div key={msg.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5
                    ${msg.role === 'assistant' ? 'bg-brand-gradient' : 'bg-surface-muted'}`}>
                    {msg.role === 'assistant'
                      ? <Bot size={13} className="text-white" />
                      : <User size={13} className="text-ink-secondary" />}
                  </div>
                  <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed space-y-1
                    ${msg.role === 'assistant'
                      ? 'bg-surface-raised text-ink rounded-tl-sm border border-surface-border'
                      : 'bg-brand-gradient text-white rounded-tr-sm'}`}>
                    {msg.role === 'assistant' ? renderMessage(msg.content) : msg.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center">
                  <Bot size={13} className="text-white" />
                </div>
                <div className="bg-surface-raised border border-surface-border rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center">
                    {[0, 1, 2].map(i => (
                      <motion.div key={i} className="w-1.5 h-1.5 bg-brand-400 rounded-full"
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, delay: i * 0.15, duration: 0.55 }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div className="px-4 pb-2">
              <p className="text-[11px] text-ink-muted mb-2 flex items-center gap-1">
                <Sparkles size={11} className="text-brand-400" /> Try asking
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.slice(0, 5).map(s => (
                  <button key={s} onClick={() => send(s)}
                    className="text-xs px-3 py-1.5 bg-surface-raised hover:bg-brand-50 hover:text-brand-700 text-ink-secondary rounded-full border border-surface-border hover:border-brand-200 transition-all">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-surface-border">
            <form onSubmit={e => { e.preventDefault(); send(input); }} className="flex gap-2">
              <input ref={inputRef}
                className="input flex-1 text-sm"
                placeholder="Ask about your fare, earnings, rights, best hours…"
                value={input}
                onChange={e => setInput(e.target.value)}
                disabled={loading}
              />
              <button type="submit" disabled={!input.trim() || loading}
                className="btn-primary px-3 disabled:opacity-40">
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>

        {/* ── Right panel: quick questions ── */}
        <div className="hidden xl:flex flex-col w-64 gap-3">
          <div className="card p-4">
            <p className="label-xs mb-3">Quick Questions</p>
            <div className="space-y-1.5">
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)}
                  className="w-full text-left text-xs px-3 py-2 rounded-xl text-ink-secondary hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 border border-transparent transition-all">
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <p className="label-xs mb-3">Current Context</p>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Platform</span>
                <span className="font-semibold px-2 py-0.5 rounded-full text-white text-[10px]"
                  style={{ backgroundColor: PLATFORM_COLORS[ctx.platform] }}>
                  {ctx.platform}
                </span>
              </div>
              {[
                ['Fare', formatINR(ctx.fare)],
                ['Distance', `${ctx.distance} km`],
                ['Duration', `${ctx.duration} min`],
                ['Date', ctx.date],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-ink-muted">{k}</span>
                  <span className="font-medium text-ink">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <AIEarningsExplainer
            trip={{
              platform: ctx.platform,
              distance: ctx.distance,
              duration: ctx.duration,
              fare: ctx.fare,
              expectedFare: Math.round(ctx.distance * 13 + ctx.duration * 1.5 + 35),
              pickup: ctx.pickup,
              drop: ctx.drop,
            }}
          />
        </div>
      </div>
    </motion.div>
  );
}
