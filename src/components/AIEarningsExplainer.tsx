import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Bot, Copy, Check, RefreshCw, AlertTriangle, CheckCircle2,
  HelpCircle, ArrowRight, MessageSquare
} from 'lucide-react';
import { formatINR } from '../utils/mockData';
import type { BLRDelivery } from '../types';

interface AIEarningsExplainerProps {
  trip: BLRDelivery | {
    platform: string;
    distance: number;
    duration: number;
    fare: number;
    expectedFare: number;
    fuelCost?: number;
    netEarnings?: number;
    pickup?: string;
    drop?: string;
    waitingMinutes?: number;
    peakSlot?: string;
  };
  onGenerateComplaint?: () => void;
  className?: string;
}

export default function AIEarningsExplainer({ trip, onGenerateComplaint, className = '' }: AIEarningsExplainerProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  // Generate explanation text directly from actual trip data
  const explanationData = useMemo(() => {
    const distance = trip.distance;
    const duration = trip.duration;
    const fare = trip.fare;
    const expectedFare = trip.expectedFare || Math.round(distance * 13 + duration * 1.5 + 35);
    const fuelCost = trip.fuelCost ?? Math.round((distance / 40) * 102);
    const waitingMinutes = trip.waitingMinutes ?? (duration > 35 ? 8 : 4);
    const pickup = trip.pickup ?? 'Bengaluru Hub';
    const drop = trip.drop ?? 'Destination';
    const platform = trip.platform ?? 'Platform';

    // 1. Summary of the trip
    const summary = `This delivery covered ${distance} km and took ${duration} minutes (${pickup} → ${drop}).`;

    // 2. Expected earnings range
    const expMin = Math.round(expectedFare * 0.94);
    const expMax = Math.round(expectedFare * 1.08);
    const expectedExplanation = `Based on similar ${platform} deliveries in Bengaluru, trips of this distance and duration generally earn between ${formatINR(expMin)} and ${formatINR(expMax)}.`;

    // 3. Compare actual payout
    const diff = fare - expectedFare;
    const diffPct = Math.abs(Math.round((diff / expectedFare) * 100));
    let comparisonExplanation = '';
    const isUnderpaid = diff < 0;

    if (isUnderpaid) {
      comparisonExplanation = `You received ${formatINR(fare)}, which is around ${diffPct}% lower than the expected benchmark.`;
    } else {
      comparisonExplanation = `You received ${formatINR(fare)}, which meets or exceeds the expected benchmark by +${diffPct}%.`;
    }

    // 4. Explain possible reasons (bullet points)
    const reasons: string[] = [];
    if (waitingMinutes >= 6) {
      reasons.push(`Waiting time of ${waitingMinutes} minutes was not compensated.`);
    }
    if (fuelCost > 0.22 * fare) {
      reasons.push(`Fuel expenses of ${formatINR(fuelCost)} significantly reduced your profit.`);
    }
    if (isUnderpaid) {
      reasons.push(`Peak hour incentives do not appear to have been included.`);
    }
    if (duration > (distance / 18) * 60) {
      reasons.push(`Heavy Bengaluru traffic increased your travel time to ${duration} minutes.`);
    }
    if ((fare / distance) < 11) {
      reasons.push(`Per-kilometer base rate (${formatINR(Math.round(fare / distance))}/km) fell below the standard benchmark.`);
    }
    if (reasons.length === 0) {
      reasons.push(`Trip distance and duration were accurately matched to base fare guidelines.`);
      reasons.push(`Operating fuel cost remained within optimal efficiency bounds.`);
    }

    // 5. End with practical advice
    let advice = '';
    if (isUnderpaid) {
      advice = `If similar trips continue to receive lower payouts, consider documenting them and raising a complaint through the platform using WorkLens Complaint Generator.`;
    } else {
      advice = `This trip was paid fairly. Continue targeting similar peak demand hours and route clusters to sustain healthy take-home earnings.`;
    }

    return {
      summary,
      expectedExplanation,
      comparisonExplanation,
      reasons,
      advice,
      isUnderpaid,
    };
  }, [trip]);

  // Handle Regenerate Explanation button
  const handleRegenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
    }, 600);
  };

  // Handle Copy to Clipboard
  const handleCopy = () => {
    const fullText = `${explanationData.summary}\n\n${explanationData.expectedExplanation}\n\n${explanationData.comparisonExplanation}\n\nPossible reasons:\n${explanationData.reasons.map(r => `• ${r}`).join('\n')}\n\nAdvice:\n${explanationData.advice}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`rounded-3xl border border-brand-200/80 bg-surface-card shadow-md overflow-hidden ${className}`}
    >
      {/* ── AI Avatar Chat Card Header ── */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-brand-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-400 to-brand-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Bot size={22} />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              WorkLens AI Earnings Assistant
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 border border-cyan-400/30">
                Live Audit
              </span>
            </h3>
            <p className="text-[11px] text-slate-300">Simple & supportive trip compensation breakdown</p>
          </div>
        </div>

        {/* Action Controls: Copy & Regenerate */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            title="Copy explanation"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors text-xs font-semibold flex items-center gap-1"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handleRegenerate}
            disabled={isGenerating}
            title="Regenerate explanation"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors text-xs font-semibold flex items-center gap-1"
          >
            <RefreshCw size={14} className={isGenerating ? 'animate-spin text-cyan-300' : ''} />
            <span className="hidden sm:inline">Regenerate</span>
          </button>
        </div>
      </div>

      {/* ── Card Content Body ── */}
      <div className="p-5 sm:p-6 space-y-4 text-xs leading-relaxed text-ink">
        <AnimatePresence mode="wait">
          {isGenerating ? (
            <motion.div
              key="typing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-8 flex flex-col items-center justify-center space-y-3 text-ink-muted"
            >
              <div className="flex items-center gap-2">
                <RefreshCw size={18} className="animate-spin text-brand-600" />
                <span className="font-semibold text-xs text-ink">Analyzing trip metrics & benchmark rates...</span>
              </div>
              <p className="text-[11px]">Evaluating fuel cost, distance & waiting time impact</p>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* 1. Trip Summary */}
              <div className="p-3.5 rounded-2xl bg-surface-muted/60 border border-surface-border text-ink font-medium">
                <p>"{explanationData.summary}"</p>
              </div>

              {/* 2. Expected Earnings & 3. Actual Payout Comparison */}
              <div className="space-y-2">
                <p className="text-ink-secondary">
                  {explanationData.expectedExplanation}
                </p>

                <p className={`font-bold p-3 rounded-2xl border ${
                  explanationData.isUnderpaid
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}>
                  "{explanationData.comparisonExplanation}"
                </p>
              </div>

              {/* 4. Possible Reasons */}
              <div className="space-y-2 pt-1">
                <span className="font-bold text-ink uppercase text-[11px] tracking-wider block">
                  Key Factors & Possible Reasons:
                </span>
                <ul className="space-y-2 pl-1">
                  {explanationData.reasons.map((reason, i) => (
                    <li key={i} className="flex items-start gap-2 text-ink-secondary font-medium">
                      <span className="text-brand-500 font-bold text-sm leading-none">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 5. Practical Advice Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-brand-50 to-indigo-50 border border-brand-200/80 space-y-2">
                <div className="flex items-center gap-2 text-brand-900 font-bold text-xs">
                  <Sparkles size={16} className="text-brand-600" />
                  <span>Practical Advice for You:</span>
                </div>
                <p className="text-ink-secondary leading-relaxed font-medium">
                  "{explanationData.advice}"
                </p>

                {explanationData.isUnderpaid && onGenerateComplaint && (
                  <div className="pt-2">
                    <button
                      onClick={onGenerateComplaint}
                      className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
                    >
                      <span>Draft Complaint for This Trip</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
