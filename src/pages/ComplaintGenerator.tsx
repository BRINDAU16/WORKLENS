import { useLocation } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Copy, Download, CheckCheck, RefreshCw,
  ChevronDown, AlertTriangle, IndianRupee, MapPin, Clock, Ruler,
} from 'lucide-react';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { blrDeliveries, formatINR } from '../utils/mockData';
import { calcFareBreakdown, calcCostBreakdown, detectReasons, getPeakSlot, PEAK_LABELS, REASON_LABELS } from '../services/fairnessEngine';
import type { BLRDelivery, BLRPlatform } from '../types';

// ── Platform config ───────────────────────────────────────────────────────────
const PLATFORM_COLORS: Record<BLRPlatform, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

const PLATFORM_SUPPORT: Record<BLRPlatform, { to: string; subject: string; portal: string }> = {
  Swiggy:  { to: 'delivery-support@swiggy.in',    subject: 'Fare Dispute – Order #{orderId}',         portal: 'Swiggy Delivery App → Help → Earnings Issue' },
  Zomato:  { to: 'partner-support@zomato.com',    subject: 'Payment Dispute – Order #{orderId}',      portal: 'Zomato App → Support → Payment Issue' },
  Uber:    { to: 'driver-support@uber.com',        subject: 'Trip Fare Review Request – {orderId}',   portal: 'Uber Driver App → Help → Trip Issues → Fare Review' },
  Ola:     { to: 'driver.support@olacabs.com',     subject: 'Earnings Dispute – Booking #{orderId}',  portal: 'Ola Driver App → Support → Raise a Ticket' },
  Rapido:  { to: 'captain.support@rapido.bike',    subject: 'Fare Dispute – Ride #{orderId}',         portal: 'Rapido Captain App → Help → Fare Dispute' },
};

const ISSUE_TYPES = [
  'Fare Underpayment',
  'Peak Hour Bonus Not Applied',
  'Distance Calculation Error',
  'Waiting Time Not Compensated',
  'Incorrect Fare Deduction',
  'Platform Fare Suppression',
] as const;
type IssueType = typeof ISSUE_TYPES[number];

// ── Letter generator ──────────────────────────────────────────────────────────
function generateLetter(trip: BLRDelivery, issue: IssueType, workerName: string, extraDetails: string): string {
  const peak     = getPeakSlot(trip.time);
  const fare     = calcFareBreakdown(trip.distance, trip.duration, 0, peak, trip.fare);
  const cost     = calcCostBreakdown(trip.distance, trip.duration, trip.fare);
  const reasons  = detectReasons(fare, cost, trip.distance, trip.duration, 0, peak, trip.platform);
  const support  = PLATFORM_SUPPORT[trip.platform];
  const diff     = Math.abs(fare.difference);
  const today    = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const isPeak   = peak !== 'off-peak';

  const reasonLines = reasons.length > 0
    ? reasons.map(r => `   • ${REASON_LABELS[r.code] ?? r.code}: ${r.message}`).join('\n')
    : `   • Fare received (${formatINR(trip.fare)}) is below the expected amount (${formatINR(trip.expectedFare)}) for this trip.`;

  const platformGreeting: Record<BLRPlatform, string> = {
    Swiggy:  'Dear Swiggy Delivery Partner Support Team,',
    Zomato:  'Dear Zomato Partner Support Team,',
    Uber:    'Dear Uber Driver Support Team,',
    Ola:     'Dear Ola Driver Support Team,',
    Rapido:  'Dear Rapido Captain Support Team,',
  };

  const platformClosing: Record<BLRPlatform, string> = {
    Swiggy:  'You may reach me through the Swiggy Delivery app Help section or via email.',
    Zomato:  'You may reach me through the Zomato Partner app Support section or via email.',
    Uber:    'You may reach me through the Uber Driver app Help section or via email.',
    Ola:     'You may reach me through the Ola Driver app Support section or via email.',
    Rapido:  'You may reach me through the Rapido Captain app Help section or via email.',
  };

  return `${platformGreeting[trip.platform]}

Subject: ${support.subject.replace('{orderId}', trip.orderId)}

I am writing to formally raise a dispute regarding ${issue.toLowerCase()} for the delivery/trip detailed below. I am a registered delivery partner on the ${trip.platform} platform operating in Bengaluru, Karnataka.

─────────────────────────────────────
TRIP DETAILS
─────────────────────────────────────
Order / Trip ID  : ${trip.orderId}
Date & Time      : ${trip.date}, ${trip.time}
Platform         : ${trip.platform}
Route            : ${trip.pickup} → ${trip.drop}
Distance         : ${trip.distance} km
Duration         : ${trip.duration} minutes
Time Slot        : ${PEAK_LABELS[peak]}

─────────────────────────────────────
FARE BREAKDOWN
─────────────────────────────────────
Expected Fare    : ${formatINR(fare.expectedFare)}
  Base fare      : ${formatINR(fare.baseFare)}
  Distance charge: ${formatINR(fare.distanceCharge)} (${trip.distance} km × ₹12/km)
  Duration charge: ${formatINR(fare.durationCharge)} (${trip.duration} min × ₹1.5/min)${isPeak ? `\n  Peak bonus     : ${formatINR(fare.peakBonus)} (${PEAK_LABELS[peak]})` : ''}

Actual Fare Paid : ${formatINR(trip.fare)}
Shortfall        : ${formatINR(diff)} (${fare.underpaymentPct.toFixed(1)}% below expected)

─────────────────────────────────────
COST IMPACT
─────────────────────────────────────
Fuel cost        : ${formatINR(cost.fuelCost)}
Vehicle wear     : ${formatINR(cost.vehicleCost)}
Net earnings     : ${formatINR(cost.netEarnings)}${cost.netEarnings < 0 ? ' NEGATIVE — this trip resulted in a loss' : ''}

─────────────────────────────────────
ISSUES IDENTIFIED
─────────────────────────────────────
${reasonLines}

─────────────────────────────────────
DESCRIPTION
─────────────────────────────────────
This delivery required ${trip.distance} km of travel and ${trip.duration} minutes of active time${isPeak ? ` during ${PEAK_LABELS[peak]} in Bengaluru` : ' in Bengaluru'}. Based on ${trip.platform}'s published rate card (base fare ₹35 + ₹12/km + ₹1.5/min${isPeak ? ` + ₹${fare.peakBonus} peak bonus` : ''}), the expected payout for this trip is ${formatINR(fare.expectedFare)}.

The actual payout received was ${formatINR(trip.fare)}, which is ${formatINR(diff)} (${fare.underpaymentPct.toFixed(1)}%) below the expected amount. This shortfall directly impacts my livelihood as a gig worker and appears inconsistent with the platform's stated fare policy.${extraDetails ? `\n\nAdditional context: ${extraDetails}` : ''}

─────────────────────────────────────
REQUEST
─────────────────────────────────────
I respectfully request ${trip.platform} to:

1. Review the fare calculation for Order ID ${trip.orderId} and verify against the published rate card.
2. Credit the shortfall of ${formatINR(diff)} to my account within 5 working days.
3. Confirm in writing whether a peak bonus was applied for the ${PEAK_LABELS[peak]} slot.
4. Investigate whether this is a systemic issue affecting other delivery partners.

If this matter is not resolved within 7 working days, I will escalate to:
• National Consumer Helpline: 1800-11-4000
• Karnataka Labour Commissioner
• National Platform for Unsettled Gig Workers (NPUGW)

${platformClosing[trip.platform]}

Yours sincerely,
${workerName || '[Your Full Name]'}
${trip.platform} Delivery Partner – Bengaluru
Date: ${today}

[Attach: Screenshot of trip summary, earnings statement, and any relevant in-app communication]`;
}

// ── Trip card ─────────────────────────────────────────────────────────────────
function TripCard({ trip, selected, onClick }: { trip: BLRDelivery; selected: boolean; onClick: () => void }) {
  const diff = trip.fare - trip.expectedFare;
  return (
    <button onClick={onClick}
      className={`w-full text-left p-3 rounded-xl border transition-all text-sm
        ${selected ? 'border-brand-400 bg-brand-50 shadow-sm' : 'border-surface-border bg-surface-card hover:border-brand-200 hover:bg-surface-raised'}`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="px-2 py-0.5 rounded-full text-white text-sm font-bold"
          style={{ backgroundColor: PLATFORM_COLORS[trip.platform] }}>
          {trip.platform}
        </span>
        <span className={`font-semibold text-[13px] ${diff < 0 ? 'text-danger-dark' : 'text-success-dark'}`}>
          {diff < 0 ? `−${formatINR(Math.abs(diff))}` : `+${formatINR(diff)}`}
        </span>
      </div>
      <p className="font-semibold text-ink truncate">{trip.pickup} → {trip.drop}</p>
      <p className="text-ink-muted mt-0.5">{trip.date} · {trip.distance} km · {formatINR(trip.fare)}</p>
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
const underpaidTrips = blrDeliveries
  .filter(d => d.underpaid && d.status === 'completed')
  .sort((a, b) => (a.fare - a.expectedFare) - (b.fare - b.expectedFare)) // worst first
  .slice(0, 12);

const findTrip = (id?: string) => blrDeliveries.find(d => d.id === id);

export default function ComplaintGenerator() {
  const location = useLocation();
  const [selectedTrip, setSelectedTrip]   = useState<BLRDelivery>(
    () => findTrip((location.state as { tripId?: string } | null)?.tripId) ?? underpaidTrips[0],
  );
  const [issue, setIssue]                 = useState<IssueType>('Fare Underpayment');
  const [workerName, setWorkerName]       = useState('');
  const [extraDetails, setExtraDetails]   = useState('');
  const [letter, setLetter]               = useState('');
  const [generating, setGenerating]       = useState(false);
  const [copied, setCopied]               = useState(false);
  const [platformFilter, setPlatformFilter] = useState<BLRPlatform | 'All'>('All');

  const filteredTrips = platformFilter === 'All'
    ? (underpaidTrips.some(t => t.id === selectedTrip.id) ? underpaidTrips : [selectedTrip, ...underpaidTrips])
    : underpaidTrips.filter(t => t.platform === platformFilter);

  const generate = useCallback(async () => {
    setGenerating(true);
    await new Promise(r => setTimeout(r, 700));
    setLetter(generateLetter(selectedTrip, issue, workerName, extraDetails));
    setGenerating(false);
  }, [selectedTrip, issue, workerName, extraDetails]);

  const copy = () => {
    navigator.clipboard.writeText(letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = () => {
    const blob = new Blob([letter], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `complaint-${selectedTrip.platform}-${selectedTrip.orderId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const peak    = getPeakSlot(selectedTrip.time);
  const fare    = calcFareBreakdown(selectedTrip.distance, selectedTrip.duration, 0, peak, selectedTrip.fare);
  const diff    = Math.abs(fare.difference);
  const support = PLATFORM_SUPPORT[selectedTrip.platform];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="page-wrap">
      <PageHeader
        title="Write a complaint"
        subtitle="Pick a trip and we’ll draft a letter you can send to the platform."
      />

      <div className="grid xl:grid-cols-5 gap-5">
        {/* ── Left: form ── */}
        <div className="xl:col-span-2 space-y-4">

          {/* Trip selector */}
          <Card>
            <p className="label-xs mb-3">Select Underpaid Trip</p>

            {/* Platform filter */}
            <div className="flex gap-1.5 flex-wrap mb-3">
              {(['All', 'Swiggy', 'Zomato', 'Uber', 'Ola', 'Rapido'] as const).map(p => (
                <button key={p} onClick={() => setPlatformFilter(p)}
                  className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold transition-all
                    ${platformFilter === p ? 'text-white shadow-sm' : 'bg-surface-raised text-ink-secondary hover:bg-surface-muted'}`}
                  style={platformFilter === p && p !== 'All' ? { backgroundColor: PLATFORM_COLORS[p] } : platformFilter === p ? { backgroundColor: '#1c2db0', color: '#fff' } : {}}>
                  {p}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {filteredTrips.length === 0
                ? <p className="text-sm text-ink-muted text-center py-6">No underpaid trips for this platform.</p>
                : filteredTrips.map(trip => (
                  <TripCard key={trip.id} trip={trip} selected={selectedTrip.id === trip.id} onClick={() => setSelectedTrip(trip)} />
                ))
              }
            </div>
          </Card>

          {/* Trip summary */}
          <Card>
            <p className="label-xs mb-3">Trip Summary</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: MapPin,        label: 'Route',    value: `${selectedTrip.pickup} → ${selectedTrip.drop}`, full: true },
                { icon: IndianRupee,   label: 'Expected', value: formatINR(fare.expectedFare) },
                { icon: IndianRupee,   label: 'Received', value: formatINR(selectedTrip.fare) },
                { icon: AlertTriangle, label: 'Shortfall', value: formatINR(diff), alert: true },
                { icon: Ruler,         label: 'Distance', value: `${selectedTrip.distance} km` },
                { icon: Clock,         label: 'Duration', value: `${selectedTrip.duration} min` },
              ].map(({ icon: Icon, label, value, full, alert }) => (
                <div key={label} className={`p-2.5 rounded-xl bg-surface-raised ${full ? 'col-span-2' : ''}`}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <Icon size={11} className={alert ? 'text-danger' : 'text-ink-muted'} />
                    <span className="text-sm text-ink-muted font-semibold">{label}</span>
                  </div>
                  <p className={`text-sm font-semibold truncate ${alert ? 'text-danger-dark' : 'text-ink'}`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-2 p-2.5 rounded-xl bg-surface-raised">
              <p className="text-sm text-ink-muted font-semibold mb-0.5">Send To</p>
              <p className="text-sm text-ink font-medium">{support.to}</p>
              <p className="text-[13px] text-ink-muted mt-0.5">{support.portal}</p>
            </div>
          </Card>

          {/* Options */}
          <Card>
            <p className="label-xs mb-3">Letter Options</p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-ink-secondary mb-1.5">Issue Type</label>
                <div className="relative">
                  <select className="input appearance-none pr-8 text-sm"
                    value={issue} onChange={e => setIssue(e.target.value as IssueType)}>
                    {ISSUE_TYPES.map(i => <option key={i}>{i}</option>)}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink-secondary mb-1.5">Your Name</label>
                <input className="input text-sm" placeholder="e.g. Demo User"
                  value={workerName} onChange={e => setWorkerName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink-secondary mb-1.5">
                  Additional Details <span className="text-ink-muted font-normal">(optional)</span>
                </label>
                <textarea className="input resize-none text-sm" rows={3}
                  placeholder="e.g. I waited 15 minutes at the pickup location. The app showed ₹180 before accepting but paid ₹130."
                  value={extraDetails} onChange={e => setExtraDetails(e.target.value)} />
              </div>
              <button onClick={generate} disabled={generating}
                className="btn-primary w-full justify-center disabled:opacity-60">
                {generating
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating…</>
                  : <><FileText size={14} /> Generate Letter</>}
              </button>
            </div>
          </Card>
        </div>

        {/* ── Right: letter output ── */}
        <div className="xl:col-span-3">
          <AnimatePresence mode="wait">
            {letter ? (
              <motion.div key="letter" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="flex flex-col">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg" style={{ backgroundColor: PLATFORM_COLORS[selectedTrip.platform] + '20' }}>
                        <FileText size={15} style={{ color: PLATFORM_COLORS[selectedTrip.platform] }} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink">{selectedTrip.platform} Complaint Letter</p>
                        <p className="text-sm text-ink-muted">{selectedTrip.orderId} · {selectedTrip.date}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={generate}
                        className="btn-ghost text-sm flex items-center gap-1.5 px-2.5 py-1.5">
                        <RefreshCw size={12} /> Regenerate
                      </button>
                      <button onClick={copy}
                        className={`btn-secondary text-sm flex items-center gap-1.5 px-2.5 py-1.5 ${copied ? 'text-success-dark border-success-muted' : ''}`}>
                        {copied ? <CheckCheck size={12} /> : <Copy size={12} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                      <button onClick={download}
                        className="btn-primary text-sm flex items-center gap-1.5 px-2.5 py-1.5">
                        <Download size={12} /> Download
                      </button>
                    </div>
                  </div>

                  {/* Shortfall badge */}
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-danger-light border border-danger-muted mb-4">
                    <AlertTriangle size={15} className="text-danger flex-shrink-0" />
                    <div className="text-sm">
                      <span className="font-semibold text-danger-dark">Shortfall: {formatINR(diff)}</span>
                      <span className="text-ink-muted ml-2">({fare.underpaymentPct.toFixed(1)}% below expected · {PEAK_LABELS[peak]})</span>
                    </div>
                  </div>

                  {/* Letter body */}
                  <div className="flex-1 bg-surface-raised rounded-xl p-5 overflow-y-auto max-h-[60vh] border border-surface-border">
                    <pre className="text-sm text-ink leading-relaxed whitespace-pre-wrap font-sans">{letter}</pre>
                  </div>

                  {/* Footer note */}
                  <div className="mt-3 flex items-start gap-2 p-3 bg-warn-light rounded-xl border border-warn-muted">
                    <AlertTriangle size={13} className="text-warn-dark flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-warn-dark">
                      Review before sending. Replace <strong>[Your Full Name]</strong> with your actual name and attach your trip screenshot as evidence.
                    </p>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="h-full flex items-center justify-center">
                <div className="text-center py-20">
                  <div className="p-5 bg-surface-raised rounded-2xl inline-block mb-4 border border-surface-border">
                    <FileText size={36} className="text-ink-faint" />
                  </div>
                  <p className="text-sm font-semibold text-ink-secondary">Select a trip and click Generate</p>
                  <p className="text-sm text-ink-muted mt-1">
                    {underpaidTrips.length} underpaid trips found · worst shortfall {formatINR(Math.abs(underpaidTrips[0].fare - underpaidTrips[0].expectedFare))}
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
