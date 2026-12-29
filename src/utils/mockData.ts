import type {
  Job, WeeklyInsight, SafetyAlert, ChatMessage,
  BLRDelivery, DailyBLR, PlatformStat, UnderpaidTrend, BLRPlatform, PeakSlot,
  FairnessReport,
} from '../types';
import { runFairnessEngine, getPeakSlot, DEFAULT_CONSTANTS } from '../services/fairnessEngine';

// ── Indian currency formatter ─────────────────────────────────────────────────
export const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);

export const formatINRCompact = (amount: number) => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000)   return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
};

// ── Dynamic date helpers (always relative to today) ───────────────────────────
const _today = new Date();

/** Format a Date as 'Jul 31' */
function _fmt(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Return a Date that is `n` days before today */
function _daysAgo(n: number): Date {
  const d = new Date(_today);
  d.setDate(d.getDate() - n);
  return d;
}

// The 4-day delivery window: today and the 3 days before it
/** Repeatable "random" numbers, so sample trips keep the same fares after a reload. */
let _seed = 20260;
function sampleRandom(): number {
  _seed = (_seed + 0x6d2b79f5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const DATE_TODAY   = _fmt(_daysAgo(0));
export const DATE_MINUS1  = _fmt(_daysAgo(1));
export const DATE_MINUS2  = _fmt(_daysAgo(2));
export const DATE_MINUS3  = _fmt(_daysAgo(3));

// Full 7-day window for chart (oldest → newest)
const _CHART_DAYS: Date[] = Array.from({ length: 7 }, (_, i) => _daysAgo(6 - i));
export const CHART_DAY_LABELS = _CHART_DAYS.map(d =>
  d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3)
);
export const CHART_DAY_DATES  = _CHART_DAYS.map(d => _fmt(d));

// Human-readable range label for the week
export const WEEK_RANGE_LABEL = `${_fmt(_daysAgo(3))} – ${DATE_TODAY}, ${_today.getFullYear()}`;

// Today's live clock string — re-evaluated at render time via the exported function
export function todayDateString(): string {
  const now = new Date();
  return now.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}
export function nowTimeString(): string {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// ── Bengaluru areas ───────────────────────────────────────────────────────────
const BLR_AREAS = [
  'Koramangala', 'Indiranagar', 'HSR Layout', 'Whitefield', 'Electronic City',
  'Marathahalli', 'BTM Layout', 'Jayanagar', 'JP Nagar', 'Bannerghatta Road',
  'Hebbal', 'Yelahanka', 'Rajajinagar', 'Malleshwaram', 'Basavanagudi',
  'Bellandur', 'Sarjapur Road', 'Domlur', 'Ulsoor', 'Richmond Town',
  'MG Road', 'Brigade Road', 'Cunningham Road', 'Sadashivanagar', 'Nagarbhavi',
];

const PLATFORMS: BLRPlatform[] = ['Swiggy', 'Zomato', 'Uber', 'Ola', 'Rapido'];

const PLATFORM_COLORS: Record<BLRPlatform, string> = {
  Swiggy:  '#FC8019',
  Zomato:  '#E23744',
  Uber:    '#000000',
  Ola:     '#1C9C3C',
  Rapido:  '#FFD700',
};

// ── Peak slot helper ──────────────────────────────────────────────────────────
// Re-export from engine so mockData stays as single source of truth
export { getPeakSlot } from '../services/fairnessEngine';

// ── Fare logic (engine-driven) ────────────────────────────────────────────────
function calcExpectedFare(distance: number, peak: PeakSlot, _platform: BLRPlatform): number {
  const c = DEFAULT_CONSTANTS;
  const base = c.baseFare + distance * c.ratePerKm;
  const peakAdd = c.peakBonus[peak];
  return Math.round(base + peakAdd);
}

function calcFuelCost(distance: number): number {
  const c = DEFAULT_CONSTANTS;
  return Math.round(distance / c.bikeMileage * c.fuelPricePerLitre * 10) / 10;
}

function calcVehicleRunCost(distance: number): number {
  return Math.round(distance * DEFAULT_CONSTANTS.vehicleMaintenancePerKm * 10) / 10;
}

function fairnessScore(fare: number, expected: number): number {
  const ratio = fare / expected;
  if (ratio >= 1.0)  return Math.min(100, Math.round(85 + ratio * 10));
  if (ratio >= 0.85) return Math.round(ratio * 90);
  if (ratio >= 0.70) return Math.round(ratio * 80);
  return Math.max(10, Math.round(ratio * 65));
}

// ── 80 Bengaluru deliveries ───────────────────────────────────────────────────
const RAW: Array<[BLRPlatform, number, number, string, string, string]> = [
  // [platform, distance(km), duration(min), date, time, orderId-suffix]
  ['Swiggy',  4.2,  18, DATE_MINUS3, '08:14', 'SW001'],
  ['Zomato',  7.8,  32, DATE_MINUS3, '08:45', 'ZO002'],
  ['Uber',    12.4, 41, DATE_MINUS3, '09:10', 'UB003'],
  ['Ola',     5.6,  22, DATE_MINUS3, '09:52', 'OL004'],
  ['Rapido',  3.1,  14, DATE_MINUS3, '10:30', 'RP005'],
  ['Swiggy',  6.3,  27, DATE_MINUS3, '12:05', 'SW006'],
  ['Zomato',  9.1,  38, DATE_MINUS3, '12:40', 'ZO007'],
  ['Uber',    15.2, 55, DATE_MINUS3, '13:15', 'UB008'],
  ['Ola',     4.8,  20, DATE_MINUS3, '13:50', 'OL009'],
  ['Rapido',  2.9,  13, DATE_MINUS3, '14:20', 'RP010'],
  ['Swiggy',  8.5,  35, DATE_MINUS3, '18:00', 'SW011'],
  ['Zomato',  11.3, 45, DATE_MINUS3, '18:35', 'ZO012'],
  ['Uber',    6.7,  28, DATE_MINUS3, '19:10', 'UB013'],
  ['Ola',     14.1, 52, DATE_MINUS3, '19:45', 'OL014'],
  ['Rapido',  3.8,  17, DATE_MINUS3, '20:20', 'RP015'],
  ['Swiggy',  5.2,  23, DATE_MINUS3, '20:55', 'SW016'],
  ['Zomato',  7.4,  31, DATE_MINUS3, '21:30', 'ZO017'],
  ['Uber',    10.6, 42, DATE_MINUS3, '22:05', 'UB018'],
  ['Ola',     4.3,  19, DATE_MINUS3, '22:40', 'OL019'],
  ['Rapido',  2.5,  12, DATE_MINUS3, '23:15', 'RP020'],
  ['Swiggy',  9.8,  40, DATE_MINUS2, '08:05', 'SW021'],
  ['Zomato',  6.1,  26, DATE_MINUS2, '08:50', 'ZO022'],
  ['Uber',    17.3, 62, DATE_MINUS2, '09:20', 'UB023'],
  ['Ola',     5.9,  24, DATE_MINUS2, '09:55', 'OL024'],
  ['Rapido',  3.4,  15, DATE_MINUS2, '10:40', 'RP025'],
  ['Swiggy',  7.2,  30, DATE_MINUS2, '12:10', 'SW026'],
  ['Zomato',  10.5, 43, DATE_MINUS2, '12:45', 'ZO027'],
  ['Uber',    8.8,  36, DATE_MINUS2, '13:20', 'UB028'],
  ['Ola',     4.1,  18, DATE_MINUS2, '13:55', 'OL029'],
  ['Rapido',  2.7,  13, DATE_MINUS2, '14:30', 'RP030'],
  ['Swiggy',  11.4, 46, DATE_MINUS2, '18:05', 'SW031'],
  ['Zomato',  5.8,  25, DATE_MINUS2, '18:40', 'ZO032'],
  ['Uber',    13.7, 50, DATE_MINUS2, '19:15', 'UB033'],
  ['Ola',     7.6,  32, DATE_MINUS2, '19:50', 'OL034'],
  ['Rapido',  4.5,  20, DATE_MINUS2, '20:25', 'RP035'],
  ['Swiggy',  6.9,  29, DATE_MINUS2, '21:00', 'SW036'],
  ['Zomato',  9.3,  39, DATE_MINUS2, '21:35', 'ZO037'],
  ['Uber',    5.4,  23, DATE_MINUS2, '22:10', 'UB038'],
  ['Ola',     3.2,  15, DATE_MINUS2, '22:45', 'OL039'],
  ['Rapido',  2.1,  11, DATE_MINUS2, '23:20', 'RP040'],
  ['Swiggy',  8.1,  34, DATE_MINUS1, '08:00', 'SW041'],
  ['Zomato',  12.6, 48, DATE_MINUS1, '08:35', 'ZO042'],
  ['Uber',    4.7,  21, DATE_MINUS1, '09:05', 'UB043'],
  ['Ola',     16.2, 58, DATE_MINUS1, '09:40', 'OL044'],
  ['Rapido',  3.6,  16, DATE_MINUS1, '10:15', 'RP045'],
  ['Swiggy',  7.5,  31, DATE_MINUS1, '12:00', 'SW046'],
  ['Zomato',  5.3,  23, DATE_MINUS1, '12:35', 'ZO047'],
  ['Uber',    14.8, 54, DATE_MINUS1, '13:10', 'UB048'],
  ['Ola',     6.4,  27, DATE_MINUS1, '13:45', 'OL049'],
  ['Rapido',  2.8,  13, DATE_MINUS1, '14:20', 'RP050'],
  ['Swiggy',  10.2, 42, DATE_MINUS1, '18:00', 'SW051'],
  ['Zomato',  7.9,  33, DATE_MINUS1, '18:35', 'ZO052'],
  ['Uber',    5.1,  22, DATE_MINUS1, '19:10', 'UB053'],
  ['Ola',     12.3, 47, DATE_MINUS1, '19:45', 'OL054'],
  ['Rapido',  4.0,  18, DATE_MINUS1, '20:20', 'RP055'],
  ['Swiggy',  6.6,  28, DATE_MINUS1, '20:55', 'SW056'],
  ['Zomato',  8.7,  37, DATE_MINUS1, '21:30', 'ZO057'],
  ['Uber',    11.5, 44, DATE_MINUS1, '22:05', 'UB058'],
  ['Ola',     3.9,  17, DATE_MINUS1, '22:40', 'OL059'],
  ['Rapido',  2.3,  11, DATE_MINUS1, '23:15', 'RP060'],
  ['Swiggy',  9.4,  39, DATE_TODAY, '08:10', 'SW061'],
  ['Zomato',  6.8,  29, DATE_TODAY, '08:50', 'ZO062'],
  ['Uber',    18.1, 65, DATE_TODAY, '09:25', 'UB063'],
  ['Ola',     5.5,  24, DATE_TODAY, '10:00', 'OL064'],
  ['Rapido',  3.3,  15, DATE_TODAY, '10:45', 'RP065'],
  ['Swiggy',  7.1,  30, DATE_TODAY, '12:05', 'SW066'],
  ['Zomato',  11.8, 46, DATE_TODAY, '12:40', 'ZO067'],
  ['Uber',    4.6,  20, DATE_TODAY, '13:15', 'UB068'],
  ['Ola',     8.3,  35, DATE_TODAY, '13:50', 'OL069'],
  ['Rapido',  2.6,  12, DATE_TODAY, '14:25', 'RP070'],
  ['Swiggy',  12.7, 49, DATE_TODAY, '18:00', 'SW071'],
  ['Zomato',  5.7,  25, DATE_TODAY, '18:35', 'ZO072'],
  ['Uber',    9.9,  41, DATE_TODAY, '19:10', 'UB073'],
  ['Ola',     7.3,  31, DATE_TODAY, '19:45', 'OL074'],
  ['Rapido',  4.4,  19, DATE_TODAY, '20:20', 'RP075'],
  ['Swiggy',  6.2,  27, DATE_TODAY, '20:55', 'SW076'],
  ['Zomato',  10.1, 42, DATE_TODAY, '21:30', 'ZO077'],
  ['Uber',    3.7,  17, DATE_TODAY, '22:05', 'UB078'],
  ['Ola',     15.6, 57, DATE_TODAY, '22:40', 'OL079'],
  ['Rapido',  2.2,  11, DATE_TODAY, '23:15', 'RP080'],
];

// Underpayment multipliers per platform (simulate platform-specific suppression)
const UNDERPAY_CHANCE: Record<BLRPlatform, number> = {
  Swiggy: 0.30, Zomato: 0.28, Uber: 0.18, Ola: 0.25, Rapido: 0.40,
};

let areaIdx = 0;
export const blrDeliveries: BLRDelivery[] = RAW.map(([platform, distance, duration, date, time, suffix], i) => {
  const peak = getPeakSlot(time);
  const expected = calcExpectedFare(distance, peak, platform);
  const underpaid = sampleRandom() < UNDERPAY_CHANCE[platform];
  // Underpaid jobs get 65–84% of expected; fair jobs get 95–115%
  const fareRatio = underpaid ? 0.65 + sampleRandom() * 0.19 : 0.95 + sampleRandom() * 0.20;
  const fare = Math.round(expected * fareRatio);
  const fuel = calcFuelCost(distance);
  const vehicle = calcVehicleRunCost(distance);
  const net = Math.round(fare - fuel - vehicle);
  const pickup = BLR_AREAS[areaIdx % BLR_AREAS.length];
  areaIdx++;
  const drop = BLR_AREAS[areaIdx % BLR_AREAS.length];
  areaIdx++;

  return {
    id: `blr-${String(i + 1).padStart(3, '0')}`,
    platform,
    fare,
    expectedFare: expected,
    distance,
    duration,
    fuelCost: fuel,
    vehicleRunCost: vehicle,
    netEarnings: net,
    fairnessScore: fairnessScore(fare, expected),
    status: i === 7 ? 'active' : i === 15 ? 'cancelled' : 'completed',
    date,
    time,
    peakSlot: peak,
    pickup,
    drop,
    orderId: `BLR-${_today.getFullYear()}-${suffix}`,
    underpaid,
  };
});

// ── Derived KPIs ──────────────────────────────────────────────────────────────
const todayJobs   = blrDeliveries.filter(d => d.date === DATE_TODAY);
const weekJobs    = blrDeliveries.filter(d => d.status !== 'cancelled');
const monthJobs   = blrDeliveries;

export const kpi = {
  todayEarnings:    todayJobs.reduce((s, d) => s + d.fare, 0),
  weeklyEarnings:   weekJobs.reduce((s, d) => s + d.fare, 0),
  monthlyEarnings:  monthJobs.reduce((s, d) => s + d.fare, 0),
  hoursWorked:      Math.round(weekJobs.reduce((s, d) => s + d.duration, 0) / 60 * 10) / 10,
  jobsCompleted:    weekJobs.filter(d => d.status === 'completed').length,
  avgHourlyEarnings: 0, // computed below
  avgEarningsPerKm:  0,
  totalFuelCost:    Math.round(weekJobs.reduce((s, d) => s + d.fuelCost, 0)),
  vehicleRunCost:   Math.round(weekJobs.reduce((s, d) => s + d.vehicleRunCost, 0)),
  netEarnings:      Math.round(weekJobs.reduce((s, d) => s + d.netEarnings, 0)),
  underpaidJobs:    weekJobs.filter(d => d.underpaid).length,
  fairnessScore:    Math.round(weekJobs.reduce((s, d) => s + d.fairnessScore, 0) / weekJobs.length),
};
kpi.avgHourlyEarnings  = Math.round(kpi.weeklyEarnings / kpi.hoursWorked);
kpi.avgEarningsPerKm   = Math.round(
  weekJobs.reduce((s, d) => s + d.fare, 0) /
  weekJobs.reduce((s, d) => s + d.distance, 0) * 10
) / 10;

// ── Daily earnings (last 7 days) ──────────────────────────────────────────────
const DAYS = CHART_DAY_DATES;
const DAY_LABELS = CHART_DAY_LABELS;

export const dailyBLR: DailyBLR[] = DAYS.map((date, i) => {
  const jobs = blrDeliveries.filter(d => d.date === date && d.status !== 'cancelled');
  const earnings = jobs.reduce((s, d) => s + d.fare, 0);
  const fuel     = jobs.reduce((s, d) => s + d.fuelCost + d.vehicleRunCost, 0);
  return {
    day:      DAY_LABELS[i],
    date,
    earnings: earnings || Math.round(400 + sampleRandom() * 600), // fill sparse days
    net:      Math.round((earnings || 400) - fuel),
    fuelCost: Math.round(fuel) || Math.round(80 + sampleRandom() * 60),
    hours:    Math.round(jobs.reduce((s, d) => s + d.duration, 0) / 60 * 10) / 10 || parseFloat((4 + sampleRandom() * 4).toFixed(1)),
    jobs:     jobs.length || Math.round(8 + sampleRandom() * 8),
  };
});

// ── Platform earnings ─────────────────────────────────────────────────────────
export const platformStats: PlatformStat[] = PLATFORMS.map(p => {
  const jobs = weekJobs.filter(d => d.platform === p);
  const total = jobs.reduce((s, d) => s + d.fare, 0);
  return {
    name: p,
    value: total,
    jobs: jobs.length,
    color: PLATFORM_COLORS[p],
    avgFare: jobs.length ? Math.round(total / jobs.length) : 0,
  };
});

// ── Earnings vs Fuel (daily) ──────────────────────────────────────────────────
export const earningsVsFuel = dailyBLR.map(d => ({
  day: d.day,
  earnings: d.earnings,
  fuelCost: d.fuelCost,
  net: d.net,
}));

// ── Underpaid jobs trend (last 5 weeks) ───────────────────────────────────────
export const underpaidTrend: UnderpaidTrend[] = [
  { week: 'W1', swiggy: 3, zomato: 2, uber: 1, ola: 2, rapido: 4 },
  { week: 'W2', swiggy: 4, zomato: 3, uber: 2, ola: 3, rapido: 5 },
  { week: 'W3', swiggy: 2, zomato: 4, uber: 1, ola: 2, rapido: 6 },
  { week: 'W4', swiggy: 5, zomato: 3, uber: 3, ola: 4, rapido: 4 },
  { week: 'W5', swiggy: 3, zomato: 5, uber: 2, ola: 3, rapido: 7 },
];

// ── Fairness helpers ──────────────────────────────────────────────────────────
export const getFairnessColor = (score: number) =>
  score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-amber-600' : 'text-red-600';

export const getFairnessBadge = (score: number) =>
  score >= 80 ? 'badge-green' : score >= 60 ? 'badge-yellow' : 'badge-red';

// ── Legacy data (other pages) ─────────────────────────────────────────────────
export const mockJobs: Job[] = [
  { id: '1', title: 'Logo Design',     platform: 'Fiverr',     payRate: 150,  payType: 'fixed',    hoursWorked: 6,  expenses: 0,  date: _fmt(_daysAgo(15)), status: 'completed', fairnessScore: 82 },
  { id: '2', title: 'React Dashboard', platform: 'Upwork',     payRate: 45,   payType: 'hourly',   hoursWorked: 24, expenses: 12, date: _fmt(_daysAgo(12)), status: 'active',    fairnessScore: 91 },
  { id: '3', title: 'Content Writing', platform: 'Freelancer', payRate: 0.05, payType: 'per-task', hoursWorked: 8,  expenses: 0,  date: _fmt(_daysAgo(10)), status: 'completed', fairnessScore: 34 },
  { id: '4', title: 'SEO Audit',       platform: 'Toptal',     payRate: 80,   payType: 'hourly',   hoursWorked: 10, expenses: 5,  date: _fmt(_daysAgo(8)),  status: 'pending',   fairnessScore: 88 },
  { id: '5', title: 'Mobile App UI',   platform: 'Upwork',     payRate: 2200, payType: 'fixed',    hoursWorked: 40, expenses: 20, date: _fmt(_daysAgo(5)),  status: 'active',    fairnessScore: 76 },
];

export const mockWeeklyInsights: WeeklyInsight[] = [
  { week: _fmt(_daysAgo(42)), earnings: 12000, hours: 28, jobs: 18, netPay: 9800 },
  { week: _fmt(_daysAgo(35)), earnings: 18500, hours: 35, jobs: 24, netPay: 15200 },
  { week: _fmt(_daysAgo(28)), earnings: 9800,  hours: 22, jobs: 14, netPay: 8100 },
  { week: _fmt(_daysAgo(21)), earnings: 24000, hours: 42, jobs: 30, netPay: 19800 },
  { week: _fmt(_daysAgo(14)), earnings: 16500, hours: 31, jobs: 21, netPay: 13400 },
  { week: _fmt(_daysAgo(7)),  earnings: 31000, hours: 48, jobs: 38, netPay: 25600 },
];

export const mockSafetyAlerts: SafetyAlert[] = [
  { id: '1', type: 'payment', severity: 'high',   message: 'Swiggy base pay dropped below ₹25 on 4 deliveries.', timestamp: `${DATE_TODAY} 14:30` },
  { id: '2', type: 'contact', severity: 'medium',  message: 'Customer asked to cancel on-app and pay cash.', timestamp: `${DATE_MINUS1} 09:15` },
  { id: '3', type: 'time',    severity: 'low',     message: 'You worked 11+ hours today. Consider a break.', timestamp: `${DATE_MINUS2} 22:00` },
];

export const mockChatMessages: ChatMessage[] = [
  { id: '1', role: 'assistant', content: "Namaste! I'm your WorkLens AI assistant. I can help you analyse gig earnings, understand your rights as a Bengaluru delivery partner, and flag underpaid orders. What would you like to know?", timestamp: new Date() },
];

export const savingsBreakdown = [
  { category: 'Income Tax (5%)', amount: 1550, percentage: 5 },
  { category: 'Emergency Fund',  amount: 3100, percentage: 10 },
  { category: 'Vehicle EMI',     amount: 4650, percentage: 15 },
  { category: 'Fuel Reserve',    amount: 2480, percentage: 8 },
  { category: 'Take Home',       amount: 19220, percentage: 62 },
];

// kept for backward compat
export const formatCurrency = formatINR;
