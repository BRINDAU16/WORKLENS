/**
 * WorkLens Fatigue Engine — Bengaluru gig worker safety.
 *
 * Formula:
 *   Fatigue = (hoursWorked × 5) + (continuousHours × 10) + (trafficIntensity × 5) − (breakMinutes × 0.5)
 *
 * Risk:  0–40 → Low | 41–70 → Moderate | 71+ → High
 */

export type TrafficIntensity = 1 | 2 | 3; // 1=Low, 2=Medium, 3=Heavy BLR Traffic
export type FatigueRisk = 'Low' | 'Moderate' | 'High';

export interface FatigueInput {
  hoursWorked: number;       // total hours worked today
  continuousHours: number;   // hours without a break
  breakMinutes: number;      // total break time taken today
  tripsCompleted: number;    // number of trips done
  distanceTravelled: number; // km today
  trafficIntensity: TrafficIntensity;
}

export interface FatigueResult {
  score: number;
  risk: FatigueRisk;
  breakdown: {
    hoursComponent: number;
    continuousComponent: number;
    trafficComponent: number;
    breakReduction: number;
  };
  suggestions: Suggestion[];
  shouldStopDriving: boolean;
}

export interface Suggestion {
  icon: string;
  text: string;
  priority: 'critical' | 'warning' | 'info';
}

export const TRAFFIC_LABELS: Record<TrafficIntensity, string> = {
  1: 'Low Traffic',
  2: 'Medium Traffic',
  3: 'Heavy Bengaluru Traffic',
};

export function calcFatigue(input: FatigueInput): FatigueResult {
  const hoursComponent      = input.hoursWorked * 5;
  const continuousComponent = input.continuousHours * 10;
  const trafficComponent    = input.trafficIntensity * 5;
  const breakReduction      = input.breakMinutes * 0.5;

  const raw   = hoursComponent + continuousComponent + trafficComponent - breakReduction;
  const score = Math.max(0, Math.round(raw));

  const risk: FatigueRisk =
    score <= 40 ? 'Low' :
    score <= 70 ? 'Moderate' : 'High';

  const suggestions = buildSuggestions(input, score, risk);
  const shouldStopDriving = score > 80 || input.continuousHours >= 4;

  return {
    score,
    risk,
    breakdown: { hoursComponent, continuousComponent, trafficComponent, breakReduction },
    suggestions,
    shouldStopDriving,
  };
}

function buildSuggestions(input: FatigueInput, score: number, risk: FatigueRisk): Suggestion[] {
  const s: Suggestion[] = [];

  // Critical — stop driving
  if (score > 80 || input.continuousHours >= 4) {
    s.push({ icon: '🛑', text: 'End your shift now. Your fatigue level is dangerously high — driving is unsafe.', priority: 'critical' });
  }

  // Continuous driving
  if (input.continuousHours >= 3 && input.continuousHours < 4) {
    s.push({ icon: '⏸️', text: 'You\'ve been driving for 3+ hours without a proper break. Pull over for at least 20 minutes.', priority: 'critical' });
  } else if (input.continuousHours >= 2) {
    s.push({ icon: '☕', text: 'Take a 15-minute break soon. Continuous driving beyond 2 hours increases accident risk significantly.', priority: 'warning' });
  }

  // Break suggestion
  if (input.breakMinutes < 20 && input.hoursWorked >= 4) {
    s.push({ icon: '🪑', text: 'You\'ve taken less than 20 minutes of breaks today. Find a safe spot to rest for 15–20 minutes.', priority: 'warning' });
  }

  // Hydration
  if (input.hoursWorked >= 3 || input.trafficIntensity === 3) {
    s.push({ icon: '💧', text: 'Drink water now. Dehydration worsens fatigue and slows reaction time — especially in Bengaluru heat.', priority: risk === 'High' ? 'warning' : 'info' });
  }

  // Heavy traffic
  if (input.trafficIntensity === 3 && score > 40) {
    s.push({ icon: '🚦', text: 'Heavy Bengaluru traffic adds significant mental fatigue. Avoid long-distance orders until traffic eases.', priority: 'warning' });
  }

  // Long distance
  if (input.distanceTravelled > 80) {
    s.push({ icon: '📍', text: `You've covered ${input.distanceTravelled} km today. Avoid orders beyond 8 km — short trips are safer at this fatigue level.`, priority: 'warning' });
  }

  // Too many trips
  if (input.tripsCompleted >= 15) {
    s.push({ icon: '🔢', text: `${input.tripsCompleted} trips completed today. Consider wrapping up — diminishing returns and rising risk beyond 15 trips.`, priority: 'warning' });
  }

  // Low risk — positive reinforcement
  if (risk === 'Low' && score <= 20) {
    s.push({ icon: '✅', text: 'You\'re in great shape! Keep taking regular breaks every 90 minutes to stay this way.', priority: 'info' });
  } else if (risk === 'Low') {
    s.push({ icon: '👍', text: 'Fatigue is manageable. Keep your break routine and stay hydrated.', priority: 'info' });
  }

  // Avoid another long ride
  if (score >= 55) {
    s.push({ icon: '🚫', text: 'Avoid accepting long-distance orders (10+ km). Stick to short, nearby trips only.', priority: risk === 'High' ? 'critical' : 'warning' });
  }

  return s;
}
