export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

export type BLRPlatform = 'Swiggy' | 'Zomato' | 'Uber' | 'Ola' | 'Rapido';
export type JobStatus = 'completed' | 'active' | 'cancelled';
export type Severity = 'low' | 'medium' | 'high';
export type PeakSlot = 'morning' | 'lunch' | 'evening' | 'night' | 'off-peak';

export interface BLRDelivery {
  id: string;
  platform: BLRPlatform;
  fare: number;           // ₹ actual paid
  expectedFare: number;   // ₹ estimated fair fare
  distance: number;       // km
  duration: number;       // minutes
  fuelCost: number;       // ₹
  vehicleRunCost: number; // ₹ wear & tear
  netEarnings: number;    // ₹ after all costs
  fairnessScore: number;  // 0–100
  status: JobStatus;
  date: string;           // '-1w'
  time: string;           // '08:14'
  peakSlot: PeakSlot;
  pickup: string;         // Bengaluru area
  drop: string;           // Bengaluru area
  orderId: string;
  underpaid: boolean;
  waitingMinutes?: number; // minutes spent waiting
}

export interface DailyBLR {
  day: string;
  date: string;
  earnings: number;
  net: number;
  fuelCost: number;
  hours: number;
  jobs: number;
}

export interface UnderpaidTrend {
  week: string;
  swiggy: number;
  zomato: number;
  uber: number;
  ola: number;
  rapido: number;
}

export interface PlatformStat {
  name: BLRPlatform;
  value: number;
  jobs: number;
  color: string;
  avgFare: number;
}

// ── OCR ──────────────────────────────────────────────────────────────────────

export interface OCRExtraction {
  platform: BLRPlatform | '';
  orderId: string;
  fare: string;
  distance: string;
  pickup: string;
  drop: string;
  duration: string;
  date: string;
  time: string;
  rawText: string;
  confidence: number;   // 0–1
  source: 'tesseract' | 'mock' | 'manual';
}

export interface OCRResult {
  success: boolean;
  data: OCRExtraction | null;
  error?: string;
}

// ── Fairness Engine types ────────────────────────────────────────────────────

export type FairnessStatus = 'Excellent' | 'Fair' | 'Underpaid' | 'Highly Underpaid';

export interface FairnessReason {
  code: string;
  severity: Severity;
  message: string;
  impact: number; // ₹ lost due to this reason
}

export interface CostBreakdown {
  fuelCost: number;        // ₹ (distance / mileage × fuelPrice)
  vehicleCost: number;     // ₹ (distance × ₹2.5)
  phoneCost: number;       // ₹ (distance × ₹0.50)
  totalCost: number;       // sum of above
  netEarnings: number;     // fare − totalCost
  netPerKm: number;        // netEarnings / distance
  netPerHour: number;      // netEarnings / (duration / 60)
}

export interface FareBreakdown {
  baseFare: number;
  distanceCharge: number;
  durationCharge: number;
  waitingCharge: number;
  peakBonus: number;
  expectedFare: number;
  actualFare: number;
  difference: number;      // actualFare − expectedFare (negative = underpaid)
  underpaymentPct: number; // % below expected (0 if overpaid)
}

export interface FairnessReport {
  jobId: string;
  platform: BLRPlatform;
  orderId: string;
  date: string;
  time: string;
  peakSlot: PeakSlot;
  pickup: string;
  drop: string;
  distance: number;
  duration: number;
  waitingMinutes: number;
  fareBreakdown: FareBreakdown;
  costBreakdown: CostBreakdown;
  fairnessScore: number;   // 0–100
  status: FairnessStatus;
  reasons: FairnessReason[];
  radarScores: {
    payRate: number;
    peakCompensation: number;
    distanceFairness: number;
    timeEfficiency: number;
    costCoverage: number;
    netViability: number;
  };
}

// ── Legacy (kept for other pages) ────────────────────────────────────────────

export interface Job {
  id: string;
  title: string;
  platform: string;
  payRate: number;
  payType: 'hourly' | 'fixed' | 'per-task';
  hoursWorked?: number;
  expenses?: number;
  date: string;
  status: 'active' | 'completed' | 'pending';
  fairnessScore?: number;
}

export interface WeeklyInsight {
  week: string;
  earnings: number;
  hours: number;
  jobs: number;
  netPay: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface SafetyAlert {
  id: string;
  type: 'location' | 'time' | 'contact' | 'payment';
  severity: Severity;
  message: string;
  timestamp: string;
}

export interface SavingsPlan {
  monthlyIncome: number;
  targetSavings: number;
  currentSavings: number;
  recommendations: string[];
  breakdown: { category: string; amount: number; percentage: number }[];
}

export type Theme = 'light' | 'dark';
