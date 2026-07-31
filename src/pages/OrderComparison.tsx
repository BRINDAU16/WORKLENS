import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRightLeft, Sparkles, CheckCircle2, TrendingUp, TrendingDown,
  DollarSign, Clock, MapPin, Fuel, Wrench, ShieldCheck, Scale,
  ChevronDown, Award, Zap, HelpCircle, Layers
} from 'lucide-react';
import { blrDeliveries, formatINR } from '../utils/mockData';
import type { BLRDelivery } from '../types';

export default function OrderComparison() {
  // State for Job A and Job B
  const [jobAId, setJobAId] = useState<string>(blrDeliveries[0].id);
  const [jobBId, setJobBId] = useState<string>(blrDeliveries[1].id);

  // Find job objects
  const jobA = useMemo(() => blrDeliveries.find((j) => j.id === jobAId) ?? blrDeliveries[0], [jobAId]);
  const jobB = useMemo(() => blrDeliveries.find((j) => j.id === jobBId) ?? blrDeliveries[1], [jobBId]);

  // Swap Jobs handler
  const handleSwapJobs = () => {
    setJobAId(jobBId);
    setJobBId(jobAId);
  };

  // Calculations for Job A
  const metricsA = useMemo(() => {
    const hiddenCost = Math.round(jobA.fuelCost + jobA.vehicleRunCost + (jobA.distance * 0.5));
    const netEarnings = jobA.netEarnings;
    const perKm = jobA.distance > 0 ? netEarnings / jobA.distance : 0;
    const perMin = jobA.duration > 0 ? netEarnings / jobA.duration : 0;
    return {
      hiddenCost,
      netEarnings,
      perKm,
      perMin,
    };
  }, [jobA]);

  // Calculations for Job B
  const metricsB = useMemo(() => {
    const hiddenCost = Math.round(jobB.fuelCost + jobB.vehicleRunCost + (jobB.distance * 0.5));
    const netEarnings = jobB.netEarnings;
    const perKm = jobB.distance > 0 ? netEarnings / jobB.distance : 0;
    const perMin = jobB.duration > 0 ? netEarnings / jobB.duration : 0;
    return {
      hiddenCost,
      netEarnings,
      perKm,
      perMin,
    };
  }, [jobB]);

  // Metric Comparison Helper (determines winner for each metric)
  const compareMetric = (valA: number, valB: number, higherIsBetter = true) => {
    if (Math.abs(valA - valB) < 0.01) return 'tie';
    if (higherIsBetter) {
      return valA > valB ? 'A' : 'B';
    } else {
      return valA < valB ? 'A' : 'B';
    }
  };

  // AI Summary Generator
  const aiSummary = useMemo(() => {
    // Scoring overall winner
    let scoreA = 0;
    let scoreB = 0;

    if (metricsA.netEarnings > metricsB.netEarnings) scoreA += 3; else scoreB += 3;
    if (metricsA.perKm > metricsB.perKm) scoreA += 2.5; else scoreB += 2.5;
    if (metricsA.perMin > metricsB.perMin) scoreA += 2; else scoreB += 2;
    if (jobA.fairnessScore > jobB.fairnessScore) scoreA += 2; else scoreB += 2;
    if (metricsA.hiddenCost < metricsB.hiddenCost) scoreA += 1; else scoreB += 1;

    const winner = scoreA >= scoreB ? 'A' : 'B';
    const winningJob = winner === 'A' ? jobA : jobB;
    const losingJob = winner === 'A' ? jobB : jobA;
    const winningMetrics = winner === 'A' ? metricsA : metricsB;
    const losingMetrics = winner === 'A' ? metricsB : metricsA;

    const netDiff = Math.abs(winningMetrics.netEarnings - losingMetrics.netEarnings);
    const perKmDiff = Math.abs(winningMetrics.perKm - losingMetrics.perKm);
    const perMinDiff = Math.abs(winningMetrics.perMin - losingMetrics.perMin);

    return {
      winner,
      winningJob,
      losingJob,
      netDiff,
      perKmDiff,
      perMinDiff,
      headline: `Job ${winner} (${winningJob.platform} #${winningJob.orderId}) is significantly more profitable.`,
      reasons: [
        `Higher Net Take-Home: Generates +${formatINR(netDiff)} more net earnings after accounting for operating expenses.`,
        `Better Per-KM Efficiency: Earns ₹${winningMetrics.perKm.toFixed(1)}/km vs ₹${losingMetrics.perKm.toFixed(1)}/km (+₹${perKmDiff.toFixed(1)}/km higher).`,
        `Higher Fairness Score: Rated ${winningJob.fairnessScore}/100 vs ${losingJob.fairnessScore}/100 for compensation fairness.`,
      ],
      recommendation: `For future shifts around ${winningJob.pickup}, prioritize ${winningJob.platform} routes during peak hours to maximize your earnings per minute (₹${winningMetrics.perMin.toFixed(1)}/min).`,
    };
  }, [jobA, jobB, metricsA, metricsB]);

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
            <ArrowRightLeft size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                Order & Trip Comparison
              </h1>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-600 border border-brand-200">
                Side-by-Side Audit
              </span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Compare any two completed trips to identify higher-paying platforms, lower fuel erosion & superior hourly rates.
            </p>
          </div>
        </div>

        {/* Swap Jobs Button */}
        <button
          onClick={handleSwapJobs}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border border-surface-border hover:border-brand-300 text-xs font-bold text-ink transition-all shadow-xs self-start lg:self-auto"
        >
          <ArrowRightLeft size={16} className="text-brand-600 rotate-90 sm:rotate-0" />
          <span>Swap Job A & Job B</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* JOB SELECTORS ROW */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* SELECTOR JOB A */}
        <div className="p-4 rounded-2xl bg-surface-card border border-brand-200 shadow-xs space-y-2">
          <label className="text-xs font-bold text-brand-600 uppercase tracking-wider block">
            Select Job A (Baseline)
          </label>
          <select
            value={jobAId}
            onChange={(e) => setJobAId(e.target.value)}
            className="w-full p-3 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {blrDeliveries.map((j) => (
              <option key={j.id} value={j.id}>
                {j.platform} · {j.orderId} ({j.pickup} → {j.drop}) - {formatINR(j.fare)}
              </option>
            ))}
          </select>
        </div>

        {/* SELECTOR JOB B */}
        <div className="p-4 rounded-2xl bg-surface-card border border-indigo-200 shadow-xs space-y-2">
          <label className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
            Select Job B (Comparison)
          </label>
          <select
            value={jobBId}
            onChange={(e) => setJobBId(e.target.value)}
            className="w-full p-3 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {blrDeliveries.map((j) => (
              <option key={j.id} value={j.id}>
                {j.platform} · {j.orderId} ({j.pickup} → {j.drop}) - {formatINR(j.fare)}
              </option>
            ))}
          </select>
        </div>

      </div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* AI COMPARISON SUMMARY CARD */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-gradient-to-br from-brand-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-brand-400/30 relative overflow-hidden space-y-5"
      >
        {/* Decorative Ambient Orbs */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Sparkles size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">WorkLens AI Comparison Insights</h2>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 uppercase tracking-widest">
                  Winner: Job {aiSummary.winner}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">{aiSummary.headline}</p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/15 text-right self-start sm:self-auto">
            <span className="text-[10px] text-slate-300 uppercase font-semibold block">Net Advantage</span>
            <span className="text-lg font-black text-emerald-400">+{formatINR(aiSummary.netDiff)}</span>
          </div>
        </div>

        {/* Reasons List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {aiSummary.reasons.map((reason, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-white/10 border border-white/10 text-xs leading-relaxed space-y-1">
              <span className="text-emerald-400 font-bold block">Reason #{idx + 1}</span>
              <p className="text-slate-200">{reason}</p>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl bg-cyan-400/10 border border-cyan-400/20 text-xs text-cyan-200 flex items-start gap-2">
          <Zap size={16} className="text-cyan-300 flex-shrink-0 mt-0.5" />
          <span><strong>AI Recommendation:</strong> {aiSummary.recommendation}</span>
        </div>
      </motion.div>

      {/* ───────────────────────────────────────────────────────────────────────────── */}
      {/* SIDE-BY-SIDE METRICS COMPARISON TABLE / CARDS */}
      {/* ───────────────────────────────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
          <Layers size={16} className="text-brand-500" />
          Detailed Metric-by-Metric Comparison
        </h3>

        {/* COMPARISON CARDS CONTAINER */}
        <div className="rounded-3xl bg-surface-card border border-surface-border shadow-md overflow-hidden">

          {/* TABLE HEADER (Desktop) */}
          <div className="hidden md:grid grid-cols-12 bg-surface-muted p-4 border-b border-surface-border text-xs font-bold text-ink-muted uppercase tracking-wider">
            <div className="col-span-4">Comparison Metric</div>
            <div className="col-span-4 text-center flex items-center justify-center gap-2 text-brand-600">
              <span>Job A ({jobA.platform})</span>
              {aiSummary.winner === 'A' && <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full">🏆 WINNER</span>}
            </div>
            <div className="col-span-4 text-center flex items-center justify-center gap-2 text-indigo-600">
              <span>Job B ({jobB.platform})</span>
              {aiSummary.winner === 'B' && <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full">🏆 WINNER</span>}
            </div>
          </div>

          {/* ROW 1: PLATFORM */}
          <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
            <div className="md:col-span-4 font-bold text-ink flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-500" />
              <span>Platform Partner</span>
            </div>
            <div className="md:col-span-4 md:text-center font-extrabold text-brand-600 flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted font-semibold">Job A:</span>
              <span>{jobA.platform}</span>
            </div>
            <div className="md:col-span-4 md:text-center font-extrabold text-indigo-600 flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted font-semibold">Job B:</span>
              <span>{jobB.platform}</span>
            </div>
          </div>

          {/* ROW 2: ROUTE (PICKUP -> DROP) */}
          <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
            <div className="md:col-span-4 font-bold text-ink flex items-center gap-2">
              <MapPin size={15} className="text-brand-500" />
              <span>Route (Pickup → Drop)</span>
            </div>
            <div className="md:col-span-4 md:text-center font-semibold text-ink flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job A:</span>
              <span className="truncate">{jobA.pickup} → {jobA.drop}</span>
            </div>
            <div className="md:col-span-4 md:text-center font-semibold text-ink flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job B:</span>
              <span className="truncate">{jobB.pickup} → {jobB.drop}</span>
            </div>
          </div>

          {/* ROW 3: DISTANCE */}
          <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
            <div className="md:col-span-4 font-bold text-ink">Trip Distance (km)</div>
            <div className="md:col-span-4 md:text-center flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job A:</span>
              <span className="font-bold text-ink">{jobA.distance} km</span>
            </div>
            <div className="md:col-span-4 md:text-center flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job B:</span>
              <span className="font-bold text-ink">{jobB.distance} km</span>
            </div>
          </div>

          {/* ROW 4: DURATION */}
          <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
            <div className="md:col-span-4 font-bold text-ink flex items-center gap-2">
              <Clock size={15} className="text-brand-500" />
              <span>Trip Duration (mins)</span>
            </div>
            <div className="md:col-span-4 md:text-center flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job A:</span>
              <span className="font-bold text-ink">{jobA.duration} mins</span>
            </div>
            <div className="md:col-span-4 md:text-center flex justify-between md:justify-center items-center">
              <span className="md:hidden text-ink-muted">Job B:</span>
              <span className="font-bold text-ink">{jobB.duration} mins</span>
            </div>
          </div>

          {/* ROW 5: ACTUAL FARE */}
          {(() => {
            const winner = compareMetric(jobA.fare, jobB.fare, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
                <div className="md:col-span-4 font-bold text-ink">Actual Received Fare</div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>{formatINR(jobA.fare)} {winner === 'A' && '👑'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>{formatINR(jobB.fare)} {winner === 'B' && '👑'}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 6: EXPECTED FARE */}
          {(() => {
            const winner = compareMetric(jobA.expectedFare, jobB.expectedFare, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
                <div className="md:col-span-4 font-bold text-ink">Expected Benchmark Fare</div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>{formatINR(jobA.expectedFare)}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>{formatINR(jobB.expectedFare)}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 7: HIDDEN COST (Lower is better!) */}
          {(() => {
            const winner = compareMetric(metricsA.hiddenCost, metricsB.hiddenCost, false);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
                <div className="md:col-span-4 font-bold text-ink flex items-center gap-2">
                  <Fuel size={15} className="text-amber-500" />
                  <span>Hidden Operating Cost (Fuel + Wear)</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>{formatINR(metricsA.hiddenCost)} {winner === 'A' && '✓ Lower'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>{formatINR(metricsB.hiddenCost)} {winner === 'B' && '✓ Lower'}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 8: NET EARNINGS (Higher is better!) */}
          {(() => {
            const winner = compareMetric(metricsA.netEarnings, metricsB.netEarnings, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs bg-surface-muted/20">
                <div className="md:col-span-4 font-black text-ink text-sm">Net Take-Home Earnings</div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2.5 rounded-xl text-sm ${
                  winner === 'A' ? 'bg-emerald-600 text-white font-black shadow-xs' : 'text-ink font-bold'
                }`}>
                  <span className="md:hidden text-ink-muted text-xs">Job A:</span>
                  <span>{formatINR(metricsA.netEarnings)} {winner === 'A' && '👑 WINNER'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2.5 rounded-xl text-sm ${
                  winner === 'B' ? 'bg-emerald-600 text-white font-black shadow-xs' : 'text-ink font-bold'
                }`}>
                  <span className="md:hidden text-ink-muted text-xs">Job B:</span>
                  <span>{formatINR(metricsB.netEarnings)} {winner === 'B' && '👑 WINNER'}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 9: EARNINGS PER KM */}
          {(() => {
            const winner = compareMetric(metricsA.perKm, metricsB.perKm, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
                <div className="md:col-span-4 font-bold text-ink">Earnings per KM</div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>₹{metricsA.perKm.toFixed(1)} / km {winner === 'A' && '👑'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>₹{metricsB.perKm.toFixed(1)} / km {winner === 'B' && '👑'}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 10: EARNINGS PER MINUTE */}
          {(() => {
            const winner = compareMetric(metricsA.perMin, metricsB.perMin, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 border-b border-surface-border/60 gap-2 md:gap-0 items-center text-xs">
                <div className="md:col-span-4 font-bold text-ink">Earnings per Minute</div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>₹{metricsA.perMin.toFixed(1)} / min {winner === 'A' && '👑'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>₹{metricsB.perMin.toFixed(1)} / min {winner === 'B' && '👑'}</span>
                </div>
              </div>
            );
          })()}

          {/* ROW 11: FAIRNESS SCORE */}
          {(() => {
            const winner = compareMetric(jobA.fairnessScore, jobB.fairnessScore, true);
            return (
              <div className="grid grid-cols-1 md:grid-cols-12 p-4 gap-2 md:gap-0 items-center text-xs bg-surface-muted/10">
                <div className="md:col-span-4 font-bold text-ink flex items-center gap-2">
                  <Scale size={15} className="text-brand-500" />
                  <span>Fairness Score (0–100)</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'A' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job A:</span>
                  <span>{jobA.fairnessScore} / 100 {winner === 'A' && '👑'}</span>
                </div>
                <div className={`md:col-span-4 md:text-center flex justify-between md:justify-center items-center p-2 rounded-xl ${
                  winner === 'B' ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-300' : 'text-ink font-semibold'
                }`}>
                  <span className="md:hidden text-ink-muted">Job B:</span>
                  <span>{jobB.fairnessScore} / 100 {winner === 'B' && '👑'}</span>
                </div>
              </div>
            );
          })()}

        </div>
      </div>

    </motion.div>
  );
}
