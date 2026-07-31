import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Scale, Sparkles, CheckCircle2, AlertTriangle, XCircle,
  TrendingDown, TrendingUp, DollarSign, Clock, Fuel, Wrench,
  ChevronRight, ArrowRightLeft, FileText, RefreshCw, Sliders,
  HelpCircle, ArrowUpRight, ShieldCheck, MapPin, Zap, Info
} from 'lucide-react';
import { blrDeliveries, formatINR } from '../utils/mockData';
import { runFairnessEngine, calcCostBreakdown, calcFareBreakdown } from '../services/fairnessEngine';
import AIEarningsExplainer from '../components/AIEarningsExplainer';
import type { BLRDelivery, FairnessStatus, FairnessReport } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Status Styling Configuration
// ─────────────────────────────────────────────────────────────────────────────
const VERDICT_CONFIG: Record<
  'Fair' | 'Slightly Underpaid' | 'Possible Underpayment',
  {
    label: string;
    icon: typeof CheckCircle2;
    emoji: string;
    textColor: string;
    bgColor: string;
    borderColor: string;
    gradient: string;
    strokeColor: string;
    badgeBg: string;
  }
> = {
  Fair: {
    label: 'Fair',
    icon: CheckCircle2,
    emoji: '🟢',
    textColor: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    gradient: 'from-emerald-500 to-teal-400',
    strokeColor: '#10B981',
    badgeBg: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  },
  'Slightly Underpaid': {
    label: 'Slightly Underpaid',
    icon: AlertTriangle,
    emoji: '🟡',
    textColor: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    gradient: 'from-amber-500 to-orange-400',
    strokeColor: '#F59E0B',
    badgeBg: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  },
  'Possible Underpayment': {
    label: 'Possible Underpayment',
    icon: XCircle,
    emoji: '🔴',
    textColor: 'text-rose-600',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    gradient: 'from-rose-500 to-red-500',
    strokeColor: '#F43F5E',
    badgeBg: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
  },
};

function getVerdict(score: number): 'Fair' | 'Slightly Underpaid' | 'Possible Underpayment' {
  if (score >= 80) return 'Fair';
  if (score >= 60) return 'Slightly Underpaid';
  return 'Possible Underpayment';
}

export default function FairnessAnalysis() {
  const navigate = useNavigate();

  // Selected Trip state
  const [selectedTrip, setSelectedTrip] = useState<BLRDelivery>(blrDeliveries[0]);

  // Simulator Modal State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simDistance, setSimDistance] = useState(selectedTrip.distance);
  const [simDuration, setSimDuration] = useState(selectedTrip.duration);
  const [simWaitTime, setSimWaitTime] = useState(6);
  const [simActualFare, setSimActualFare] = useState(selectedTrip.fare);

  // Sync simulator inputs when trip changes
  const handleSelectTrip = (trip: BLRDelivery) => {
    setSelectedTrip(trip);
    setSimDistance(trip.distance);
    setSimDuration(trip.duration);
    setSimWaitTime(6);
    setSimActualFare(trip.fare);
  };

  // Run full AI Fairness Engine audit on selected trip
  const report: FairnessReport = useMemo(() => {
    return runFairnessEngine({
      jobId: selectedTrip.id,
      platform: selectedTrip.platform,
      orderId: selectedTrip.orderId,
      pickup: selectedTrip.pickup,
      drop: selectedTrip.drop,
      distance: simDistance,
      duration: simDuration,
      waitingMinutes: simWaitTime,
      actualFare: simActualFare,
      time: selectedTrip.time,
      date: selectedTrip.date,
    });
  }, [selectedTrip, simDistance, simDuration, simWaitTime, simActualFare]);

  // Verdict & Verdict config
  const verdictKey = getVerdict(report.fairnessScore);
  const verdict = VERDICT_CONFIG[verdictKey];

  // Financial Metrics
  const diffRupees = report.fareBreakdown.difference;
  const diffPct = report.fareBreakdown.underpaymentPct;
  const isUnderpaid = diffRupees < 0;

  // Breakdown Checkpoints (✓ and ✗ factors)
  const scoreBreakdownItems = useMemo(() => {
    const items = [];

    // 1. Distance Compensation
    const farePerKm = report.costBreakdown.netPerKm;
    if (farePerKm >= 10) {
      items.push({ passed: true, text: 'Distance adequately compensated' });
    } else {
      items.push({ passed: false, text: `Distance underpaid (₹${farePerKm.toFixed(1)}/km vs ₹12/km benchmark)` });
    }

    // 2. Duration & Traffic
    const hasTrafficIssue = report.reasons.some(r => r.code === 'HEAVY_TRAFFIC');
    if (!hasTrafficIssue) {
      items.push({ passed: true, text: 'Trip duration reasonable for distance' });
    } else {
      items.push({ passed: false, text: 'Heavy Bengaluru traffic duration uncompensated' });
    }

    // 3. Waiting Time
    const hasWaitIssue = report.reasons.some(r => r.code === 'LONG_WAIT');
    if (!hasWaitIssue) {
      items.push({ passed: true, text: 'Waiting time compensated' });
    } else {
      items.push({ passed: false, text: `Waiting time not compensated (${simWaitTime} mins unpaid)` });
    }

    // 4. Fuel Cost Ratio
    const hasFuelIssue = report.reasons.some(r => r.code === 'HIGH_FUEL_COST');
    if (!hasFuelIssue) {
      items.push({ passed: true, text: 'Fuel cost within acceptable limits' });
    } else {
      items.push({ passed: false, text: 'Fuel cost significantly reduced profitability' });
    }

    // 5. Peak Hour Bonus
    const hasPeakIssue = report.reasons.some(r => r.code === 'PEAK_NOT_COMPENSATED');
    if (!hasPeakIssue) {
      items.push({ passed: true, text: 'Peak hour bonus adequately applied' });
    } else {
      items.push({ passed: false, text: 'Peak hour incentive missing from fare' });
    }

    // 6. Net Profitability
    if (report.costBreakdown.netEarnings > 0) {
      items.push({ passed: true, text: 'Net earnings margin positive' });
    } else {
      items.push({ passed: false, text: 'Negative net earnings after fuel & wear' });
    }

    return items;
  }, [report, simWaitTime]);

  // SVG Radial Gauge Geometry
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (report.fairnessScore / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8"
    >
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* PAGE HEADER */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-surface-border pb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)' }}
          >
            <Scale size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                AI Fairness Engine
              </h1>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-600 border border-brand-200">
                Multi-Factor Audit
              </span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Algorithmic audit evaluating distance, duration, wait time, fuel erosion & net profitability.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          <button
            onClick={() => setIsSimulatorOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-card border border-surface-border hover:border-brand-300 text-xs font-bold text-ink transition-all shadow-xs"
          >
            <Sliders size={15} className="text-brand-600" />
            <span>Simulate Trip Parameters</span>
          </button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* RECENT TRIPS HORIZONTAL SELECTOR FEED */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
            <Zap size={14} className="text-brand-500" />
            Select Completed Trip to Audit
          </span>
          <span className="text-xs text-brand-600 font-medium">
            Showing {blrDeliveries.length} completed rides & deliveries
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {blrDeliveries.map((trip) => {
            const isSelected = trip.id === selectedTrip.id;
            const tripVerdictKey = getVerdict(trip.fairnessScore);
            const vConf = VERDICT_CONFIG[tripVerdictKey];

            return (
              <button
                key={trip.id}
                onClick={() => handleSelectTrip(trip)}
                className={`p-3.5 rounded-2xl border text-left min-w-[240px] flex-shrink-0 transition-all ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/60 shadow-sm ring-1 ring-brand-400'
                    : 'border-surface-border bg-surface-card hover:border-brand-200 hover:bg-surface-muted/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-ink">{trip.platform}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${vConf.badgeBg}`}>
                    {vConf.emoji} {vConf.label}
                  </span>
                </div>
                <p className="text-xs font-semibold text-ink-secondary truncate">
                  {trip.pickup} → {trip.drop}
                </p>
                <div className="flex items-center justify-between mt-2.5 text-[11px] border-t border-surface-border/60 pt-2">
                  <span className="font-bold text-ink">{formatINR(trip.fare)}</span>
                  <span className="text-ink-muted">{trip.distance} km · {trip.duration} min</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* MAIN HERO AUDIT DASHBOARD */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* ── LEFT 5 COLS: FAIRNESS GAUGE & CONFIDENCE ── */}
        <div className="lg:col-span-5 space-y-6">

          {/* CIRCULAR GAUGE CARD */}
          <div className="p-6 sm:p-8 rounded-3xl bg-surface-card border border-surface-border shadow-md flex flex-col items-center justify-center text-center relative overflow-hidden">

            {/* Glowing Accent Blur */}
            <div
              className="absolute -top-10 -right-10 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
              style={{ backgroundColor: verdict.strokeColor }}
            />

            <span className="text-xs font-extrabold text-ink-muted uppercase tracking-widest mb-4">
              Overall Fairness Score
            </span>

            {/* Radial SVG Circular Progress Gauge */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
                {/* Background Ring */}
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="#E2E8F0"
                  strokeWidth="12"
                  fill="transparent"
                />
                {/* Animated Gradient Foreground Ring */}
                <motion.circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke={verdict.strokeColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </svg>

              {/* Score Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span
                  key={report.fairnessScore}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-4xl font-black text-ink"
                >
                  {report.fairnessScore}
                </motion.span>
                <span className="text-xs font-semibold text-ink-muted uppercase">Out of 100</span>
              </div>
            </div>

            {/* Color-Coded Verdict Pill */}
            <div className={`mt-5 px-4 py-2 rounded-2xl border flex items-center gap-2 shadow-xs ${verdict.badgeBg}`}>
              <verdict.icon size={18} />
              <span className="text-sm font-extrabold">{verdict.emoji} {verdict.label}</span>
            </div>

            {/* AI Confidence Indicator */}
            <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted font-medium bg-surface-muted px-3 py-1.5 rounded-xl">
              <ShieldCheck size={15} className="text-brand-600" />
              <span>AI Confidence: <strong className="text-ink">High (96.4%)</strong></span>
            </div>

            <p className="text-[11px] text-ink-muted mt-3 max-w-xs leading-relaxed">
              Audited against 1,420+ Bengaluru route benchmarks, traffic multipliers & fuel index.
            </p>
          </div>

          {/* SCORE BREAKDOWN CHECKLIST (✓ and ✗ Factors) */}
          <div className="p-6 rounded-3xl bg-surface-card border border-surface-border shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <CheckCircle2 size={16} className="text-brand-600" />
                Score Assignment Factors
              </h3>
              <span className="text-xs text-ink-muted">Multi-Factor Audit</span>
            </div>

            <div className="space-y-3">
              {scoreBreakdownItems.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="flex items-start gap-3 text-xs"
                >
                  <div className={`p-1 rounded-full flex-shrink-0 mt-0.5 ${
                    item.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {item.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  </div>
                  <span className={`font-semibold leading-tight ${
                    item.passed ? 'text-ink' : 'text-rose-700 font-bold'
                  }`}>
                    {item.passed ? '✓' : '✗'} {item.text}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

        </div>

        {/* ── RIGHT 7 COLS: FINANCIAL METRICS & AI RECOMMENDATION ── */}
        <div className="lg:col-span-7 space-y-6">

          {/* FINANCIAL METRICS GRID */}
          <div className="p-6 rounded-3xl bg-surface-card border border-surface-border shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-ink">Trip Compensation Metrics</h3>
                <p className="text-[11px] text-ink-muted">{selectedTrip.platform} · {selectedTrip.orderId}</p>
              </div>
              <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200">
                {selectedTrip.pickup} → {selectedTrip.drop}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

              {/* Expected Fare */}
              <div className="p-4 rounded-2xl bg-surface-muted/50 border border-surface-border space-y-1">
                <span className="text-[11px] font-semibold text-ink-muted block uppercase">Expected Fare</span>
                <span className="text-lg font-black text-ink">{formatINR(report.fareBreakdown.expectedFare)}</span>
                <span className="text-[10px] text-ink-muted block">Algorithmic benchmark</span>
              </div>

              {/* Actual Fare */}
              <div className="p-4 rounded-2xl bg-surface-muted/50 border border-surface-border space-y-1">
                <span className="text-[11px] font-semibold text-ink-muted block uppercase">Actual Fare</span>
                <span className="text-lg font-black text-ink">{formatINR(report.fareBreakdown.actualFare)}</span>
                <span className="text-[10px] text-ink-muted block">Platform credit</span>
              </div>

              {/* Difference */}
              <div className={`p-4 rounded-2xl border space-y-1 ${
                isUnderpaid ? 'bg-rose-50/60 border-rose-200' : 'bg-emerald-50/60 border-emerald-200'
              }`}>
                <span className="text-[11px] font-semibold text-ink-muted block uppercase">Difference</span>
                <span className={`text-lg font-black ${isUnderpaid ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {isUnderpaid ? '-' : '+'}{formatINR(Math.abs(diffRupees))}
                </span>
                <span className={`text-[10px] font-bold ${isUnderpaid ? 'text-rose-600' : 'text-emerald-600'}`}>
                  ({isUnderpaid ? '-' : '+'}{diffPct.toFixed(1)}%)
                </span>
              </div>

              {/* Net Take-Home Pay */}
              <div className="p-4 rounded-2xl bg-emerald-600 text-white shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-emerald-100 block uppercase">Net Earnings</span>
                <span className="text-lg font-black text-white">{formatINR(report.costBreakdown.netEarnings)}</span>
                <span className="text-[10px] text-emerald-100 block">After fuel & wear</span>
              </div>

            </div>

            {/* Additional Per-Km / Hourly Rate breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-surface-border">
              <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-surface-muted/30">
                <span className="text-ink-muted font-medium">Per Km Compensation:</span>
                <span className="font-bold text-ink">₹{report.costBreakdown.netPerKm.toFixed(1)} / km</span>
              </div>
              <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-surface-muted/30">
                <span className="text-ink-muted font-medium">Real Net Hourly Rate:</span>
                <span className="font-bold text-ink">₹{Math.round(report.costBreakdown.netPerHour)} / hr</span>
              </div>
            </div>

          </div>

          {/* AI EARNINGS ASSISTANT EXPLAINER */}
          <AIEarningsExplainer
            trip={selectedTrip}
            onGenerateComplaint={() => navigate('/complaints')}
          />

        </div>

      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* PARAMETER SIMULATOR MODAL */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isSimulatorOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-card border border-surface-border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-surface-border pb-3">
                <div className="flex items-center gap-2">
                  <Sliders size={18} className="text-brand-600" />
                  <h3 className="text-base font-bold text-ink">Trip Parameter Simulator</h3>
                </div>
                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="p-1.5 rounded-xl text-ink-muted hover:bg-surface-muted"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-ink flex justify-between mb-1">
                    <span>Trip Distance</span>
                    <span className="font-bold text-brand-600">{simDistance} km</span>
                  </label>
                  <input
                    type="range" min={1} max={50} step={0.5}
                    value={simDistance}
                    onChange={(e) => setSimDistance(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                  />
                </div>

                <div>
                  <label className="font-semibold text-ink flex justify-between mb-1">
                    <span>Trip Duration</span>
                    <span className="font-bold text-brand-600">{simDuration} min</span>
                  </label>
                  <input
                    type="range" min={5} max={120} step={1}
                    value={simDuration}
                    onChange={(e) => setSimDuration(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                  />
                </div>

                <div>
                  <label className="font-semibold text-ink flex justify-between mb-1">
                    <span>Waiting Minutes</span>
                    <span className="font-bold text-brand-600">{simWaitTime} min</span>
                  </label>
                  <input
                    type="range" min={0} max={30} step={1}
                    value={simWaitTime}
                    onChange={(e) => setSimWaitTime(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                  />
                </div>

                <div>
                  <label className="font-semibold text-ink flex justify-between mb-1">
                    <span>Actual Fare Received</span>
                    <span className="font-bold text-brand-600">₹{simActualFare}</span>
                  </label>
                  <input
                    type="range" min={20} max={800} step={5}
                    value={simActualFare}
                    onChange={(e) => setSimActualFare(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer h-1.5 bg-surface-muted rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition-colors"
                >
                  Apply Simulation & Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
