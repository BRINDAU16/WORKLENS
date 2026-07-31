import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  Fuel, Wrench, Smartphone, Clock, Receipt, Sparkles,
  TrendingDown, CheckCircle2, AlertTriangle, ArrowRight,
  RefreshCw, DollarSign, Wallet, ShieldAlert, Bike, Car,
  Zap, Info, Lightbulb, ChevronRight, HelpCircle
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types & Helpers
// ─────────────────────────────────────────────────────────────────────────────
type TimePeriod = 'daily' | 'weekly' | 'monthly' | 'annual';

interface PresetProfile {
  id: string;
  name: string;
  role: string;
  icon: typeof Bike;
  grossDaily: number;
  distanceKm: number;
  fuelPrice: number;
  fuelEfficiency: number; // km per L or km per kWh
  wearRatePerKm: number;  // ₹ per km
  phoneMonthly: number;
  waitHours: number;
  hourlyRate: number;
  commissionPct: number;
  fixedFeePerOrder: number;
  ordersPerDay: number;
}

const PRESETS: PresetProfile[] = [
  {
    id: 'zomato_swiggy',
    name: 'Food Delivery Exec',
    role: 'Bike (Petrol)',
    icon: Bike,
    grossDaily: 1500,
    distanceKm: 85,
    fuelPrice: 102,
    fuelEfficiency: 42,
    wearRatePerKm: 0.85,
    phoneMonthly: 349,
    waitHours: 2.2,
    hourlyRate: 80,
    commissionPct: 18,
    fixedFeePerOrder: 3,
    ordersPerDay: 16,
  },
  {
    id: 'uber_cab',
    name: 'Ride-Share Driver',
    role: 'Cab / Sedan (CNG)',
    icon: Car,
    grossDaily: 3600,
    distanceKm: 175,
    fuelPrice: 90,
    fuelEfficiency: 19,
    wearRatePerKm: 2.20,
    phoneMonthly: 499,
    waitHours: 2.8,
    hourlyRate: 120,
    commissionPct: 22,
    fixedFeePerOrder: 0,
    ordersPerDay: 12,
  },
  {
    id: 'rapido_ev',
    name: 'Bike Taxi Driver',
    role: 'EV Scooter',
    icon: Zap,
    grossDaily: 1300,
    distanceKm: 75,
    fuelPrice: 4.5, // per kWh
    fuelEfficiency: 35, // km per kWh
    wearRatePerKm: 0.45,
    phoneMonthly: 299,
    waitHours: 1.5,
    hourlyRate: 75,
    commissionPct: 15,
    fixedFeePerOrder: 2,
    ordersPerDay: 14,
  },
  {
    id: 'porter_logistics',
    name: 'Courier & Logistics',
    role: 'Commercial Van',
    icon: Car,
    grossDaily: 4200,
    distanceKm: 140,
    fuelPrice: 92,
    fuelEfficiency: 13,
    wearRatePerKm: 3.10,
    phoneMonthly: 599,
    waitHours: 1.8,
    hourlyRate: 140,
    commissionPct: 12,
    fixedFeePerOrder: 15,
    ordersPerDay: 8,
  },
];

const PERIOD_MULTIPLIERS: Record<TimePeriod, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
  annual: 365,
};

const PERIOD_LABELS: Record<TimePeriod, string> = {
  daily: 'Per Day',
  weekly: 'Per Week',
  monthly: 'Per Month',
  annual: 'Per Year',
};

const fmtINR = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));

const fmtPct = (n: number) => `${n.toFixed(1)}%`;

// Animation variants
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariant = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

export default function HiddenCostCalculator() {
  // Period Selection
  const [period, setPeriod] = useState<TimePeriod>('monthly');

  // Input states (stored as Daily values for core engine)
  const [grossDaily, setGrossDaily] = useState<number>(1500);
  const [distanceKm, setDistanceKm] = useState<number>(85);
  const [fuelPrice, setFuelPrice] = useState<number>(102);
  const [fuelEfficiency, setFuelEfficiency] = useState<number>(42);
  const [wearRatePerKm, setWearRatePerKm] = useState<number>(0.85);
  const [phoneMonthly, setPhoneMonthly] = useState<number>(349);
  const [waitHours, setWaitHours] = useState<number>(2.2);
  const [hourlyRate, setHourlyRate] = useState<number>(80);
  const [commissionPct, setCommissionPct] = useState<number>(18);
  const [fixedFeePerOrder, setFixedFeePerOrder] = useState<number>(3);
  const [ordersPerDay, setOrdersPerDay] = useState<number>(16);

  // Active preset tag
  const [activePreset, setActivePreset] = useState<string>('zomato_swiggy');

  // Simulation checklist states (for AI Recommendation card)
  const [appliedTips, setAppliedTips] = useState<{ [key: string]: boolean }>({
    fuel_opt: false,
    wait_opt: false,
    maint_opt: false,
    tax_opt: false,
  });

  // Load preset function
  const applyPreset = (preset: PresetProfile) => {
    setActivePreset(preset.id);
    setGrossDaily(preset.grossDaily);
    setDistanceKm(preset.distanceKm);
    setFuelPrice(preset.fuelPrice);
    setFuelEfficiency(preset.fuelEfficiency);
    setWearRatePerKm(preset.wearRatePerKm);
    setPhoneMonthly(preset.phoneMonthly);
    setWaitHours(preset.waitHours);
    setHourlyRate(preset.hourlyRate);
    setCommissionPct(preset.commissionPct);
    setFixedFeePerOrder(preset.fixedFeePerOrder);
    setOrdersPerDay(preset.ordersPerDay);
  };

  // Core Calculations (Daily base * multiplier)
  const multiplier = PERIOD_MULTIPLIERS[period];

  const calculations = useMemo(() => {
    // 1. Fuel Cost
    const dailyFuelCost = fuelEfficiency > 0 ? (distanceKm / fuelEfficiency) * fuelPrice : 0;
    const fuelCost = dailyFuelCost * multiplier;

    // 2. Vehicle Wear & Tear
    const dailyWearCost = distanceKm * wearRatePerKm;
    const wearCost = dailyWearCost * multiplier;

    // 3. Phone & Data Cost
    const dailyPhoneCost = phoneMonthly / 30;
    const phoneCost = dailyPhoneCost * multiplier;

    // 4. Waiting Time Opportunity Cost
    const dailyWaitCost = waitHours * hourlyRate;
    const waitCost = dailyWaitCost * multiplier;

    // 5. Platform Commission
    const dailyCommission = (grossDaily * (commissionPct / 100)) + (ordersPerDay * fixedFeePerOrder);
    const commissionCost = dailyCommission * multiplier;

    // Gross Revenue
    const grossEarnings = grossDaily * multiplier;

    // Total Hidden Operating Cost (Fuel + Wear + Phone + Wait)
    const hiddenOperatingCost = fuelCost + wearCost + phoneCost + waitCost;

    // Total Deductions including Platform Cut
    const totalDeductions = hiddenOperatingCost + commissionCost;

    // Net Earnings
    const netEarnings = grossEarnings - totalDeductions;

    // Percentages of Gross
    const netMarginPct = grossEarnings > 0 ? (netEarnings / grossEarnings) * 100 : 0;
    const hiddenCostPct = grossEarnings > 0 ? (hiddenOperatingCost / grossEarnings) * 100 : 0;
    const commissionPctOfGross = grossEarnings > 0 ? (commissionCost / grossEarnings) * 100 : 0;
    const totalDeductionsPct = grossEarnings > 0 ? (totalDeductions / grossEarnings) * 100 : 0;

    // Real Hourly Rate (assuming 8 active work hours + wait hours daily)
    const dailyTotalHours = 8 + waitHours;
    const realHourlyRate = dailyTotalHours > 0 ? (netEarnings / (dailyTotalHours * multiplier)) : 0;

    return {
      grossEarnings,
      fuelCost,
      wearCost,
      phoneCost,
      waitCost,
      commissionCost,
      hiddenOperatingCost,
      totalDeductions,
      netEarnings,
      netMarginPct,
      hiddenCostPct,
      commissionPctOfGross,
      totalDeductionsPct,
      realHourlyRate,
      dailyTotalHours,
    };
  }, [
    grossDaily, distanceKm, fuelPrice, fuelEfficiency, wearRatePerKm,
    phoneMonthly, waitHours, hourlyRate, commissionPct, fixedFeePerOrder,
    ordersPerDay, multiplier
  ]);

  // AI Savings Simulation Calculations
  const simulatedSavings = useMemo(() => {
    let monthlyFuelSaved = 0;
    let monthlyWaitSaved = 0;
    let monthlyWearSaved = 0;
    let monthlyTaxBenefit = 0;

    if (appliedTips.fuel_opt) {
      // 12% fuel optimization via route efficiency & pressure
      monthlyFuelSaved = (calculations.fuelCost / multiplier) * 30 * 0.12;
    }
    if (appliedTips.wait_opt) {
      // 40% wait time reduction by shifting peak hotspot zones
      monthlyWaitSaved = (calculations.waitCost / multiplier) * 30 * 0.40;
    }
    if (appliedTips.maint_opt) {
      // 15% wear reduction via scheduled maintenance
      monthlyWearSaved = (calculations.wearCost / multiplier) * 30 * 0.15;
    }
    if (appliedTips.tax_opt) {
      // Tax deduction benefit allowance
      monthlyTaxBenefit = 650; // flat estimated monthly tax offset benefit
    }

    const totalMonthlyBoost = monthlyFuelSaved + monthlyWaitSaved + monthlyWearSaved + monthlyTaxBenefit;
    const periodBoost = (totalMonthlyBoost / 30) * multiplier;

    return {
      monthlyFuelSaved,
      monthlyWaitSaved,
      monthlyWearSaved,
      monthlyTaxBenefit,
      totalMonthlyBoost,
      periodBoost,
      newNetEarnings: calculations.netEarnings + periodBoost,
      newMarginPct: calculations.grossEarnings > 0
        ? ((calculations.netEarnings + periodBoost) / calculations.grossEarnings) * 100
        : 0,
    };
  }, [appliedTips, calculations, multiplier]);

  // Chart Data for Pie / Donut Chart
  const chartData = [
    { name: 'Fuel Expense', value: Math.max(0, Math.round(calculations.fuelCost)), color: '#F59E0B' },
    { name: 'Wear & Tear', value: Math.max(0, Math.round(calculations.wearCost)), color: '#EF4444' },
    { name: 'Phone & Data', value: Math.max(0, Math.round(calculations.phoneCost)), color: '#8B5CF6' },
    { name: 'Waiting Time Loss', value: Math.max(0, Math.round(calculations.waitCost)), color: '#EC4899' },
    { name: 'Platform Cut', value: Math.max(0, Math.round(calculations.commissionCost)), color: '#2E5BFF' },
    { name: 'Net Take-Home Pay', value: Math.max(0, Math.round(calculations.netEarnings)), color: '#10B981' },
  ];

  // Primary Money Drainer Identification
  const topCostItem = useMemo(() => {
    const costs = [
      { name: 'Fuel Expenses', val: calculations.fuelCost, icon: Fuel, tip: 'Optimize delivery routes & keep tires properly inflated' },
      { name: 'Platform Commission', val: calculations.commissionCost, icon: Receipt, tip: 'Multi-app during surge hours & seek high-incentive shifts' },
      { name: 'Waiting Time Loss', val: calculations.waitCost, icon: Clock, tip: 'Relocate to high-density hubs during off-peak hours' },
      { name: 'Vehicle Wear & Tear', val: calculations.wearCost, icon: Wrench, tip: 'Perform periodic oil changes to prevent costly repairs' },
    ];
    costs.sort((a, b) => b.val - a.val);
    return costs[0];
  }, [calculations]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8"
    >
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* PAGE HEADER & PRESET SELECTOR */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md"
              style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)' }}
            >
              <TrendingDown size={22} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight flex items-center gap-3">
                Hidden Cost Calculator
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-600 border border-brand-200">
                  Real Earnings Audit
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                Expose fuel, vehicle wear, phone bills & unpaid waiting time to calculate your real net take-home pay.
              </p>
            </div>
          </div>
        </div>

        {/* Time Period Controls */}
        <div className="flex items-center gap-1.5 bg-surface-card p-1.5 rounded-2xl border border-surface-border shadow-xs self-start lg:self-auto">
          {(['daily', 'weekly', 'monthly', 'annual'] as TimePeriod[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all duration-150 ${
                period === p
                  ? 'bg-gradient-to-r from-brand-600 to-blue-600 text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink hover:bg-surface-muted'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* ── Preset Profiles Switcher ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
            <Zap size={14} className="text-brand-500" />
            Quick Presets (Select Worker Profile)
          </span>
          {activePreset !== 'custom' && (
            <span className="text-xs text-brand-600 font-medium">
              Preset active: {PRESETS.find(p => p.id === activePreset)?.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PRESETS.map((preset) => {
            const Icon = preset.icon;
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all duration-150 ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/50 shadow-sm ring-1 ring-brand-400'
                    : 'border-surface-border bg-surface-card hover:border-brand-200 hover:bg-surface-muted/50'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    isSelected
                      ? 'bg-brand-600 text-white'
                      : 'bg-surface-muted text-ink-secondary'
                  }`}
                >
                  <Icon size={18} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-bold truncate ${isSelected ? 'text-brand-900' : 'text-ink'}`}>
                    {preset.name}
                  </p>
                  <p className="text-[11px] text-ink-muted truncate">{preset.role}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* TOP SUMMARY METRICS CARDS */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Gross Revenue */}
        <motion.div
          variants={itemVariant}
          className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs hover:shadow-sm transition-shadow relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Gross Earnings</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Wallet size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-ink">{fmtINR(calculations.grossEarnings)}</p>
          <p className="text-[11px] text-ink-muted mt-1">
            Total fares generated {PERIOD_LABELS[period]}
          </p>
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
        </motion.div>

        {/* Platform Commission Cut */}
        <motion.div
          variants={itemVariant}
          className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs hover:shadow-sm transition-shadow relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Platform Cut</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Receipt size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-indigo-600">{fmtINR(calculations.commissionCost)}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-ink-muted">App commission & order fees</span>
            <span className="text-xs font-bold text-indigo-600">{fmtPct(calculations.commissionPctOfGross)}</span>
          </div>
        </motion.div>

        {/* Total Hidden Operating Costs */}
        <motion.div
          variants={itemVariant}
          className="p-5 rounded-2xl bg-surface-card border border-amber-200/60 bg-gradient-to-br from-amber-50/40 to-surface-card shadow-xs hover:shadow-sm transition-shadow relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-amber-800">Total Hidden Costs</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <ShieldAlert size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-700">{fmtINR(calculations.hiddenOperatingCost)}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-amber-700/80">Fuel + Wear + Phone + Wait</span>
            <span className="text-xs font-bold text-amber-700">{fmtPct(calculations.hiddenCostPct)}</span>
          </div>
        </motion.div>

        {/* Net Take-Home Earnings */}
        <motion.div
          variants={itemVariant}
          className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-emerald-100">Net Take-Home Pay</span>
            <div className="w-8 h-8 rounded-xl bg-white/20 text-white backdrop-blur-md flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-white">{fmtINR(calculations.netEarnings)}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-emerald-100/90">Real Hourly: ₹{Math.round(calculations.realHourlyRate)}/hr</span>
            <span className="text-xs font-extrabold bg-white/20 px-2 py-0.5 rounded-full text-white">
              {fmtPct(calculations.netMarginPct)} Margin
            </span>
          </div>
          <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-white/10 rounded-full blur-lg pointer-events-none" />
        </motion.div>
      </motion.div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* MAIN TWO-COLUMN SECTION: INPUT CARDS VS COST DISTRIBUTION CHART */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* ── LEFT 7 COLS: COST INPUT CARDS ── */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <Wrench size={18} className="text-brand-500" />
              Detailed Operating Inputs & Parameters
            </h2>
            <span className="text-xs text-ink-muted">Adjust sliders to calculate live impact</span>
          </div>

          {/* GROSS REVENUE & ORDERS INPUT */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4">
            <div className="flex items-center gap-3 border-b border-surface-border pb-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                <Wallet size={18} />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-ink">Gross Revenue & Daily Orders</h3>
                <p className="text-[11px] text-ink-muted">Gross daily earnings before any deductions</p>
              </div>
              <span className="text-sm font-black text-blue-600">₹{grossDaily} / day</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-ink flex justify-between mb-1">
                  <span>Gross Daily Revenue</span>
                  <span className="font-bold text-brand-600">₹{grossDaily}</span>
                </label>
                <input
                  type="range"
                  min={500}
                  max={10000}
                  step={100}
                  value={grossDaily}
                  onChange={(e) => {
                    setGrossDaily(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-ink flex justify-between mb-1">
                  <span>Daily Trips / Orders</span>
                  <span className="font-bold text-brand-600">{ordersPerDay} trips</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={40}
                  step={1}
                  value={ordersPerDay}
                  onChange={(e) => {
                    setOrdersPerDay(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* CARD 1: FUEL COST */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4 hover:border-amber-200 transition-colors">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <Fuel size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Fuel / Energy Expense</h3>
                  <p className="text-[11px] text-ink-muted">Distance, fuel price & vehicle mileage</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-amber-600">{fmtINR(calculations.fuelCost)}</span>
                <p className="text-[10px] text-ink-muted">{PERIOD_LABELS[period]}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Distance</span>
                  <span className="font-bold text-amber-700">{distanceKm} km/day</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={300}
                  step={5}
                  value={distanceKm}
                  onChange={(e) => {
                    setDistanceKm(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Fuel Price</span>
                  <span className="font-bold text-amber-700">₹{fuelPrice}/L</span>
                </label>
                <input
                  type="range"
                  min={3}
                  max={120}
                  step={1}
                  value={fuelPrice}
                  onChange={(e) => {
                    setFuelPrice(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Mileage</span>
                  <span className="font-bold text-amber-700">{fuelEfficiency} km/L</span>
                </label>
                <input
                  type="range"
                  min={8}
                  max={80}
                  step={1}
                  value={fuelEfficiency}
                  onChange={(e) => {
                    setFuelEfficiency(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* CARD 2: VEHICLE WEAR & TEAR */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4 hover:border-red-200 transition-colors">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
                  <Wrench size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Vehicle Wear & Tear</h3>
                  <p className="text-[11px] text-ink-muted">Engine oil, tire degradation, brake pads & service</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-red-600">{fmtINR(calculations.wearCost)}</span>
                <p className="text-[10px] text-ink-muted">{PERIOD_LABELS[period]}</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink flex justify-between mb-1">
                <span>Wear Cost Rate Per Km</span>
                <span className="font-bold text-red-600">₹{wearRatePerKm.toFixed(2)} / km</span>
              </label>
              <input
                type="range"
                min={0.20}
                max={5.00}
                step={0.05}
                value={wearRatePerKm}
                onChange={(e) => {
                  setWearRatePerKm(Number(e.target.value));
                  setActivePreset('custom');
                }}
                className="w-full accent-red-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
              />
              <p className="text-[11px] text-ink-muted mt-1.5">
                Calculated at {distanceKm * multiplier} total km over {period}: engine oil change every 3,000 km, tire replacement every 15,000 km, brake pads & depreciation allowance.
              </p>
            </div>
          </div>

          {/* CARD 3: PHONE / DATA COST */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4 hover:border-purple-200 transition-colors">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                  <Smartphone size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Phone & Mobile Data Cost</h3>
                  <p className="text-[11px] text-ink-muted">Recharge plan allocated for GPS navigation & calls</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-purple-600">{fmtINR(calculations.phoneCost)}</span>
                <p className="text-[10px] text-ink-muted">{PERIOD_LABELS[period]}</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink flex justify-between mb-1">
                <span>Monthly Mobile Bill / Plan</span>
                <span className="font-bold text-purple-600">₹{phoneMonthly} / mo</span>
              </label>
              <input
                type="range"
                min={149}
                max={1499}
                step={25}
                value={phoneMonthly}
                onChange={(e) => {
                  setPhoneMonthly(Number(e.target.value));
                  setActivePreset('custom');
                }}
                className="w-full accent-purple-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
              />
            </div>
          </div>

          {/* CARD 4: WAITING TIME COST */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4 hover:border-pink-200 transition-colors">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center flex-shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Waiting Time Opportunity Cost</h3>
                  <p className="text-[11px] text-ink-muted">Unpaid idle waiting at hotspots or restaurant queues</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-pink-600">{fmtINR(calculations.waitCost)}</span>
                <p className="text-[10px] text-ink-muted">{PERIOD_LABELS[period]}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Unpaid Wait Hours</span>
                  <span className="font-bold text-pink-600">{waitHours} hrs/day</span>
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={6.0}
                  step={0.1}
                  value={waitHours}
                  onChange={(e) => {
                    setWaitHours(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-pink-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Hourly Opportunity Rate</span>
                  <span className="font-bold text-pink-600">₹{hourlyRate}/hr</span>
                </label>
                <input
                  type="range"
                  min={40}
                  max={300}
                  step={5}
                  value={hourlyRate}
                  onChange={(e) => {
                    setHourlyRate(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-pink-500 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* CARD 5: PLATFORM COMMISSION */}
          <div className="p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs space-y-4 hover:border-blue-200 transition-colors">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                  <Receipt size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Platform Commission & Cut</h3>
                  <p className="text-[11px] text-ink-muted">App percentage cut + fixed per-trip fee</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-blue-600">{fmtINR(calculations.commissionCost)}</span>
                <p className="text-[10px] text-ink-muted">{PERIOD_LABELS[period]}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Commission Rate (%)</span>
                  <span className="font-bold text-blue-600">{commissionPct}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={35}
                  step={1}
                  value={commissionPct}
                  onChange={(e) => {
                    setCommissionPct(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-blue-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink flex justify-between mb-1">
                  <span>Fixed Fee Per Order</span>
                  <span className="font-bold text-blue-600">₹{fixedFeePerOrder}/order</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={fixedFeePerOrder}
                  onChange={(e) => {
                    setFixedFeePerOrder(Number(e.target.value));
                    setActivePreset('custom');
                  }}
                  className="w-full accent-blue-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                />
              </div>
            </div>
          </div>

        </div>

        {/* ── RIGHT 5 COLS: CHART & COST DISTRIBUTION BREAKDOWN ── */}
        <div className="lg:col-span-5 space-y-6">

          {/* DONUT CHART CARD */}
          <div className="p-6 rounded-3xl bg-surface-card border border-surface-border shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-ink">Earnings & Cost Distribution</h3>
                <p className="text-[11px] text-ink-muted">Where every rupee of gross revenue goes</p>
              </div>
              <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200">
                {PERIOD_LABELS[period]}
              </span>
            </div>

            {/* Recharts Donut Chart */}
            <div className="h-[240px] relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Amount']}
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      borderRadius: '12px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Donut Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] font-bold text-ink-muted uppercase tracking-widest">Net Margin</span>
                <span className="text-xl font-black text-emerald-600">{fmtPct(calculations.netMarginPct)}</span>
                <span className="text-[10px] text-ink-muted mt-0.5">{fmtINR(calculations.netEarnings)}</span>
              </div>
            </div>

            {/* Breakdown List */}
            <div className="space-y-2.5 pt-2 border-t border-surface-border">
              {chartData.map((item) => {
                const pct = calculations.grossEarnings > 0 ? (item.value / calculations.grossEarnings) * 100 : 0;
                return (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="font-semibold text-ink">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-ink">{fmtINR(item.value)}</span>
                      <span className="w-12 text-right font-medium text-ink-muted">{fmtPct(pct)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HIGHEST COST WARNING BADGE */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-amber-900">Highest Hidden Leakage: {topCostItem.name}</p>
              <p className="text-amber-800/90 mt-0.5">
                {topCostItem.name} accounts for {fmtINR(topCostItem.val)} ({fmtPct(calculations.grossEarnings > 0 ? (topCostItem.val / calculations.grossEarnings) * 100 : 0)}) of gross revenue. {topCostItem.tip}.
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* AI RECOMMENDATION CARD: PROFITABILITY IMPROVEMENT COACH */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
        className="rounded-3xl border border-brand-200/80 bg-gradient-to-br from-brand-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden"
      >
        {/* Glowing Background Orbs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">

          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-400 to-brand-400 text-slate-950 flex items-center justify-center shadow-lg font-bold">
                <Sparkles size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    WorkLens AI Profitability Coach
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[10px] font-bold border border-cyan-400/30 uppercase tracking-widest">
                    Smart Insights
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Personalized optimization blueprint to maximize net take-home pay based on your operational numbers.
                </p>
              </div>
            </div>

            {/* Impact Projection Counter */}
            <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/15 text-right self-start sm:self-auto">
              <p className="text-[11px] text-cyan-200 font-semibold uppercase tracking-wider">Projected Net Pay Boost</p>
              <p className="text-xl font-black text-emerald-400">
                +{fmtINR(simulatedSavings.periodBoost)} <span className="text-xs text-slate-300">({PERIOD_LABELS[period]})</span>
              </p>
            </div>
          </div>

          {/* Interactive Optimization Checklist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Strategy 1: Fuel Efficiency */}
            <div className={`p-4 rounded-2xl border transition-all ${
              appliedTips.fuel_opt
                ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 mt-0.5">
                    <Fuel size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      Fuel & Route Optimization
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                        +₹{Math.round((simulatedSavings.monthlyFuelSaved / 30) * multiplier)} {period}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      Maintain 32 PSI tire pressure & batch delivery routes to reduce deadhead empty miles by 12%.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={appliedTips.fuel_opt}
                  onChange={(e) => setAppliedTips(prev => ({ ...prev, fuel_opt: e.target.checked }))}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer mt-1"
                />
              </div>
            </div>

            {/* Strategy 2: Waiting Time Reduction */}
            <div className={`p-4 rounded-2xl border transition-all ${
              appliedTips.wait_opt
                ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-pink-500/20 text-pink-300 mt-0.5">
                    <Clock size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      Shift to Peak Hotspot Zones
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                        +₹{Math.round((simulatedSavings.monthlyWaitSaved / 30) * multiplier)} {period}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      Position vehicle near high-order density clusters (Indiranagar/Koramangala) during peak demand slots (12-2 PM & 7-10 PM) to trim wait time by 40%.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={appliedTips.wait_opt}
                  onChange={(e) => setAppliedTips(prev => ({ ...prev, wait_opt: e.target.checked }))}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer mt-1"
                />
              </div>
            </div>

            {/* Strategy 3: Wear & Tear Prevention */}
            <div className={`p-4 rounded-2xl border transition-all ${
              appliedTips.maint_opt
                ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-red-500/20 text-red-300 mt-0.5">
                    <Wrench size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      Preventive Engine Oil Maintenance
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                        +₹{Math.round((simulatedSavings.monthlyWearSaved / 30) * multiplier)} {period}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      Regular synthetic oil changes every 3,000 km prevent major engine overhaul costs and lower maintenance friction by 15%.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={appliedTips.maint_opt}
                  onChange={(e) => setAppliedTips(prev => ({ ...prev, maint_opt: e.target.checked }))}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer mt-1"
                />
              </div>
            </div>

            {/* Strategy 4: Tax Allowance Claim */}
            <div className={`p-4 rounded-2xl border transition-all ${
              appliedTips.tax_opt
                ? 'bg-emerald-950/40 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 mt-0.5">
                    <Smartphone size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      Claim Phone & Fuel Business Expense Deductions
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                        +₹{Math.round((simulatedSavings.monthlyTaxBenefit / 30) * multiplier)} {period}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      Log fuel receipts & phone recharges under business expenses to save tax or claim platform fuel subsidies.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={appliedTips.tax_opt}
                  onChange={(e) => setAppliedTips(prev => ({ ...prev, tax_opt: e.target.checked }))}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer mt-1"
                />
              </div>
            </div>

          </div>

          {/* SIMULATION RESULT SUMMARY FOOTER */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-cyan-200">
              <Lightbulb size={16} className="text-amber-400" />
              <span>Check the boxes above to simulate your upgraded Net Take-Home earnings in real-time.</span>
            </div>

            <div className="flex items-center gap-4 self-end sm:self-auto">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase">Optimized Net Pay</span>
                <span className="text-lg font-black text-emerald-400">
                  {fmtINR(simulatedSavings.newNetEarnings)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase">New Net Margin</span>
                <span className="text-lg font-black text-cyan-300">
                  {fmtPct(simulatedSavings.newMarginPct)}
                </span>
              </div>
            </div>
          </div>

        </div>
      </motion.div>

    </motion.div>
  );
}
