import { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useInView } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  IndianRupee, Upload, Bot, AlertTriangle, ShieldCheck,
  Star, ChevronRight, Sparkles, Target, Clock, Navigation,
  ArrowUpRight, ArrowDownRight, CheckCircle2, Flame,
  RefreshCw, BarChart3, Info, TrendingUp, Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  blrDeliveries, kpi, dailyBLR, platformStats, formatINR,
  WEEK_RANGE_LABEL, DATE_TODAY, todayDateString, nowTimeString,
} from '../utils/mockData';
import type { BLRDelivery } from '../types';
import WorkLensMap from '../components/map/WorkLensMap';

// ─────────────────────────────────────────────────────────────────────────────
// Animated counter
// ─────────────────────────────────────────────────────────────────────────────
function AnimatedNumber({ value, prefix = '', suffix = '', decimals = 0 }: {
  value: number; prefix?: string; suffix?: string; decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 60, damping: 16 });
  const [display, setDisplay] = useState('0');
  useEffect(() => { if (inView) mv.set(value); }, [inView, mv, value]);
  useEffect(() => spring.on('change', v => setDisplay(v.toFixed(decimals))), [spring, decimals]);
  return <span ref={ref}>{prefix}{display}{suffix}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Live greeting — time-aware, updates on each render
// ─────────────────────────────────────────────────────────────────────────────
function useLiveDateTime() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000); // update every minute
    return () => clearInterval(id);
  }, []);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr  = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr  = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const weekStr  = (() => {
    const d3 = new Date(now); d3.setDate(d3.getDate() - 3);
    const short = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `${short(d3)} – ${short(now)}, ${now.getFullYear()}`;
  })();
  return { greeting, dateStr, timeStr, weekStr, now };
}
// ─────────────────────────────────────────────────────────────────────────────
// Variants
// ─────────────────────────────────────────────────────────────────────────────
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };
const fadeUp  = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.38, ease: 'easeOut' as const } },
};

// ─────────────────────────────────────────────────────────────────────────────
// Chart tooltip
// ─────────────────────────────────────────────────────────────────────────────
const ChartTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-surface-border rounded-2xl shadow-card-hover px-3.5 py-2.5 text-xs min-w-[130px]">
      <p className="font-bold text-ink mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center justify-between gap-3 mb-1 last:mb-0">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-ink-muted">{p.name}</span>
          </span>
          <span className="font-semibold text-ink">{formatINR(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

const PieTip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-white border border-surface-border rounded-2xl shadow-card-hover px-3 py-2.5 text-xs">
      <p className="font-bold mb-1" style={{ color: d.payload.fill }}>{d.name}</p>
      <p className="text-ink font-semibold">{formatINR(d.value)}</p>
      <p className="text-ink-muted">{d.payload.jobs} jobs</p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Platform config
// ─────────────────────────────────────────────────────────────────────────────
const PLATFORM_COLORS: Record<string, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

// ─────────────────────────────────────────────────────────────────────────────
// Top stat cards — Dropify style with inline mini bar chart
// ─────────────────────────────────────────────────────────────────────────────
function StatTopCard({
  label, value, suffix, change, up, chartData, chartKey, color,
}: {
  label: string;
  value: number;
  suffix?: string;
  change: string;
  up: boolean;
  chartData: any[];
  chartKey: string;
  color: string;
}) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3, boxShadow: '0 12px 32px rgba(46,91,255,0.12)' }}
      className="bg-surface-card rounded-2xl border border-surface-border p-5 flex flex-col gap-3 shadow-card hover:border-brand-200 transition-all"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11.5px] font-semibold text-ink-muted mb-2">{label}</p>
          <div className="flex items-end gap-2">
            <p className="text-[28px] font-extrabold text-ink tracking-tight leading-none">
              <AnimatedNumber value={value} />
            </p>
            {suffix && <span className="text-[14px] font-bold text-ink-secondary mb-0.5">{suffix}</span>}
          </div>
          <div className={`flex items-center gap-1 mt-1.5 text-[11.5px] font-semibold ${up ? 'text-success' : 'text-danger'}`}>
            {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {change}
          </div>
        </div>
        {/* Mini bar chart */}
        <div className="flex-shrink-0 w-[90px] h-[48px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barSize={6} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              <Bar dataKey={chartKey} radius={[3, 3, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={i === chartData.length - 1 ? color : `${color}55`}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero Card — full width, purple gradient
// ─────────────────────────────────────────────────────────────────────────────
function HeroCard({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const fairness = kpi.fairnessScore;
  const fairColor = fairness >= 80 ? '#10b981' : fairness >= 60 ? '#f59e0b' : '#ef4444';
  const { greeting, dateStr, timeStr } = useLiveDateTime();

  return (
    <motion.div
      variants={fadeUp}
      className="relative overflow-hidden rounded-2xl text-white p-6"
      style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 60%, #26B8FF 100%)' }}
    >
      {/* Decorative circles */}
      <div className="pointer-events-none absolute -top-10 -right-10 w-52 h-52 rounded-full opacity-[0.12]"
        style={{ background: 'white', filter: 'blur(30px)' }} />
      <div className="pointer-events-none absolute bottom-0 left-1/3 w-36 h-36 rounded-full opacity-[0.10]"
        style={{ background: '#26B8FF', filter: 'blur(24px)' }} />

      {/* AI badge */}
      <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-white/20 backdrop-blur-sm border border-white/25 rounded-full px-3 py-1.5">
        <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 2 }}
          className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
        <Sparkles size={11} className="text-white" />
        <span className="text-[11px] font-semibold">AI Active</span>
      </div>

      {/* Greeting */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center border border-white/25 backdrop-blur-sm">
          <Zap size={18} strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-[15px] font-bold">{greeting}, Demo 👋</p>
          <p className="text-[12px] text-purple-200 mt-0.5">{dateStr} · {timeStr} · Bengaluru</p>        </div>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: "Today's Earnings", val: kpi.todayEarnings, delta: '+8.4%', up: true,  pre: '₹' },
          { label: 'Net Earnings',     val: kpi.netEarnings,   delta: '+9.3%', up: true,  pre: '₹' },
          { label: 'Fairness Score',   val: fairness,          delta: '+3.7%', up: true,  suf: '/100', color: fairColor },
        ].map(({ label, val, delta, up, pre = '', suf = '', color = 'white' }) => (
          <div key={label} className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-4">
            <p className="text-[10px] font-bold text-purple-200 uppercase tracking-widest mb-2">{label}</p>
            <p className="text-[24px] font-extrabold tracking-tight leading-none" style={{ color }}>
              {pre}<AnimatedNumber value={val} />{suf}
            </p>
            <p className={`flex items-center gap-0.5 text-[11px] font-bold mt-1 ${up ? 'text-emerald-300' : 'text-red-300'}`}>
              {up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}{delta}
              <span className="text-purple-300 font-normal ml-0.5">vs yesterday</span>
            </p>
          </div>
        ))}
      </div>

      {/* AI recommendation */}
      <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-4 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Sparkles size={14} />
          </div>
          <div>
            <p className="text-[10.5px] font-bold text-purple-200 uppercase tracking-wider mb-1.5">AI Recommendation</p>
            <p className="text-[13px] font-medium leading-relaxed">
              {kpi.underpaidJobs} trips underpaid this week. Shifting to{' '}
              <span className="font-bold">Swiggy evening slots (6–9 PM)</span> could earn you an extra{' '}
              <span className="font-bold text-emerald-300">
                ₹{Math.round(kpi.weeklyEarnings * 0.12).toLocaleString('en-IN')}
              </span>{' '}
              this week.
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <motion.button whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }} whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/upload')}
          className="flex-1 flex items-center justify-center gap-2 bg-white text-brand-600 rounded-xl py-3 text-[13.5px] font-bold hover:bg-purple-50 transition-colors shadow-sm">
          <Upload size={15} />Upload Screenshot
        </motion.button>
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/assistant')}
          className="flex-1 flex items-center justify-center gap-2 bg-white/20 border border-white/25 backdrop-blur-sm text-white rounded-xl py-3 text-[13.5px] font-bold hover:bg-white/28 transition-colors">
          <Bot size={15} />Ask AI
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Table helpers
// ─────────────────────────────────────────────────────────────────────────────
function PlatformChip({ name }: { name: string }) {
  const color = PLATFORM_COLORS[name] ?? '#2E5BFF';
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold text-white" style={{ backgroundColor: color }}>
      {name}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = {
    completed: { cls: 'bg-success-light text-success-dark border-success-muted', icon: <CheckCircle2 size={10} />, label: 'Done' },
    active:    { cls: 'bg-brand-100 text-brand-600 border-brand-200',            icon: <RefreshCw size={10} className="animate-spin" />, label: 'Active' },
    cancelled: { cls: 'bg-danger-light text-danger-dark border-danger-muted',    icon: <AlertTriangle size={10} />, label: 'Cancelled' },
  }[status] ?? { cls: 'bg-surface-muted text-ink-muted border-surface-border', icon: null, label: status };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

function FScore({ score }: { score: number }) {
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex items-center justify-center w-7 h-7 rounded-full" style={{ background: `${color}1a` }}>
      <span className="text-[11px] font-extrabold" style={{ color }}>{score}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Recent Jobs Table
// ─────────────────────────────────────────────────────────────────────────────
const PAGE_SIZE = 8;
const FILTERS = ['All', 'Swiggy', 'Zomato', 'Uber', 'Ola', 'Rapido'];

function JobsTable() {
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('All');
  const filtered = filter === 'All' ? blrDeliveries : blrDeliveries.filter(d => d.platform === filter);
  const pageData = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const total = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <motion.div variants={fadeUp}
      className="bg-surface-card rounded-2xl border border-surface-border shadow-card overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-surface-border">
        <div>
          <h3 className="text-[15px] font-bold text-ink">Recent Deliveries</h3>
          <p className="text-[12px] text-ink-muted mt-0.5">{filtered.length} trips · Bengaluru</p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTERS.map(p => (
            <motion.button key={p} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => { setFilter(p); setPage(0); }}
              className={`px-3 py-1.5 rounded-xl text-[11.5px] font-semibold transition-all ${
                filter === p ? 'text-white shadow-sm' : 'bg-surface-muted text-ink-secondary hover:bg-surface-raised'
              }`}
              style={filter === p ? { background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' } : {}}>
              {p}
            </motion.button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-surface-border">
              {['Platform', 'Route', 'Fare', 'Distance', 'Fairness', 'Peak', 'Status'].map(h => (
                <th key={h} className="text-left px-5 py-3 text-[10.5px] font-semibold text-ink-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.map((job: BLRDelivery, i) => (
              <motion.tr key={job.id}
                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.025 }}
                className={`border-b border-surface-border/50 hover:bg-surface-raised transition-colors ${job.underpaid ? 'bg-danger-light/10' : ''}`}
              >
                <td className="px-5 py-3.5"><PlatformChip name={job.platform} /></td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5 text-[12px] max-w-[200px]">
                    <span className="font-medium text-ink truncate">{job.pickup}</span>
                    <ChevronRight size={10} className="text-ink-faint flex-shrink-0" />
                    <span className="text-ink-secondary truncate">{job.drop}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`text-[13px] font-bold ${job.underpaid ? 'text-danger' : 'text-ink'}`}>{formatINR(job.fare)}</span>
                  {job.underpaid && <p className="text-[10px] text-danger-dark font-medium">−{formatINR(job.expectedFare - job.fare)}</p>}
                </td>
                <td className="px-5 py-3.5 text-[12.5px] text-ink-secondary whitespace-nowrap">{job.distance} km</td>
                <td className="px-5 py-3.5"><FScore score={job.fairnessScore} /></td>
                <td className="px-5 py-3.5">
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                    job.peakSlot === 'morning' ? 'bg-amber-50 text-amber-700' :
                    job.peakSlot === 'lunch'   ? 'bg-orange-50 text-orange-700' :
                    job.peakSlot === 'evening' ? 'bg-purple-50 text-purple-700' :
                    job.peakSlot === 'night'   ? 'bg-slate-800 text-slate-200' :
                    'bg-surface-muted text-ink-muted'
                  }`}>
                    {job.peakSlot.charAt(0).toUpperCase() + job.peakSlot.slice(1)}
                  </span>
                </td>
                <td className="px-5 py-3.5"><StatusBadge status={job.status} /></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-5 py-3.5 border-t border-surface-border">
        <p className="text-[11.5px] text-ink-muted">
          {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
        </p>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            className="px-3 py-1.5 text-[11.5px] rounded-xl border border-surface-border text-ink-secondary hover:bg-surface-raised disabled:opacity-40 transition-all">Prev</button>
          {Array.from({ length: Math.min(total, 5) }).map((_, i) => (
            <button key={i} onClick={() => setPage(i)}
              className={`w-7 h-7 text-[11.5px] rounded-xl font-semibold transition-all ${i === page ? 'text-white' : 'text-ink-muted hover:bg-surface-muted'}`}
              style={i === page ? { background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' } : {}}>
              {i + 1}
            </button>
          ))}
          <button onClick={() => setPage(p => Math.min(total - 1, p + 1))} disabled={page === total - 1}
            className="px-3 py-1.5 text-[11.5px] rounded-xl border border-surface-border text-ink-secondary hover:bg-surface-raised disabled:opacity-40 transition-all">Next</button>
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Right panel — AI insights
// ─────────────────────────────────────────────────────────────────────────────
function InsightsPanel() {
  return (
    <div className="flex flex-col gap-4">
      {/* Weekly summary */}
      <motion.div variants={fadeUp} whileHover={{ y: -2 }}
        className="bg-surface-card rounded-2xl border border-surface-border p-4 hover:border-brand-200 hover:shadow-card-hover transition-all">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-brand-100 flex items-center justify-center">
            <BarChart3 size={13} className="text-brand-600" />
          </div>
          <p className="text-[13px] font-bold text-ink">Weekly Summary</p>
        </div>
        <p className="text-[12.5px] text-ink-secondary leading-relaxed">
          Earned <span className="font-bold text-ink">{formatINR(kpi.weeklyEarnings)}</span> across{' '}
          <span className="font-bold text-ink">{kpi.jobsCompleted} trips</span> in{' '}
          <span className="font-bold text-ink">{kpi.hoursWorked}h</span>. Net:{' '}
          <span className="font-bold text-success">{formatINR(kpi.netEarnings)}</span>.
        </p>
        <div className="grid grid-cols-3 gap-2 mt-3">
          {[
            { val: kpi.jobsCompleted, label: 'Trips' },
            { val: `${kpi.hoursWorked}h`, label: 'Hours' },
            { val: `₹${kpi.avgEarningsPerKm}`, label: '/ km' },
          ].map(({ val, label }) => (
            <div key={label} className="bg-surface-raised rounded-xl p-2.5 text-center">
              <p className="text-[14px] font-extrabold text-ink">{val}</p>
              <p className="text-[9px] text-ink-muted font-semibold uppercase tracking-wider mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Suggestions */}
      <motion.div variants={fadeUp} whileHover={{ y: -2 }}
        className="bg-surface-card rounded-2xl border border-surface-border p-4 hover:border-brand-200 hover:shadow-card-hover transition-all">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-brand-100 flex items-center justify-center">
            <Sparkles size={13} className="text-brand-500" />
          </div>
          <p className="text-[13px] font-bold text-ink">AI Suggestions</p>
        </div>
        <div className="space-y-2.5">
          {[
            { icon: <Flame size={11} />,      color: '#FC8019', text: 'Swiggy lunch slots pay ₹18 more avg. Try 12–2 PM.' },
            { icon: <Navigation size={11} />, color: '#2E5BFF', text: 'Koramangala → Whitefield has best ₹/km ratio.' },
            { icon: <Clock size={11} />,      color: '#10b981', text: "Take a 30-min break — you've been on for 4.5h." },
          ].map((s, i) => (
            <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-raised">
              <div className="w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: `${s.color}18`, color: s.color }}>{s.icon}</div>
              <p className="text-[12px] text-ink-secondary leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Safety */}
      <motion.div variants={fadeUp} whileHover={{ y: -2 }}
        className="bg-danger-light rounded-2xl border border-danger-muted p-4 hover:shadow-card-hover transition-all">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-danger/15 flex items-center justify-center">
            <ShieldCheck size={13} className="text-danger" />
          </div>
          <p className="text-[13px] font-bold text-ink">Safety Alerts</p>
          <span className="ml-auto text-[10px] font-bold text-white bg-danger px-2 py-0.5 rounded-full">
            {kpi.underpaidJobs} flagged
          </span>
        </div>
        <div className="space-y-2">
          {[
            { icon: <AlertTriangle size={11} className="text-danger" />, msg: 'Swiggy base pay dropped below ₹25 on 4 trips.' },
            { icon: <Info size={11} style={{ color: '#f59e0b' }} />,     msg: 'Customer asked to cancel on-app & pay cash.' },
          ].map((a, i) => (
            <div key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-white/70">
              <span className="flex-shrink-0 mt-0.5">{a.icon}</span>
              <p className="text-[12px] text-ink-secondary">{a.msg}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Goal */}
      <motion.div variants={fadeUp} whileHover={{ y: -2 }}
        className="bg-surface-card rounded-2xl border border-surface-border p-4 hover:border-brand-200 hover:shadow-card-hover transition-all">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-success-light flex items-center justify-center">
            <Target size={13} className="text-success-dark" />
          </div>
          <p className="text-[13px] font-bold text-ink">Weekly Goal</p>
          <span className="ml-auto text-[11px] font-bold text-success-dark">74%</span>
        </div>
        <div className="w-full bg-surface-raised rounded-full h-1.5 overflow-hidden mb-2.5">
          <motion.div initial={{ width: 0 }} animate={{ width: '74%' }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.8 }}
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #2E5BFF, #26B8FF)' }} />
        </div>
        <div className="flex justify-between text-[11px]">
          <span className="text-ink-muted">{formatINR(kpi.weeklyEarnings)} earned</span>
          <span className="font-semibold text-ink">Goal: {formatINR(42000)}</span>
        </div>
      </motion.div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main DashboardV2
// ─────────────────────────────────────────────────────────────────────────────
export default function DashboardV2() {
  const navigate = useNavigate();
  const { weekStr } = useLiveDateTime();

  // Mini chart data
  const barData = dailyBLR.map(d => ({ day: d.day, earnings: d.earnings, net: d.net, jobs: d.jobs }));

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* ── Main scrollable content ── */}
      <motion.div
        className="flex-1 overflow-y-auto px-5 lg:px-6 py-5 min-w-0"
        variants={stagger} initial="hidden" animate="visible"
      >

        {/* ── 3 stat cards with mini bar charts (Dropify top row) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <StatTopCard
            label="This month earnings"
            value={kpi.monthlyEarnings}
            suffix="₹"
            change="+25% vs last month"
            up chartData={barData} chartKey="earnings" color="#2E5BFF"
          />
          <StatTopCard
            label="Weekly net earnings"
            value={kpi.netEarnings}
            suffix="₹"
            change="+9.3% after all costs"
            up chartData={barData} chartKey="net" color="#2E5BFF"
          />
          <StatTopCard
            label="Trips completed"
            value={kpi.jobsCompleted}
            change="+7.5% this week"
            up chartData={barData} chartKey="jobs" color="#26B8FF"
          />
        </div>

        {/* ── Hero card ── */}
        <div className="mb-5">
          <HeroCard navigate={navigate} />
        </div>

        <motion.div variants={fadeUp} className="mb-5">
          <div className="mb-3">
            <h2 className="text-[15px] font-bold text-ink">Bengaluru Job Map</h2>
            <p className="mt-0.5 text-[11.5px] text-ink-muted">Live fairness view across today’s trips</p>
          </div>
          <WorkLensMap />
        </motion.div>

        {/* ── Charts row ── */}
        <div className="grid lg:grid-cols-5 gap-4 mb-5">
          {/* Weekly Earnings trend */}
          <motion.div variants={fadeUp} whileHover={{ y: -3 }}
            className="lg:col-span-3 bg-surface-card rounded-2xl border border-surface-border p-5 shadow-card hover:border-brand-200 hover:shadow-card-hover transition-all">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-bold text-ink">Weekly Earnings Trend</h3>
                <p className="text-[11.5px] text-ink-muted mt-0.5">Gross vs Net · last 7 days</p>
              </div>
              <div className="flex gap-4 text-[11px] text-ink-muted">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full inline-block bg-brand-500" />Gross
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full inline-block bg-success" />Net
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={dailyBLR} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                <defs>
                  <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#2E5BFF" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2E5BFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gN" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3e8ff" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="earnings" name="Gross" stroke="#2E5BFF" strokeWidth={2.5}
                  fill="url(#gG)" dot={{ r: 3, fill: '#2E5BFF', strokeWidth: 0 }} activeDot={{ r: 5 }} animationDuration={900} />
                <Area type="monotone" dataKey="net" name="Net" stroke="#10b981" strokeWidth={2.5}
                  fill="url(#gN)" dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 5 }} animationDuration={900} animationBegin={150} />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Platform Distribution */}
          <motion.div variants={fadeUp} whileHover={{ y: -3 }}
            className="lg:col-span-2 bg-surface-card rounded-2xl border border-surface-border p-5 shadow-card hover:border-brand-200 hover:shadow-card-hover transition-all">
            <h3 className="text-[14px] font-bold text-ink mb-0.5">Platform Split</h3>
            <p className="text-[11.5px] text-ink-muted mb-3">Weekly earnings share</p>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={platformStats} cx="50%" cy="50%" innerRadius={42} outerRadius={66}
                  paddingAngle={3} dataKey="value" nameKey="name" animationBegin={200} animationDuration={800}>
                  {platformStats.map(p => (
                    <Cell key={p.name} fill={p.color} stroke="white" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<PieTip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-1">
              {platformStats.map(p => (
                <div key={p.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                    <span className="text-[12px] font-medium text-ink">{p.name}</span>
                  </span>
                  <span className="text-[12px] text-ink-muted">{formatINR(p.value)}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Recent Jobs Table ── */}
        <JobsTable />
      </motion.div>

      {/* ── Right panel: Map + Insights ── */}
      <motion.aside
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.42, delay: 0.12 }}
        className="hidden xl:flex flex-col w-[296px] flex-shrink-0 border-l border-surface-border overflow-y-auto bg-surface-card/40"
      >
        {/* Insights */}
        <motion.div className="flex-1 px-4 py-4" variants={stagger} initial="hidden" animate="visible">
          <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest mb-3 px-0.5">AI Intelligence</p>
          <InsightsPanel />
        </motion.div>
      </motion.aside>
    </div>
  );
}