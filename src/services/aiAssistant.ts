/**
 * WorkLens AI Assistant — rule-based engine for Bengaluru gig workers.
 * No external API needed. Uses fairness engine data as context.
 * All answers ≤ 150 words, plain English, supportive tone.
 */

import {
  calcFareBreakdown, calcCostBreakdown, detectReasons,
  calcFairnessScore, getStatus, getPeakSlot, DEFAULT_CONSTANTS, PEAK_LABELS,
} from './fairnessEngine';
import type { BLRPlatform } from '../types';
import { blrDeliveries, kpi, formatINR } from '../utils/mockData';

// ── Trip context (last completed delivery) ────────────────────────────────────
const lastTrip = blrDeliveries.filter(d => d.status === 'completed').slice(-1)[0];

export interface TripContext {
  platform: BLRPlatform;
  fare: number;
  distance: number;
  duration: number;
  pickup: string;
  drop: string;
  time: string;
  date: string;
}

export const defaultContext: TripContext = {
  platform: lastTrip.platform,
  fare:     lastTrip.fare,
  distance: lastTrip.distance,
  duration: lastTrip.duration,
  pickup:   lastTrip.pickup,
  drop:     lastTrip.drop,
  time:     lastTrip.time,
  date:     lastTrip.date,
};

// ── Intent detection ──────────────────────────────────────────────────────────
type Intent =
  | 'fare_fair'
  | 'actual_earnings'
  | 'fuel_cost'
  | 'accept_order'
  | 'should_complain'
  | 'rights'
  | 'platform_info'
  | 'peak_hours'
  | 'weekly_summary'
  | 'greeting'
  | 'unknown';

function detectIntent(q: string): Intent {
  const t = q.toLowerCase();
  if (/fair|cheat|underpaid|correct|right fare|proper|scam/.test(t))         return 'fare_fair';
  if (/earn|net|profit|take home|actual|made|got|received/.test(t))          return 'actual_earnings';
  if (/fuel|petrol|cost|expense|spend|diesel/.test(t))                       return 'fuel_cost';
  if (/accept|take|should i|worth it|good order|reject/.test(t))             return 'accept_order';
  if (/complain|complaint|report|dispute|raise|escalate|fight/.test(t))      return 'should_complain';
  if (/right|law|legal|protect|rule|policy|minimum wage|labour/.test(t))     return 'rights';
  if (/swiggy|zomato|uber|ola|rapido|platform|app/.test(t))                  return 'platform_info';
  if (/peak|rush|surge|bonus|time|when|best time/.test(t))                   return 'peak_hours';
  if (/week|month|total|summary|overall|how much did i|this week/.test(t))   return 'weekly_summary';
  if (/hi|hello|hey|namaste|help|start/.test(t))                             return 'greeting';
  return 'unknown';
}

// ── Detect platform mentioned in query ───────────────────────────────────────
function detectPlatform(q: string): BLRPlatform | null {
  const t = q.toLowerCase();
  if (t.includes('swiggy'))  return 'Swiggy';
  if (t.includes('zomato'))  return 'Zomato';
  if (t.includes('uber'))    return 'Uber';
  if (t.includes('ola'))     return 'Ola';
  if (t.includes('rapido'))  return 'Rapido';
  return null;
}

// ── Parse trip details from natural language ──────────────────────────────────
// e.g. "₹120 for 8km" or "fare 150 distance 10km 30 minutes"
function parseTripFromQuery(q: string): Partial<TripContext> {
  const fareM    = q.match(/(?:₹|rs\.?|fare[:\s]+)\s*(\d+)/i);
  const distM    = q.match(/(\d+(?:\.\d+)?)\s*km/i);
  const durM     = q.match(/(\d+)\s*min/i);
  const platform = detectPlatform(q);
  return {
    ...(fareM    && { fare:     parseFloat(fareM[1]) }),
    ...(distM    && { distance: parseFloat(distM[1]) }),
    ...(durM     && { duration: parseInt(durM[1]) }),
    ...(platform && { platform }),
  };
}

// ── Response generators ───────────────────────────────────────────────────────

function respondFareFair(ctx: TripContext): string {
  const peak = getPeakSlot(ctx.time);
  const fare = calcFareBreakdown(ctx.distance, ctx.duration, 0, peak, ctx.fare);
  const status = getStatus(calcFairnessScore(fare, calcCostBreakdown(ctx.distance, ctx.duration, ctx.fare), [], DEFAULT_CONSTANTS));
  const diff = fare.difference;
  const pct  = fare.underpaymentPct;

  if (diff >= 0) {
    return `✅ Your ${ctx.platform} fare of ${formatINR(ctx.fare)} for ${ctx.distance} km looks fair! Expected was ${formatINR(fare.expectedFare)} — you actually got ${formatINR(diff)} extra. Good job picking this order! 👍`;
  }
  if (pct < 10) {
    return `🟡 Your fare of ${formatINR(ctx.fare)} is slightly below the expected ${formatINR(fare.expectedFare)} for ${ctx.distance} km on ${ctx.platform} — about ${pct.toFixed(0)}% less. Not a big deal, but worth watching if it keeps happening.`;
  }
  return `🔴 This ${ctx.platform} fare looks unfair. You got ${formatINR(ctx.fare)} but should have earned around ${formatINR(fare.expectedFare)} for ${ctx.distance} km during ${PEAK_LABELS[peak]}. That's ${pct.toFixed(0)}% less than expected — status: **${status}**. Consider raising a complaint.`;
}

function respondActualEarnings(ctx: TripContext): string {
  const cost = calcCostBreakdown(ctx.distance, ctx.duration, ctx.fare);
  const emoji = cost.netEarnings > 0 ? '💰' : '😟';
  return `${emoji} For your ${ctx.platform} trip (${ctx.distance} km, ${ctx.duration} min):
• Fare received: ${formatINR(ctx.fare)}
• Fuel cost: ${formatINR(cost.fuelCost)}
• Vehicle wear: ${formatINR(cost.vehicleCost)}
• Phone/data: ${formatINR(cost.phoneCost)}
• **Net earnings: ${formatINR(cost.netEarnings)}**
• That's ${formatINR(Math.round(cost.netPerHour))}/hr and ${formatINR(cost.netPerKm)}/km after all costs.${cost.netEarnings < 0 ? '\n⚠️ You actually lost money on this trip!' : ''}`;
}

function respondFuelCost(ctx: TripContext): string {
  const cost = calcCostBreakdown(ctx.distance, ctx.duration, ctx.fare);
  const pct  = Math.round((cost.fuelCost / ctx.fare) * 100);
  const warn = pct > 35 ? '⚠️ That\'s over 35% of your fare — this trip was fuel-heavy.' : '✅ Fuel cost is within a healthy range.';
  return `⛽ For ${ctx.distance} km on ${ctx.platform}:
• Fuel used: ~${(ctx.distance / DEFAULT_CONSTANTS.bikeMileage).toFixed(2)} litres
• Fuel cost: ${formatINR(cost.fuelCost)} (at ₹108/L, 40 km/L mileage)
• Vehicle wear: ${formatINR(cost.vehicleCost)}
• Total running cost: ${formatINR(cost.totalCost)}
• That's ${pct}% of your ₹${ctx.fare} fare.
${warn}`;
}

function respondAcceptOrder(ctx: TripContext): string {
  const peak = getPeakSlot(ctx.time);
  const fare = calcFareBreakdown(ctx.distance, ctx.duration, 0, peak, ctx.fare);
  const cost = calcCostBreakdown(ctx.distance, ctx.duration, ctx.fare);
  const ratio = ctx.fare / fare.expectedFare;

  if (cost.netEarnings < 0) {
    return `❌ Don't accept this order. After fuel and costs, you'd actually lose ${formatINR(Math.abs(cost.netEarnings))} on this ${ctx.distance} km trip for ${formatINR(ctx.fare)}. The fare is too low for the distance.`;
  }
  if (ratio < 0.75) {
    return `⚠️ Think twice. The fare ${formatINR(ctx.fare)} is ${Math.round((1 - ratio) * 100)}% below what you should earn for ${ctx.distance} km. Your net would only be ${formatINR(cost.netEarnings)}. Only accept if you're in the area with nothing better.`;
  }
  if (peak !== 'off-peak') {
    return `✅ Good order to accept! It's ${PEAK_LABELS[peak]} — you'll earn ${formatINR(ctx.fare)} with a net of ${formatINR(cost.netEarnings)} after costs. Peak hours are your best earning window. Go for it! 🚀`;
  }
  return `✅ This looks like a decent order. ${formatINR(ctx.fare)} for ${ctx.distance} km gives you a net of ${formatINR(cost.netEarnings)} after fuel and costs — that's ${formatINR(Math.round(cost.netPerHour))}/hr. Worth taking.`;
}

function respondComplaint(ctx: TripContext): string {
  const peak    = getPeakSlot(ctx.time);
  const fare    = calcFareBreakdown(ctx.distance, ctx.duration, 0, peak, ctx.fare);
  const cost    = calcCostBreakdown(ctx.distance, ctx.duration, ctx.fare);
  const reasons = detectReasons(fare, cost, ctx.distance, ctx.duration, 0, peak, ctx.platform);

  if (reasons.length === 0) {
    return `🟢 No strong grounds for a complaint on this trip — the fare looks reasonable. But if you feel something was wrong, you can always raise it in the ${ctx.platform} app under Help → Trip Issues. Keep your order ID handy.`;
  }
  const topReason = reasons[0];
  const complaintSteps: Record<BLRPlatform, string> = {
    Swiggy:  'Swiggy app → Help → Earnings issue → Report',
    Zomato:  'Zomato app → Support → Payment issue',
    Uber:    'Uber Driver app → Help → Trip issues → Fare review',
    Ola:     'Ola Driver app → Support → Raise a ticket',
    Rapido:  'Rapido Captain app → Help → Fare dispute',
  };
  return `✊ Yes, you have grounds to complain! Main issue: **${topReason.message}** — estimated loss: ${formatINR(topReason.impact)}.

How to complain on ${ctx.platform}:
${complaintSteps[ctx.platform]}

Keep your order ID and screenshot ready. Be polite but firm. If unresolved, escalate to the National Consumer Helpline: 1800-11-4000.`;
}

function respondRights(_ctx: TripContext): string {
  return `⚖️ As a gig worker in India, you have these rights:

• **Minimum wage**: Karnataka sets ~₹400/day minimum — platforms must not pay below this effectively.
• **No arbitrary deductions**: Platforms cannot deduct from your fare without explanation.
• **Grievance redressal**: Every platform must have a complaint mechanism (IT Act 2021).
• **Social security**: Under the Code on Social Security 2020, gig workers may be eligible for benefits.
• **Right to information**: You can request a fare breakdown for any trip.

If your rights are violated, contact the Labour Commissioner of Karnataka or file on the National Consumer Helpline: 1800-11-4000.`;
}

function respondPlatformInfo(q: string, ctx: TripContext): string {
  const platform = detectPlatform(q) ?? ctx.platform;
  const info: Record<BLRPlatform, string> = {
    Swiggy:  `🟠 **Swiggy** pays a base fare + per-km rate. Peak bonuses apply during lunch (12–2 PM) and dinner (6–10 PM). Underpayment rate is ~30%. Best areas in BLR: Koramangala, Indiranagar, HSR Layout. Tip: batch orders during dinner rush for max earnings.`,
    Zomato:  `🔴 **Zomato** has similar rates to Swiggy. Underpayment rate ~28%. They sometimes reduce per-km rates without notice — check your rate card monthly. Best zones: Whitefield, Marathahalli, BTM Layout.`,
    Uber:    `⚫ **Uber** generally has the lowest underpayment rate (~18%) and better surge pricing transparency. Long-distance trips (10+ km) are most profitable. Avoid short trips under 3 km — fuel cost eats your margin.`,
    Ola:     `🟢 **Ola** underpayment rate is ~25%. They have a "guaranteed earnings" program — check if you're enrolled. Best strategy: work during morning peak (8–10 AM) in IT corridors like Electronic City and Whitefield.`,
    Rapido:  `🟡 **Rapido** has the highest underpayment rate (~40%) but also the highest volume of short trips. Works best for bike taxis in congested areas. Avoid long trips — the per-km rate doesn't cover fuel well beyond 8 km.`,
  };
  return info[platform];
}

function respondPeakHours(_ctx: TripContext): string {
  return `⏰ Best earning times in Bengaluru:

• **Morning Peak (8–10 AM)**: +₹15 bonus. IT workers heading to office. Best zones: Whitefield, Electronic City, Marathahalli.
• **Lunch Peak (12–2 PM)**: +₹20 bonus. Food delivery surge. Best zones: Koramangala, Indiranagar, MG Road.
• **Evening Peak (6–10 PM)**: +₹25 bonus. Highest traffic, highest demand. Best zones: everywhere! This is your golden window.
• **Night (10 PM–5 AM)**: +₹30 bonus. Lower volume but highest per-trip bonus. Safer to work in well-lit areas.

Avoid 2–6 PM — low demand, high fuel cost, no bonus. Use that time to rest! 😴`;
}

function respondWeeklySummary(): string {
  return `📊 Your week at a glance:
• Gross earnings: ${formatINR(kpi.weeklyEarnings)}
• Fuel + vehicle costs: ${formatINR(kpi.totalFuelCost + kpi.vehicleRunCost)}
• **Net take-home: ${formatINR(kpi.netEarnings)}**
• Hours worked: ${kpi.hoursWorked}h → ${formatINR(kpi.avgHourlyEarnings)}/hr net
• Jobs done: ${kpi.jobsCompleted} | Underpaid: ${kpi.underpaidJobs}
• Fairness score: ${kpi.fairnessScore}/100

${kpi.underpaidJobs > 5 ? `⚠️ ${kpi.underpaidJobs} underpaid jobs this week — consider raising complaints for the worst ones.` : `✅ Good week! Keep focusing on peak hours to improve your net further.`}`;
}

function respondGreeting(): string {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `${greeting}! 👋 I'm your WorkLens AI assistant, built for Bengaluru gig workers.

I can help you with:
• Was my fare fair?
• How much did I actually earn after fuel?
• Should I accept this order?
• Should I raise a complaint?
• What are my rights as a gig worker?
• Best times and zones to work in Bengaluru

Just ask me anything — I'll give you a straight, honest answer. What's on your mind?`;
}

function respondUnknown(q: string, ctx: TripContext): string {
  // Try to answer with trip context if numbers are present
  const parsed = parseTripFromQuery(q);
  if (parsed.fare && parsed.distance) {
    const merged = { ...ctx, ...parsed };
    const cost = calcCostBreakdown(merged.distance, merged.duration ?? ctx.duration, merged.fare);
    return `For a ${merged.distance} km trip earning ${formatINR(merged.fare)}:
• Fuel cost: ~${formatINR(cost.fuelCost)}
• Net earnings: ${formatINR(cost.netEarnings)} (${formatINR(Math.round(cost.netPerHour))}/hr)
${cost.netEarnings < 0 ? '⚠️ This trip costs you money — the fare is too low.' : '✅ This trip is profitable after costs.'}

Want me to check if the fare was fair, or help with something else?`;
  }
  return `I'm not sure I understood that fully. Try asking me things like:
• "Was my ₹150 fare for 8 km fair?"
• "How much fuel did I spend today?"
• "Should I accept a ₹120 Swiggy order for 10 km?"
• "What are my rights on Zomato?"

I'm here to help! 😊`;
}

// ── Main function ─────────────────────────────────────────────────────────────
export function getAIResponse(query: string, ctx: TripContext = defaultContext): string {
  const parsed  = parseTripFromQuery(query);
  const mergedCtx: TripContext = { ...ctx, ...parsed };
  const intent  = detectIntent(query);

  switch (intent) {
    case 'fare_fair':       return respondFareFair(mergedCtx);
    case 'actual_earnings': return respondActualEarnings(mergedCtx);
    case 'fuel_cost':       return respondFuelCost(mergedCtx);
    case 'accept_order':    return respondAcceptOrder(mergedCtx);
    case 'should_complain': return respondComplaint(mergedCtx);
    case 'rights':          return respondRights(mergedCtx);
    case 'platform_info':   return respondPlatformInfo(query, mergedCtx);
    case 'peak_hours':      return respondPeakHours(mergedCtx);
    case 'weekly_summary':  return respondWeeklySummary();
    case 'greeting':        return respondGreeting();
    default:                return respondUnknown(query, mergedCtx);
  }
}
