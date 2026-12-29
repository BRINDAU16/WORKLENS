import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, FileText, SlidersHorizontal, X } from 'lucide-react';
import { blrDeliveries, formatINR } from '../utils/mockData';
import { paidTrips, shortBy } from '../utils/shortfall';
import { DEFAULT_CONSTANTS, runFairnessEngine } from '../services/fairnessEngine';
import AIEarningsExplainer from '../components/AIEarningsExplainer';
import PageHeader from '../components/PageHeader';
import type { BLRDelivery } from '../types';

const DEFAULT_WAIT = 6;
const newestFirst = [...paidTrips].reverse();

function Slider({ id, label, value, unit, min, max, step = 1, onChange }: {
  id: string; label: string; value: number; unit: string; min: number; max: number; step?: number; onChange: (n: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between gap-3 text-[15px]"><span className="text-ink-secondary">{label}</span><strong className="text-ink">{unit === '₹' ? `₹${value}` : `${value} ${unit}`}</strong></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="mt-1 w-full h-8 cursor-pointer" />
    </div>
  );
}

export default function FairnessAnalysis() {
  const navigate = useNavigate();
  const location = useLocation();
  const wantedId = (location.state as { tripId?: string } | null)?.tripId;
  const [tripId, setTripId] = useState(wantedId ?? newestFirst[0].id);
  const [seenKey, setSeenKey] = useState(location.key);
  const [shortOnly, setShortOnly] = useState(false);
  const [editing, setEditing] = useState(false);

  const trip = blrDeliveries.find(d => d.id === tripId) ?? newestFirst[0];
  const original = { distance: trip.distance, duration: trip.duration, wait: DEFAULT_WAIT, fare: trip.fare };
  const [values, setValues] = useState(original);

  const pick = (d: BLRDelivery) => {
    setTripId(d.id);
    setValues({ distance: d.distance, duration: d.duration, wait: DEFAULT_WAIT, fare: d.fare });
  };
  // Opened again from a notification while already on this page.
  if (location.key !== seenKey) {
    setSeenKey(location.key);
    const next = blrDeliveries.find(d => d.id === wantedId);
    if (next) pick(next);
  }

  const changed = JSON.stringify(values) !== JSON.stringify(original);
  const report = useMemo(() => runFairnessEngine({
    jobId: trip.id, platform: trip.platform, orderId: trip.orderId, pickup: trip.pickup, drop: trip.drop,
    distance: values.distance, duration: values.duration, waitingMinutes: values.wait, actualFare: values.fare,
    time: trip.time, date: trip.date,
  }), [trip, values]);

  const { fareBreakdown: fare, costBreakdown: cost } = report;
  const short = Math.max(0, Math.round(fare.expectedFare - fare.actualFare));
  const paidShare = Math.min(100, (fare.actualFare / fare.expectedFare) * 100);
  const has = (code: string) => report.reasons.some(r => r.code === code);

  const rateLines: [string, number][] = [
    ['Base fare', fare.baseFare],
    [`Distance, ${values.distance} km at ₹${DEFAULT_CONSTANTS.ratePerKm}`, fare.distanceCharge],
    [`Time, ${values.duration} min at ₹${DEFAULT_CONSTANTS.ratePerMinute}`, fare.durationCharge],
    [`Waiting, ${values.wait} min at ₹${DEFAULT_CONSTANTS.waitingRate}${values.wait === DEFAULT_WAIT ? ' (assumed)' : ''}`, fare.waitingCharge],
    ['Busy-hour bonus', fare.peakBonus],
  ];
  const checks: [boolean, string, string][] = [
    [cost.netPerKm >= 10, 'Distance was covered', `You kept only ₹${cost.netPerKm.toFixed(1)} a km`],
    [!has('HEAVY_TRAFFIC'), 'Travel time was normal', 'Traffic time wasn’t paid for'],
    [!has('LONG_WAIT'), 'Waiting was short', `${values.wait} minutes of waiting weren’t paid`],
    [!has('HIGH_FUEL_COST'), 'Fuel was a normal share', 'Fuel took a large share of the fare'],
    [!has('PEAK_NOT_COMPENSATED'), 'Busy-hour bonus looks right', 'Busy-hour bonus looks missing'],
  ];

  const list = shortOnly ? newestFirst.filter(d => shortBy(d) > 0) : newestFirst;
  const explained = {
    ...trip, distance: values.distance, duration: values.duration, waitingMinutes: values.wait, fare: values.fare,
    expectedFare: Math.round(fare.expectedFare), netEarnings: Math.round(cost.netEarnings),
  };

  return (
    <div className="page-wrap">
      <PageHeader title="Was this trip paid fairly?" subtitle="Pick a trip to see its estimated fair rate, line by line." />

      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-6 lg:gap-10">
        <div>
          <div className="lg:hidden">
            <label htmlFor="trip" className="block text-sm font-semibold mb-1.5">Trip</label>
            <select id="trip" className="input min-h-[48px] text-base" value={trip.id}
              onChange={e => { const d = blrDeliveries.find(x => x.id === e.target.value); if (d) pick(d); }}>
              {newestFirst.map(d => <option key={d.id} value={d.id}>{d.platform} {formatINR(d.fare)}: {d.pickup} to {d.drop}</option>)}
            </select>
          </div>

          <div className="hidden lg:block border border-surface-border rounded-xl overflow-hidden">
            <label className="flex items-center gap-2.5 px-4 min-h-[48px] text-sm font-medium border-b border-surface-border cursor-pointer">
              <input type="checkbox" checked={shortOnly} onChange={e => setShortOnly(e.target.checked)} className="w-4 h-4" />Only trips flagged on Home
            </label>
            <ul className="max-h-[640px] overflow-y-auto divide-y divide-surface-border">
              {list.map(d => (
                <li key={d.id}>
                  <button onClick={() => pick(d)} aria-pressed={d.id === trip.id}
                    className={`w-full text-left px-4 py-3 ${d.id === trip.id ? 'bg-brand-600 text-white' : 'hover:bg-surface-raised'}`}>
                    <span className="flex justify-between gap-3 text-[15px] font-semibold"><span>{d.platform}</span><span>{formatINR(d.fare)}</span></span>
                    <span className={`block text-[13px] truncate ${d.id === trip.id ? 'text-white' : 'text-ink-muted'}`}>{d.pickup} to {d.drop}</span>
                    <span className={`block text-[13px] ${d.id === trip.id ? 'text-white' : 'text-ink-muted'}`}>{d.date}, {d.time}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-8 min-w-0">
          <section aria-live="polite">
            <p className="text-[15px] text-ink-muted">{trip.platform}, {trip.pickup} to {trip.drop}, {trip.date} {trip.time}{changed && ' (with your changes)'}</p>
            <h2 className={`mt-1 font-extrabold text-[40px] sm:text-[52px] leading-none ${short ? 'text-danger' : 'text-success'}`}>
              {short ? `${formatINR(short)} below the fair rate` : 'Paid at or above the fair rate'}
            </h2>
            <div className="mt-5 flex h-16 font-display font-bold text-xl sm:text-2xl">
              <div className="bg-brand-600 text-white flex items-center px-4 whitespace-nowrap overflow-hidden" style={{ width: `${paidShare}%` }}>Paid {formatINR(fare.actualFare)}</div>
              {short > 0 && <div className="flex-1 bg-danger-bright" />}
            </div>
            <p className="mt-2 flex justify-between text-[15px] text-ink-secondary"><span>Fairness score {report.fairnessScore} of 100</span><span>Fair rate {formatINR(fare.expectedFare)}</span></p>
            <div className="mt-5 flex flex-wrap gap-3">
              {short > 0 && <button onClick={() => navigate('/complaints', { state: { tripId: trip.id } })} className="btn-primary min-h-[48px] px-5"><FileText size={17} />Write a complaint</button>}
              <button onClick={() => setEditing(e => !e)} aria-expanded={editing} className="btn-secondary min-h-[48px] px-5"><SlidersHorizontal size={17} />{editing ? 'Hide' : 'Correct the details'}</button>
            </div>
          </section>

          {editing && (
            <section className="bg-surface-raised rounded-xl p-5 sm:p-6">
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                <Slider id="f-distance" label="Distance" unit="km" min={1} max={50} step={0.1} value={values.distance} onChange={distance => setValues(v => ({ ...v, distance }))} />
                <Slider id="f-duration" label="Time" unit="min" min={5} max={120} value={values.duration} onChange={duration => setValues(v => ({ ...v, duration }))} />
                <Slider id="f-wait" label="Waiting" unit="min" min={0} max={30} value={values.wait} onChange={wait => setValues(v => ({ ...v, wait }))} />
                <Slider id="f-fare" label="Paid" unit="₹" min={20} max={800} value={values.fare} onChange={f => setValues(v => ({ ...v, fare: f }))} />
              </div>
              <button onClick={() => setValues(original)} disabled={!changed} className="mt-3 text-sm font-semibold text-brand-600 disabled:text-ink-faint">Undo changes</button>
            </section>
          )}

          <div className="grid md:grid-cols-2 gap-8">
            <section>
              <h2 className="section-title">How the fair rate adds up</h2>
              <dl className="mt-3">
                {rateLines.map(([label, amount]) => (
                  <div key={label} className="flex justify-between gap-4 py-2.5 border-b border-surface-border text-[15px]"><dt className="text-ink-secondary">{label}</dt><dd className="font-semibold text-ink">{formatINR(amount)}</dd></div>
                ))}
                <div className="flex justify-between gap-4 pt-3"><dt className="font-semibold">Fair rate</dt><dd className="font-display font-bold text-2xl leading-none">{formatINR(fare.expectedFare)}</dd></div>
              </dl>
            </section>
            <section>
              <h2 className="section-title">What we checked</h2>
              <ul className="mt-3">
                {checks.map(([ok, good, bad]) => (
                  <li key={good} className={`flex items-center gap-3 py-2.5 border-b border-surface-border text-[15px] ${ok ? 'text-ink-secondary' : 'text-danger font-semibold'}`}>
                    {ok ? <Check size={18} className="text-success flex-shrink-0" aria-label="Fine" /> : <X size={18} className="flex-shrink-0" aria-label="Problem" />}{ok ? good : bad}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[15px] text-ink-secondary">You kept <strong className="text-ink">{formatINR(cost.netEarnings)}</strong> after costs, or <strong className="text-ink">{formatINR(cost.netPerHour)}</strong> an hour.</p>
            </section>
          </div>

          <AIEarningsExplainer trip={explained} onGenerateComplaint={() => navigate('/complaints', { state: { tripId: trip.id } })} />
        </div>
      </div>
    </div>
  );
}
