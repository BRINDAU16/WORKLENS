/**
 * WorkLens Bengaluru Fairness Engine
 * All monetary values in Indian Rupees (₹).
 * All constants are exported so the UI can display and allow editing.
 */

import type {
  BLRPlatform, PeakSlot,
  FairnessReport, FairnessReason, FairnessStatus,
  CostBreakdown, FareBreakdown, Severity,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURABLE CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

export interface EngineConstants {
  // Fare components
  baseFare: number;          // ₹35 — flag-fall charge
  ratePerKm: number;         // ₹12/km
  ratePerMinute: number;     // ₹1.5/min
  waitingRate: number;       // ₹2/min while waiting

  // Vehicle costs
  fuelPricePerLitre: number; // ₹108/L (Bengaluru petrol, Jan 2024)
  bikeMileage: number;       // 40 km/L average
  vehicleMaintenancePerKm: number; // ₹2.5/km
  phoneInternetPerKm: number;      // ₹0.50/km

  // Peak bonuses (₹ flat added to expected fare)
  peakBonus: Record<PeakSlot, number>;

  // Traffic multiplier on duration (Bengaluru-specific)
  trafficMultiplier: Record<PeakSlot, number>;

  // Thresholds for reason detection
  longWaitThresholdMin: number;    // > 8 min = long wait
  highFuelRatioThreshold: number;  // fuel > 35% of fare = high fuel
  distanceUnderpaidThreshold: number; // fare/km < ₹10 = distance underpaid
  peakUnderpaidThreshold: number;  // expected peak bonus not reflected

  // Fairness score thresholds
  scoreExcellent: number;   // >= 85
  scoreFair: number;        // >= 65
  scoreUnderpaid: number;   // >= 40
  // < scoreUnderpaid → Highly Underpaid
}

export const DEFAULT_CONSTANTS: EngineConstants = {
  baseFare:                  35,
  ratePerKm:                 12,
  ratePerMinute:             1.5,
  waitingRate:               2,

  fuelPricePerLitre:         108,
  bikeMileage:               40,
  vehicleMaintenancePerKm:   2.5,
  phoneInternetPerKm:        0.50,

  peakBonus: {
    morning:  15,   // 8–10 AM  breakfast rush
    lunch:    20,   // 12–2 PM  lunch rush
    evening:  25,   // 6–10 PM  dinner rush
    night:    30,   // 10 PM–5 AM night surcharge
    'off-peak': 0,
  },

  trafficMultiplier: {
    morning:    1.35,  // Bengaluru morning gridlock
    lunch:      1.20,
    evening:    1.45,  // worst traffic in Bengaluru
    night:      0.90,  // lighter traffic
    'off-peak': 1.10,
  },

  longWaitThresholdMin:       8,
  highFuelRatioThreshold:     0.35,
  distanceUnderpaidThreshold: 10,
  peakUnderpaidThreshold:     0.80,

  scoreExcellent:  85,
  scoreFair:       65,
  scoreUnderpaid:  40,
};

// ═══════════════════════════════════════════════════════════════════════════════
// PEAK SLOT DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

export function getPeakSlot(time: string): PeakSlot {
  const [h, m] = time.split(':').map(Number);
  const mins = h * 60 + (m || 0);
  if (mins >= 480  && mins < 600)  return 'morning';    // 08:00–10:00
  if (mins >= 720  && mins < 840)  return 'lunch';      // 12:00–14:00
  if (mins >= 1080 && mins < 1320) return 'evening';    // 18:00–22:00
  if (mins >= 1320 || mins < 300)  return 'night';      // 22:00–05:00
  return 'off-peak';
}

export const PEAK_LABELS: Record<PeakSlot, string> = {
  morning:    'Morning Peak (8–10 AM)',
  lunch:      'Lunch Peak (12–2 PM)',
  evening:    'Evening Peak (6–10 PM)',
  night:      'Night (10 PM–5 AM)',
  'off-peak': 'Off-Peak',
};

// ═══════════════════════════════════════════════════════════════════════════════
// FARE BREAKDOWN CALCULATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function calcFareBreakdown(
  distance: number,
  duration: number,
  waitingMinutes: number,
  peakSlot: PeakSlot,
  actualFare: number,
  c: EngineConstants = DEFAULT_CONSTANTS,
): FareBreakdown {
  const baseFare        = c.baseFare;
  const distanceCharge  = round2(distance * c.ratePerKm);
  const durationCharge  = round2(duration * c.ratePerMinute);
  const waitingCharge   = round2(waitingMinutes * c.waitingRate);
  const peakBonus       = c.peakBonus[peakSlot];
  const expectedFare    = round2(baseFare + distanceCharge + durationCharge + waitingCharge + peakBonus);
  const difference      = round2(actualFare - expectedFare);
  const underpaymentPct = difference < 0 ? round2(Math.abs(difference) / expectedFare * 100) : 0;

  return {
    baseFare,
    distanceCharge,
    durationCharge,
    waitingCharge,
    peakBonus,
    expectedFare,
    actualFare,
    difference,
    underpaymentPct,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// COST BREAKDOWN CALCULATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function calcCostBreakdown(
  distance: number,
  duration: number,
  actualFare: number,
  c: EngineConstants = DEFAULT_CONSTANTS,
): CostBreakdown {
  const fuelCost     = round2(distance / c.bikeMileage * c.fuelPricePerLitre);
  const vehicleCost  = round2(distance * c.vehicleMaintenancePerKm);
  const phoneCost    = round2(distance * c.phoneInternetPerKm);
  const totalCost    = round2(fuelCost + vehicleCost + phoneCost);
  const netEarnings  = round2(actualFare - totalCost);
  const netPerKm     = distance > 0 ? round2(netEarnings / distance) : 0;
  const netPerHour   = duration > 0 ? round2(netEarnings / (duration / 60)) : 0;

  return { fuelCost, vehicleCost, phoneCost, totalCost, netEarnings, netPerKm, netPerHour };
}

// ═══════════════════════════════════════════════════════════════════════════════
// REASON DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

export function detectReasons(
  fare: FareBreakdown,
  cost: CostBreakdown,
  distance: number,
  duration: number,
  waitingMinutes: number,
  peakSlot: PeakSlot,
  platform: BLRPlatform,
  c: EngineConstants = DEFAULT_CONSTANTS,
): FairnessReason[] {
  const reasons: FairnessReason[] = [];

  // 1. Long waiting time
  if (waitingMinutes > c.longWaitThresholdMin) {
    const expectedWaitPay = round2(waitingMinutes * c.waitingRate);
    reasons.push({
      code: 'LONG_WAIT',
      severity: waitingMinutes > 15 ? 'high' : 'medium',
      message: `Long waiting time of ${waitingMinutes} min — you should have earned ₹${expectedWaitPay} in waiting charges.`,
      impact: expectedWaitPay,
    });
  }

  // 2. Heavy Bengaluru traffic (duration much higher than distance suggests)
  const expectedDuration = (distance / 20) * 60; // 20 km/h avg in BLR traffic
  const trafficMult = c.trafficMultiplier[peakSlot];
  if (duration > expectedDuration * trafficMult) {
    const extraMins = round2(duration - expectedDuration);
    const extraPay  = round2(extraMins * c.ratePerMinute);
    reasons.push({
      code: 'HEAVY_TRAFFIC',
      severity: 'medium',
      message: `Heavy Bengaluru traffic added ~${Math.round(extraMins)} extra minutes — ₹${extraPay} in time cost not compensated.`,
      impact: extraPay,
    });
  }

  // 3. Peak hour not compensated
  if (peakSlot !== 'off-peak') {
    const expectedWithPeak    = fare.expectedFare;
    const expectedWithoutPeak = round2(fare.expectedFare - fare.peakBonus);
    const peakRatio = fare.actualFare / expectedWithPeak;
    if (peakRatio < c.peakUnderpaidThreshold) {
      reasons.push({
        code: 'PEAK_NOT_COMPENSATED',
        severity: 'high',
        message: `${PEAK_LABELS[peakSlot]} — expected ₹${fare.peakBonus} peak bonus not reflected in actual fare.`,
        impact: round2(expectedWithPeak - expectedWithoutPeak),
      });
    }
  }

  // 4. Fuel cost too high relative to fare
  const fuelRatio = cost.fuelCost / fare.actualFare;
  if (fuelRatio > c.highFuelRatioThreshold) {
    reasons.push({
      code: 'HIGH_FUEL_COST',
      severity: fuelRatio > 0.50 ? 'high' : 'medium',
      message: `Fuel cost (₹${cost.fuelCost}) is ${Math.round(fuelRatio * 100)}% of your fare — too high for this distance.`,
      impact: round2(cost.fuelCost - fare.actualFare * c.highFuelRatioThreshold),
    });
  }

  // 5. Distance underpaid (fare per km below threshold)
  const farePerKm = distance > 0 ? fare.actualFare / distance : 0;
  if (farePerKm < c.distanceUnderpaidThreshold) {
    const shortfall = round2((c.distanceUnderpaidThreshold - farePerKm) * distance);
    reasons.push({
      code: 'DISTANCE_UNDERPAID',
      severity: 'high',
      message: `Fare per km is ₹${farePerKm.toFixed(1)}/km — below the minimum viable ₹${c.distanceUnderpaidThreshold}/km for Bengaluru.`,
      impact: shortfall,
    });
  }

  // 6. Net earnings below minimum wage equivalent
  // Karnataka minimum wage ~₹400/day → ₹50/hr
  const minHourlyRate = 50;
  if (cost.netPerHour < minHourlyRate && cost.netPerHour > 0) {
    reasons.push({
      code: 'BELOW_MIN_WAGE',
      severity: 'high',
      message: `Net hourly rate ₹${cost.netPerHour.toFixed(0)}/hr is below Karnataka minimum wage equivalent of ₹${minHourlyRate}/hr.`,
      impact: round2((minHourlyRate - cost.netPerHour) * (duration / 60)),
    });
  }

  // 7. Platform-specific suppression patterns
  const suppressionRates: Record<BLRPlatform, number> = {
    Rapido: 0.40, Swiggy: 0.30, Zomato: 0.28, Ola: 0.25, Uber: 0.18,
  };
  if (fare.underpaymentPct > 15 && suppressionRates[platform] > 0.25) {
    reasons.push({
      code: 'PLATFORM_SUPPRESSION',
      severity: 'medium',
      message: `${platform} has a known pattern of fare suppression — this order is ${fare.underpaymentPct.toFixed(1)}% below expected.`,
      impact: round2(Math.abs(fare.difference)),
    });
  }

  // 8. Negative net earnings
  if (cost.netEarnings < 0) {
    reasons.push({
      code: 'NEGATIVE_NET',
      severity: 'high',
      message: `This trip cost you ₹${Math.abs(cost.netEarnings)} — you lost money after fuel and vehicle costs.`,
      impact: Math.abs(cost.netEarnings),
    });
  }

  return reasons;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FAIRNESS SCORE (0–100)
// ═══════════════════════════════════════════════════════════════════════════════

export function calcFairnessScore(
  fare: FareBreakdown,
  cost: CostBreakdown,
  reasons: FairnessReason[],
  c: EngineConstants = DEFAULT_CONSTANTS,
): number {
  // Start from pay ratio (0–100 base)
  const payRatio  = Math.min(fare.actualFare / fare.expectedFare, 1.2);
  let score       = Math.round(payRatio * 75); // max 90 from pay ratio alone

  // Bonus: positive net earnings
  if (cost.netEarnings > 0) score += 10;
  if (cost.netPerHour  > 80) score += 5;

  // Deductions from reasons
  const deductions: Record<string, number> = {
    NEGATIVE_NET:          25,
    BELOW_MIN_WAGE:        15,
    PEAK_NOT_COMPENSATED:  12,
    DISTANCE_UNDERPAID:    12,
    HIGH_FUEL_COST:         8,
    HEAVY_TRAFFIC:          5,
    LONG_WAIT:              5,
    PLATFORM_SUPPRESSION:   8,
  };
  for (const r of reasons) {
    score -= (deductions[r.code] ?? 5);
  }

  return Math.max(0, Math.min(100, score));
}

// ═══════════════════════════════════════════════════════════════════════════════
// STATUS LABEL
// ═══════════════════════════════════════════════════════════════════════════════

export function getStatus(score: number, c: EngineConstants = DEFAULT_CONSTANTS): FairnessStatus {
  if (score >= c.scoreExcellent)  return 'Excellent';
  if (score >= c.scoreFair)       return 'Fair';
  if (score >= c.scoreUnderpaid)  return 'Underpaid';
  return 'Highly Underpaid';
}

// ═══════════════════════════════════════════════════════════════════════════════
// RADAR SCORES (0–100 per dimension)
// ═══════════════════════════════════════════════════════════════════════════════

function calcRadarScores(
  fare: FareBreakdown,
  cost: CostBreakdown,
  peakSlot: PeakSlot,
  c: EngineConstants,
) {
  const payRatio = fare.actualFare / fare.expectedFare;

  // Pay Rate: how close actual is to expected
  const payRate = Math.min(100, Math.round(payRatio * 85));

  // Peak Compensation: was peak bonus reflected?
  const peakExpected = fare.peakBonus > 0 ? fare.peakBonus : 1;
  const peakActualShare = Math.min(fare.actualFare, fare.peakBonus) / peakExpected;
  const peakCompensation = peakSlot === 'off-peak' ? 80 : Math.min(100, Math.round(peakActualShare * 90));

  // Distance Fairness: fare per km vs expected per km
  const farePerKm = fare.actualFare / Math.max(1, fare.actualFare / c.ratePerKm);
  const distanceFairness = Math.min(100, Math.round(payRatio * 80));

  // Time Efficiency: net per hour vs 80 ₹/hr target
  const timeEfficiency = Math.min(100, Math.round((cost.netPerHour / 80) * 100));

  // Cost Coverage: does fare cover all costs?
  const costCoverage = Math.min(100, Math.round((fare.actualFare / (cost.totalCost * 1.5)) * 100));

  // Net Viability: is net positive and reasonable?
  const netViability = cost.netEarnings <= 0
    ? 0
    : Math.min(100, Math.round((cost.netEarnings / fare.actualFare) * 200));

  return { payRate, peakCompensation, distanceFairness, timeEfficiency, costCoverage, netViability };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN ENGINE FUNCTION — returns complete FairnessReport JSON
// ═══════════════════════════════════════════════════════════════════════════════

export interface EngineInput {
  jobId: string;
  platform: BLRPlatform;
  orderId: string;
  date: string;
  time: string;
  pickup: string;
  drop: string;
  distance: number;       // km
  duration: number;       // minutes (total trip including traffic)
  waitingMinutes: number; // minutes spent waiting at pickup
  actualFare: number;     // ₹ actually paid by platform
}

export function runFairnessEngine(
  input: EngineInput,
  constants: EngineConstants = DEFAULT_CONSTANTS,
): FairnessReport {
  const peakSlot    = getPeakSlot(input.time);
  const fare        = calcFareBreakdown(input.distance, input.duration, input.waitingMinutes, peakSlot, input.actualFare, constants);
  const cost        = calcCostBreakdown(input.distance, input.duration, input.actualFare, constants);
  const reasons     = detectReasons(fare, cost, input.distance, input.duration, input.waitingMinutes, peakSlot, input.platform, constants);
  const score       = calcFairnessScore(fare, cost, reasons, constants);
  const status      = getStatus(score, constants);
  const radarScores = calcRadarScores(fare, cost, peakSlot, constants);

  return {
    jobId:          input.jobId,
    platform:       input.platform,
    orderId:        input.orderId,
    date:           input.date,
    time:           input.time,
    peakSlot,
    pickup:         input.pickup,
    drop:           input.drop,
    distance:       input.distance,
    duration:       input.duration,
    waitingMinutes: input.waitingMinutes,
    fareBreakdown:  fare,
    costBreakdown:  cost,
    fairnessScore:  score,
    status,
    reasons,
    radarScores,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// BATCH ANALYSIS — run engine over an array of deliveries
// ═══════════════════════════════════════════════════════════════════════════════

export interface BatchSummary {
  totalJobs: number;
  totalFare: number;
  totalExpected: number;
  totalUnderpayment: number;
  avgFairnessScore: number;
  statusCounts: Record<FairnessStatus, number>;
  topReasonCodes: { code: string; count: number; totalImpact: number }[];
  platformSummary: Record<BLRPlatform, { jobs: number; avgScore: number; totalUnderpayment: number }>;
}

export function batchAnalyse(reports: FairnessReport[]): BatchSummary {
  const statusCounts: Record<FairnessStatus, number> = {
    Excellent: 0, Fair: 0, Underpaid: 0, 'Highly Underpaid': 0,
  };
  const reasonMap = new Map<string, { count: number; totalImpact: number }>();
  const platformMap = new Map<BLRPlatform, { jobs: number; scoreSum: number; underpayment: number }>();

  let totalFare = 0, totalExpected = 0, scoreSum = 0;

  for (const r of reports) {
    statusCounts[r.status]++;
    totalFare     += r.fareBreakdown.actualFare;
    totalExpected += r.fareBreakdown.expectedFare;
    scoreSum      += r.fairnessScore;

    for (const reason of r.reasons) {
      const existing = reasonMap.get(reason.code) ?? { count: 0, totalImpact: 0 };
      reasonMap.set(reason.code, { count: existing.count + 1, totalImpact: round2(existing.totalImpact + reason.impact) });
    }

    const pm = platformMap.get(r.platform) ?? { jobs: 0, scoreSum: 0, underpayment: 0 };
    platformMap.set(r.platform, {
      jobs:        pm.jobs + 1,
      scoreSum:    pm.scoreSum + r.fairnessScore,
      underpayment: round2(pm.underpayment + Math.max(0, -r.fareBreakdown.difference)),
    });
  }

  const topReasonCodes = [...reasonMap.entries()]
    .map(([code, v]) => ({ code, ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const platformSummary = Object.fromEntries(
    [...platformMap.entries()].map(([p, v]) => [
      p,
      { jobs: v.jobs, avgScore: Math.round(v.scoreSum / v.jobs), totalUnderpayment: v.underpayment },
    ])
  ) as Record<BLRPlatform, { jobs: number; avgScore: number; totalUnderpayment: number }>;

  return {
    totalJobs:          reports.length,
    totalFare:          round2(totalFare),
    totalExpected:      round2(totalExpected),
    totalUnderpayment:  round2(Math.max(0, totalExpected - totalFare)),
    avgFairnessScore:   Math.round(scoreSum / reports.length),
    statusCounts,
    topReasonCodes,
    platformSummary,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const STATUS_CONFIG: Record<FairnessStatus, { color: string; bg: string; ring: string; badge: string }> = {
  'Excellent':       { color: 'text-emerald-700', bg: 'bg-emerald-50',  ring: 'ring-emerald-200', badge: 'badge-green'  },
  'Fair':            { color: 'text-blue-700',    bg: 'bg-blue-50',     ring: 'ring-blue-200',    badge: 'badge-blue'   },
  'Underpaid':       { color: 'text-amber-700',   bg: 'bg-amber-50',    ring: 'ring-amber-200',   badge: 'badge-yellow' },
  'Highly Underpaid':{ color: 'text-red-700',     bg: 'bg-red-50',      ring: 'ring-red-200',     badge: 'badge-red'    },
};

export const REASON_LABELS: Record<string, string> = {
  LONG_WAIT:             'Long Waiting Time',
  HEAVY_TRAFFIC:         'Heavy Bengaluru Traffic',
  PEAK_NOT_COMPENSATED:  'Peak Hour Not Compensated',
  HIGH_FUEL_COST:        'Fuel Cost Too High',
  DISTANCE_UNDERPAID:    'Distance Underpaid',
  BELOW_MIN_WAGE:        'Below Minimum Wage',
  PLATFORM_SUPPRESSION:  'Platform Fare Suppression',
  NEGATIVE_NET:          'Negative Net Earnings',
};

export const SEVERITY_CONFIG: Record<Severity, { icon: string; color: string; bg: string }> = {
  high:   { icon: '🔴', color: 'text-red-700',    bg: 'bg-red-50 border-red-100'    },
  medium: { icon: '🟡', color: 'text-amber-700',  bg: 'bg-amber-50 border-amber-100' },
  low:    { icon: '🟢', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-100' },
};
