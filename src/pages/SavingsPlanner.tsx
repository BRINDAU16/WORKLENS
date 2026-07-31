import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useInView } from 'framer-motion';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
  IndianRupee, PiggyBank, Target, TrendingUp, Fuel,
  Wrench, Bike, ShieldCheck, Calculator, Sparkles,
  AlertTriangle, CheckCircle2, ChevronRight, Calendar,
  ArrowUpRight, ArrowDownRight, Wallet, HeartPulse,
  ReceiptIndianRupee, Landmark, ChevronDown,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Indian currency formatting helpers
// ─────────────────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.max(0, n));

const fmtCompact = (n: number) => {
  if (n >= 10_00_000) return `₹${(n / 10_00_000).toFixed(2)}L`;
  if (n >= 1_00_000)  return `₹${(n / 1_00_000).toFixed(1)}L`;
  if (n >= 1_000)     return `₹${(n / 1_000).toFixed(1)}K`;
  return `₹${n}`;
};

// strip commas/symbols for display inside inputs
const numStr = (n: number) => (n === 0 ? '' : String(n));

// ─────────────────────────────────────────────────────────────────────────────
// Animated number counter
// ─────────────────────────────────────────────────────────────────────────────
function AnimatedRupee({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: false });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 55, damping: 16 });
  const [display, setDisplay] = useState('₹0');

  useEffect(() => { mv.set(value); }, [mv, value]);
  useEffect(() =>
    spring.on('change', v =>
      setDisplay(fmt(Math.round(v)))
    ), [spring]);

  return <span ref={ref}>{display}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Framer variants
// ─────────────────────────────────────────────────────────────────────────────
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

// ─────────────────────────────────────────────────────────────────────────────
// Input field component
// ─────────────────────────────────────────────────────────────────────────────
interface InputFieldProps {
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  max?: number;
  accentColor?: string;
}

function InputField({
  label, sublabel, icon, value, onChange, placeholder = '0', accentColor = '#2E5BFF',
}: InputFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <motion.div whileHover={{ y: -1 }} className="group">
      <label className="block mb-1.5">
        <span className="text-[12px] font-semibold text-ink">{label}</span>
        {sublabel && <span className="text-[11px] text-ink-muted ml-1.5">{sublabel}</span>}
      </label>
      <div
        className={`flex items-center gap-2.5 bg-surface-card border rounded-2xl px-3.5 py-3 transition-all duration-150 ${
          focused
            ? 'border-brand-400 shadow-[0_0_0_3px_rgba(46,91,255,0.10)]'
            : 'border-surface-border hover:border-brand-200'
        }`}
      >
        <div
          className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${accentColor}14`, color: accentColor }}
        >
          {icon}
        </div>
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <span className="text-[13px] font-semibold text-ink-muted">₹</span>
          <input
            type="number"
            min={0}
            value={value === 0 && !focused ? '' : value}
            placeholder={focused ? '' : placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={e => onChange(Math.max(0, Number(e.target.value) || 0))}
            className="flex-1 bg-transparent text-[14px] font-semibold text-ink outline-none placeholder:text-ink-faint min-w-0"
          />
        </div>
        {value > 0 && (
          <span className="text-[11px] text-ink-muted font-medium flex-shrink-0">
            {fmtCompact(value)}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Suggestion card
// ─────────────────────────────────────────────────────────────────────────────
interface SuggestionProps {
  icon: React.ReactNode;
  color: string;
  bg: string;
  title: string;
  amount: number;
  pct: number;
  why: string;
  priority: 'high' | 'medium' | 'low';
  tip: string;
}

function SuggestionCard({ icon, color, bg, title, amount, pct, why, priority, tip }: SuggestionProps) {
  const [open, setOpen] = useState(false);
  const pBadge = {
    high:   'bg-danger-light text-danger-dark border-danger-muted',
    medium: 'bg-warn-light text-warn-dark border-warn-muted',
    low:    'bg-success-light text-success-dark border-success-muted',
  }[priority];

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -2, boxShadow: '0 12px 32px rgba(31,44,139,0.09)' }}
      className="bg-surface-card rounded-2xl border border-surface-border hover:border-brand-100 transition-all overflow-hidden"
    >
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setOpen(o => !o)}
      >
        <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ background: bg, color }}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13.5px] font-bold text-ink leading-snug">{title}</p>
            <span className={`flex-shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${pBadge}`}>
              {priority}
            </span>
          </div>
          <p className="text-[12px] text-ink-muted mt-0.5">{why}</p>
          <div className="flex items-center justify-between mt-2.5">
            <div>
              <span className="text-[17px] font-extrabold text-ink">{fmt(amount)}</span>
              <span className="text-[11px] text-ink-muted ml-1.5">/ month ({pct}%)</span>
            </div>
            <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={15} className="text-ink-muted" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-4 pb-3">
        <div className="w-full h-1.5 bg-surface-raised rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ background: color }}
          />
        </div>
      </div>

      {/* Expandable tip */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mx-4 mb-4 p-3 rounded-xl flex items-start gap-2"
              style={{ background: `${bg}` }}>
              <Sparkles size={13} style={{ color }} className="flex-shrink-0 mt-0.5" />
              <p className="text-[12px] leading-relaxed" style={{ color }}>{tip}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom pie tooltip
// ─────────────────────────────────────────────────────────────────────────────
const PieTip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-white border border-surface-border rounded-2xl shadow-card-hover px-3 py-2.5 text-xs">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.payload.fill }} />
        <p className="font-bold text-ink">{d.name}</p>
      </div>
      <p className="text-ink font-semibold">{fmt(d.value)}</p>
      <p className="text-ink-muted">{d.payload.pct}% of income</p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Projection chart data helper (12-month savings trajectory)
// ─────────────────────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildProjection(currentSavings: number, monthlySavings: number) {
  let balance = currentSavings;
  return MONTHS.map(month => {
    balance = balance + Math.max(0, monthlySavings);
    return { month, balance: Math.round(balance) };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Result stat card
// ─────────────────────────────────────────────────────────────────────────────
function ResultCard({
  label, value, sub, icon, color, bg, delta, deltaUp,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  delta?: string;
  deltaUp?: boolean;
}) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3, boxShadow: '0 14px 36px rgba(31,44,139,0.09)' }}
      className="bg-surface-card rounded-2xl border border-surface-border p-4 hover:border-brand-100 transition-all"
    >
      <div className="flex items-start justify-between mb-3">
        <p className="text-[11px] font-bold text-ink-muted uppercase tracking-wider leading-tight">{label}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: bg, color }}>
          {icon}
        </div>
      </div>
      <p className="text-[22px] font-extrabold text-ink tracking-tight leading-none">{value}</p>
      {sub && <p className="text-[11.5px] text-ink-muted mt-1">{sub}</p>}
      {delta && (
        <div className={`flex items-center gap-1 mt-1.5 text-[11px] font-bold ${deltaUp ? 'text-success-dark' : 'text-danger-dark'}`}>
          {deltaUp ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
          {delta}
        </div>
      )}
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function SavingsPlanner() {
  // ── Inputs ──
  const [income,        setIncome]        = useState(45000);
  const [expenses,      setExpenses]      = useState(18000);
  const [fuel,          setFuel]          = useState(3500);
  const [vehicleEMI,    setVehicleEMI]    = useState(4200);
  const [maintenance,   setMaintenance]   = useState(1200);
  const [currentSavings,setCurrentSavings]= useState(25000);
  const [goal,          setGoal]          = useState(200000);
  const [calculated,    setCalculated]    = useState(false);

  // ── Derived values ──
  const totalExpenses  = expenses + fuel + vehicleEMI + maintenance;
  const netSavings     = income - totalExpenses;
  const savingsPct     = income > 0 ? Math.round((netSavings / income) * 100) : 0;
  const remaining      = Math.max(0, goal - currentSavings);
  const monthsToGoal   = netSavings > 0 ? Math.ceil(remaining / netSavings) : Infinity;

  const completionDate = (() => {
    if (netSavings <= 0 || monthsToGoal === Infinity) return 'Not achievable';
    const d = new Date();
    d.setMonth(d.getMonth() + monthsToGoal);
    return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  })();

  // Pie data
  const pieData = [
    { name: 'Living Expenses', value: expenses,    pct: Math.round(expenses / income * 100),    fill: '#2E5BFF' },
    { name: 'Fuel',            value: fuel,         pct: Math.round(fuel / income * 100),         fill: '#FC8019' },
    { name: 'Vehicle EMI',     value: vehicleEMI,   pct: Math.round(vehicleEMI / income * 100),   fill: '#FF5B6E' },
    { name: 'Maintenance',     value: maintenance,  pct: Math.round(maintenance / income * 100),  fill: '#FFB547' },
    { name: 'Net Savings',     value: Math.max(0, netSavings), pct: Math.max(0, savingsPct),      fill: '#3DD598' },
  ].filter(d => d.value > 0);

  // 12-month projection
  const projection = buildProjection(currentSavings, netSavings);

  // Suggestions
  const suggestions: SuggestionProps[] = [
    {
      icon: <PiggyBank size={16} />,
      color: '#2E5BFF', bg: '#EEF3FF',
      title: 'Emergency Fund',
      amount: Math.round(income * 0.10),
      pct: 10,
      priority: 'high',
      why: '3–6 months of expenses for gig income security',
      tip: `Target ₹${fmtCompact(expenses * 4)}. Park it in a high-interest savings account (SBI Savings Max, HDFC) or liquid mutual fund. Automate ₹${fmtCompact(Math.round(income * 0.10))} every month on salary day.`,
    },
    {
      icon: <Bike size={16} />,
      color: '#FC8019', bg: '#FFF4EA',
      title: 'Bike Maintenance Fund',
      amount: Math.round(income * 0.04),
      pct: 4,
      priority: 'medium',
      why: 'Cover servicing, tyres, chain & brake pads quarterly',
      tip: `Build up ₹${fmtCompact(Math.round(income * 0.04) * 3)} over 3 months. A major service costs ₹3,000–6,000. Tyre replacement ₹2,500–4,500. Having a dedicated fund means you never skip safety-critical repairs.`,
    },
    {
      icon: <HeartPulse size={16} />,
      color: '#FF5B6E', bg: '#FFF0F2',
      title: 'Health Insurance',
      amount: Math.round(income * 0.03),
      pct: 3,
      priority: 'high',
      why: 'Gig workers have no employer health cover',
      tip: `A ₹5L individual health plan costs ₹8,000–14,000/year (₹700–1,200/month). Consider Star Health, Niva Bupa, or ICICI Lombard. Also add a ₹10L super top-up for ₹3,000–5,000/year more.`,
    },
    {
      icon: <ReceiptIndianRupee size={16} />,
      color: '#1F2C8B', bg: '#EEF1FF',
      title: 'Tax Savings (80C)',
      amount: Math.round(income * 0.05),
      pct: 5,
      priority: 'medium',
      why: 'Save up to ₹46,800 in tax via 80C deductions',
      tip: `Max out ₹1.5L/year via PPF (safe, 7.1% p.a.), ELSS mutual funds (market-linked, lock-in 3 years), or NSC. Even ₹${fmtCompact(Math.round(income * 0.05))} monthly builds ₹${fmtCompact(Math.round(income * 0.05) * 12)} in 12 months — fully deductible.`,
    },
  ];

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="px-5 lg:px-7 py-6 max-w-7xl mx-auto"
    >
      {/* ── Page header ── */}
      <motion.div variants={fadeUp} className="flex items-start justify-between mb-7">
        <div>
          <h1 className="text-[22px] font-extrabold text-ink tracking-tight">Savings Planner</h1>
          <p className="text-[13px] text-ink-muted mt-1">Plan your gig income, build long-term financial security.</p>
        </div>
        <div className="flex items-center gap-1.5 bg-surface-card border border-surface-border rounded-full px-3 py-1.5 shadow-xs">
          <Landmark size={12} style={{ color: '#2E5BFF' }} />
          <span className="text-[11.5px] font-semibold text-ink">Indian Rupee (₹)</span>
        </div>
      </motion.div>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* ── Left column: Input form ── */}
        <motion.div variants={fadeUp} className="xl:col-span-1">
          <div className="bg-surface-card rounded-3xl border border-surface-border shadow-card overflow-hidden">
            {/* Form header */}
            <div className="px-5 pt-5 pb-4 border-b border-surface-border"
              style={{ background: 'linear-gradient(135deg, #1F2C8B08, #2E5BFF05)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' }}>
                  <Calculator size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-[15px] font-bold text-ink">Your Finances</p>
                  <p className="text-[11.5px] text-ink-muted">Monthly · Bengaluru</p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Income section */}
              <div>
                <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest mb-3">Income</p>
                <InputField
                  label="Monthly Income"
                  sublabel="Total gig earnings"
                  icon={<IndianRupee size={13} />}
                  value={income}
                  onChange={setIncome}
                  placeholder="45000"
                  accentColor="#3DD598"
                />
              </div>

              {/* Expenses section */}
              <div>
                <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest mb-3">Monthly Expenses</p>
                <div className="space-y-3">
                  <InputField
                    label="Living Expenses"
                    sublabel="Rent, food, utilities"
                    icon={<Wallet size={13} />}
                    value={expenses}
                    onChange={setExpenses}
                    placeholder="18000"
                    accentColor="#2E5BFF"
                  />
                  <InputField
                    label="Fuel Expenses"
                    sublabel="Petrol / CNG"
                    icon={<Fuel size={13} />}
                    value={fuel}
                    onChange={setFuel}
                    placeholder="3500"
                    accentColor="#FC8019"
                  />
                  <InputField
                    label="Vehicle EMI"
                    sublabel="Bike / scooter loan"
                    icon={<Bike size={13} />}
                    value={vehicleEMI}
                    onChange={setVehicleEMI}
                    placeholder="4200"
                    accentColor="#FF5B6E"
                  />
                  <InputField
                    label="Maintenance"
                    sublabel="Servicing, repairs"
                    icon={<Wrench size={13} />}
                    value={maintenance}
                    onChange={setMaintenance}
                    placeholder="1200"
                    accentColor="#FFB547"
                  />
                </div>
              </div>

              {/* Goal section */}
              <div>
                <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest mb-3">Savings Goal</p>
                <div className="space-y-3">
                  <InputField
                    label="Current Savings"
                    sublabel="Money already saved"
                    icon={<PiggyBank size={13} />}
                    value={currentSavings}
                    onChange={setCurrentSavings}
                    placeholder="25000"
                    accentColor="#26B8FF"
                  />
                  <InputField
                    label="Target Goal"
                    sublabel="What you want to reach"
                    icon={<Target size={13} />}
                    value={goal}
                    onChange={setGoal}
                    placeholder="200000"
                    accentColor="#1F2C8B"
                  />
                </div>
              </div>

              {/* Calculate button */}
              <motion.button
                whileHover={{ scale: 1.02, boxShadow: '0 8px 28px rgba(46,91,255,0.30)' }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setCalculated(true)}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white text-[14px] font-bold transition-all mt-1"
                style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)' }}
              >
                <Calculator size={16} />
                Calculate Savings Plan
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* ── Right columns: Results ── */}
        <div className="xl:col-span-2 flex flex-col gap-5 min-w-0">
          {/* ── Result cards ── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <ResultCard
              label="Net Monthly Savings"
              value={fmt(Math.max(0, netSavings))}
              sub={netSavings < 0 ? `Deficit of ${fmt(Math.abs(netSavings))}` : 'After all expenses'}
              icon={<TrendingUp size={14} />}
              color={netSavings >= 0 ? '#3DD598' : '#FF5B6E'}
              bg={netSavings >= 0 ? '#E8FAF3' : '#FFF0F2'}
              delta={netSavings >= 0 ? 'Healthy surplus' : 'Reduce expenses'}
              deltaUp={netSavings >= 0}
            />
            <ResultCard
              label="Savings Rate"
              value={`${Math.max(0, savingsPct)}%`}
              sub={savingsPct >= 20 ? 'Excellent — above 20%' : savingsPct >= 10 ? 'Good — aim for 20%' : 'Low — cut expenses'}
              icon={<ShieldCheck size={14} />}
              color={savingsPct >= 20 ? '#3DD598' : savingsPct >= 10 ? '#FFB547' : '#FF5B6E'}
              bg={savingsPct >= 20 ? '#E8FAF3' : savingsPct >= 10 ? '#FFF8EC' : '#FFF0F2'}
            />
            <ResultCard
              label="Goal Completion"
              value={monthsToGoal === Infinity ? '—' : `${monthsToGoal} mo`}
              sub={completionDate}
              icon={<Calendar size={14} />}
              color="#2E5BFF"
              bg="#EEF3FF"
              delta={monthsToGoal < 12 ? 'Within this year!' : monthsToGoal < 24 ? 'Within 2 years' : undefined}
              deltaUp={monthsToGoal < 24}
            />
          </div>

          {/* ── Expense breakdown donut + projection chart ── */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Pie chart */}
            <motion.div
              variants={fadeUp}
              whileHover={{ y: -2 }}
              className="bg-surface-card rounded-3xl border border-surface-border p-5 shadow-card hover:shadow-card-hover transition-all"
            >
              <h3 className="text-[14px] font-bold text-ink mb-0.5">Expense Breakdown</h3>
              <p className="text-[11.5px] text-ink-muted mb-2">Where your income goes</p>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={76}
                    paddingAngle={3}
                    dataKey="value"
                    animationBegin={200}
                    animationDuration={800}
                  >
                    {pieData.map((d, i) => (
                      <Cell key={i} fill={d.fill} stroke="white" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-1">
                {pieData.map(d => (
                  <div key={d.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.fill }} />
                      <span className="text-[12px] font-medium text-ink">{d.name}</span>
                    </span>
                    <span className="text-[12px] text-ink-muted">{fmt(d.value)}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* 12-month projection chart */}
            <motion.div
              variants={fadeUp}
              whileHover={{ y: -2 }}
              className="bg-surface-card rounded-3xl border border-surface-border p-5 shadow-card hover:shadow-card-hover transition-all"
            >
              <h3 className="text-[14px] font-bold text-ink mb-0.5">12-Month Projection</h3>
              <p className="text-[11.5px] text-ink-muted mb-3">Savings trajectory</p>

              {/* Goal line indicator */}
              <div className="flex items-center gap-2 mb-3">
                <span className="w-4 h-0.5 rounded-full" style={{ background: '#1F2C8B' }} />
                <span className="text-[11px] text-ink-muted">Goal: {fmt(goal)}</span>
                {netSavings > 0 && monthsToGoal <= 12 && (
                  <span className="ml-auto text-[10px] font-bold text-success-dark bg-success-light px-2 py-0.5 rounded-full border border-success-muted">
                    ✓ Achievable!
                  </span>
                )}
              </div>

              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={projection} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                  <defs>
                    <linearGradient id="gSav" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3DD598" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#3DD598" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#8A94B0' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8A94B0' }}
                    axisLine={false} tickLine={false}
                    tickFormatter={v => fmtCompact(v)}
                  />
                  <Tooltip
                    formatter={(v: any) => [fmt(v), 'Savings']}
                    contentStyle={{
                      background: 'white', border: '1px solid #E8EDF5',
                      borderRadius: 12, fontSize: 12, boxShadow: '0 4px 16px rgba(31,44,139,0.08)',
                    }}
                  />
                  <Area
                    type="monotone" dataKey="balance" name="Balance"
                    stroke="#3DD598" strokeWidth={2.5}
                    fill="url(#gSav)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#3DD598' }}
                    animationDuration={900}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* ── AI Suggestions ── */}
          <motion.div variants={fadeUp}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[16px] font-bold text-ink">Smart Suggestions</h3>
                <p className="text-[12px] text-ink-muted mt-0.5">Personalised for Indian gig workers</p>
              </div>
              <div className="flex items-center gap-1.5 bg-gradient-to-r from-brand-50 to-accent-light border border-brand-100 rounded-full px-3 py-1.5">
                <Sparkles size={11} style={{ color: '#2E5BFF' }} />
                <span className="text-[11px] font-semibold text-brand-700">AI Powered</span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {suggestions.map(s => (
                <SuggestionCard key={s.title} {...s} />
              ))}
            </div>
          </motion.div>

          {/* ── Deficit warning ── */}
          <AnimatePresence>
            {netSavings < 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start gap-3 bg-danger-light border border-danger-muted rounded-2xl p-4"
              >
                <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[13.5px] font-bold text-ink">Monthly deficit of {fmt(Math.abs(netSavings))}</p>
                  <p className="text-[12.5px] text-ink-secondary mt-1 leading-relaxed">
                    Your expenses exceed your income by {fmt(Math.abs(netSavings))} this month.
                    Consider reducing living expenses or fuel costs, or increasing trips during peak hours
                    (6–9 AM, 12–2 PM, 6–10 PM) to boost earnings.
                  </p>
                </div>
              </motion.div>
            )}
            {netSavings >= 0 && calculated && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start gap-3 bg-success-light border border-success-muted rounded-2xl p-4"
              >
                <CheckCircle2 size={18} className="text-success-dark flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[13.5px] font-bold text-ink">
                    Great — saving {fmt(netSavings)} every month!
                  </p>
                  <p className="text-[12.5px] text-ink-secondary mt-1 leading-relaxed">
                    At this rate you'll reach your{' '}
                    <span className="font-bold text-ink">{fmt(goal)}</span> goal by{' '}
                    <span className="font-bold text-ink">{completionDate}</span>.
                    {savingsPct >= 20
                      ? ' Your savings rate is excellent — consider investing the surplus in mutual funds.'
                      : ' Try to increase your savings rate to 20%+ by reducing discretionary spending.'}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

const SUGGESTIONS_CONFIG = [
  {
    key: 'tax',
    icon: <ReceiptIndianRupee size={18} />,
    color: '#FF5B6E',
    bg: '#fff1f2',
    title: 'Tax Reserve (25%)',
    why: 'Self-employed gig workers must pay advance tax quarterly.',
    pct: 25,
    priority: 'high' as const,
    tip: 'Open a separate savings account and auto-transfer 25% of every payout. Pay advance tax in June, Sept, Dec, March to avoid penalties.',
  },
  {
    key: 'emergency',
    icon: <ShieldCheck size={18} />,
    color: '#2E5BFF',
    bg: '#eff3ff',
    title: 'Emergency Fund (15%)',
    why: 'Gig income is unpredictable — 3 months of expenses as buffer.',
    pct: 15,
    priority: 'high' as const,
    tip: 'Target ₹50,000–₹1,00,000 in a liquid FD or savings account. This covers bike repairs, medical emergencies, and slow months.',
  },
  {
    key: 'vehicle',
    icon: <Bike size={18} />,
    color: '#FFB547',
    bg: '#fffbeb',
    title: 'Vehicle Maintenance (10%)',
    why: 'Your bike is your income — service every 3,000 km.',
    pct: 10,
    priority: 'medium' as const,
    tip: 'Set aside ₹500–₹800/month for oil changes, tyres, and brake pads. A breakdown costs more than regular maintenance.',
  },
  {
    key: 'fuel',
    icon: <Fuel size={18} />,
    color: '#26B8FF',
    bg: '#f0fbff',
    title: 'Fuel Reserve (8%)',
    why: 'Petrol prices fluctuate — a buffer prevents cash crunches.',
    pct: 8,
    priority: 'medium' as const,
    tip: 'Pre-fill your tank at the start of each week. Avoid running low during peak hours — you lose earning time at petrol stations.',
  },
  {
    key: 'health',
    icon: <HeartPulse size={18} />,
    color: '#3DD598',
    bg: '#f0fdf4',
    title: 'Health Insurance (5%)',
    why: 'No employer coverage — you must self-insure.',
    pct: 5,
    priority: 'medium' as const,
    tip: 'PM-JAY (Ayushman Bharat) covers up to ₹5L/year for eligible workers. Also consider a ₹200–₹300/month top-up plan for outpatient care.',
  },
  {
    key: 'savings',
    icon: <Landmark size={18} />,
    color: '#8B5CF6',
    bg: '#f5f3ff',
    title: 'Long-term Savings (10%)',
    why: 'No PF or gratuity — you must build your own retirement corpus.',
    pct: 10,
    priority: 'low' as const,
    tip: 'Open a PPF account (₹500/year minimum, 7.1% tax-free returns) or invest in a simple index fund SIP. Start with ₹500/month.',
  },
];

const PIE_COLORS = ['#FF5B6E', '#2E5BFF', '#FFB547', '#26B8FF', '#3DD598', '#8B5CF6', '#94a3b8'];

