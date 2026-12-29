import { useState } from 'react';
import { ArrowRightLeft, Check } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { formatINR } from '../utils/mockData';
import { paidTrips } from '../utils/shortfall';
import type { BLRDelivery } from '../types';

const trips = [...paidTrips].reverse();

function measure(d: BLRDelivery) {
  return {
    net: d.netEarnings,
    costs: Math.round(d.fuelCost + d.vehicleRunCost),
    perKm: d.netEarnings / d.distance,
    perHour: (d.netEarnings / d.duration) * 60,
  };
}

function TripPicker({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (id: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1.5">{label}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} className="input min-h-[48px] text-[15px]">
        {trips.map(d => <option key={d.id} value={d.id}>{d.platform} {formatINR(d.fare)}: {d.pickup} to {d.drop}, {d.date} {d.time}</option>)}
      </select>
    </div>
  );
}

export default function OrderComparison() {
  const [idA, setIdA] = useState(trips[0].id);
  const [idB, setIdB] = useState(trips[1].id);
  const a = trips.find(d => d.id === idA) ?? trips[0];
  const b = trips.find(d => d.id === idB) ?? trips[1];
  const ma = measure(a);
  const mb = measure(b);

  const hourA = Math.round(ma.perHour);
  const hourB = Math.round(mb.perHour);
  const winner = hourA === hourB ? null : hourA > hourB ? a : b;
  const loser = winner === a ? b : a;
  const [mw, ml] = winner === a ? [ma, mb] : [mb, ma];
  const top = Math.max(hourA, hourB, 1);

  const rows: { label: string; a: string; b: string; diff?: number }[] = [
    { label: 'Take-home per hour', a: formatINR(hourA), b: formatINR(hourB), diff: hourA - hourB },
    { label: 'Take-home', a: formatINR(ma.net), b: formatINR(mb.net), diff: ma.net - mb.net },
    { label: 'Take-home per km', a: `₹${ma.perKm.toFixed(1)}`, b: `₹${mb.perKm.toFixed(1)}`, diff: ma.perKm - mb.perKm },
    { label: 'Paid', a: formatINR(a.fare), b: formatINR(b.fare), diff: a.fare - b.fare },
    { label: 'Fuel and wear', a: formatINR(ma.costs), b: formatINR(mb.costs), diff: mb.costs - ma.costs },
    { label: 'Fairness score', a: `${a.fairnessScore}`, b: `${b.fairnessScore}`, diff: a.fairnessScore - b.fairnessScore },
    { label: 'Distance', a: `${a.distance} km`, b: `${b.distance} km` },
    { label: 'Time', a: `${a.duration} min`, b: `${b.duration} min` },
  ];
  const cell = (text: string, wins: boolean) => (
    <td className={`py-3.5 pl-3 text-right font-display text-xl ${wins ? 'font-bold text-success' : 'font-semibold text-ink'}`}>
      <span className="inline-flex items-center gap-1.5">{wins && <Check size={17} strokeWidth={3} aria-label="Better" />}{text}</span>
    </td>
  );

  return (
    <div className="page-wrap">
      <PageHeader title="Compare two jobs" subtitle="See which trip was really worth your time once fuel and wear are taken off." />

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 md:items-end">
        <TripPicker id="trip-a" label="First trip" value={a.id} onChange={setIdA} />
        <button onClick={() => { setIdA(b.id); setIdB(a.id); }} className="btn-secondary min-h-[48px]"><ArrowRightLeft size={16} />Swap</button>
        <TripPicker id="trip-b" label="Second trip" value={b.id} onChange={setIdB} />
      </div>

      <section className="mt-8 bg-brand-600 text-white rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center" aria-live="polite">
        <div>
          <h2 className="font-extrabold text-[32px] sm:text-[40px] leading-[1.05]">
            {winner ? `The ${winner.platform} trip paid ${formatINR(Math.abs(hourA - hourB))} more an hour` : 'Both trips paid the same for your time'}
          </h2>
          {winner && (
            <p className="mt-3 text-[17px] leading-relaxed">
              {mw.net >= ml.net
                ? `It also left you ${mw.net === ml.net ? 'the same amount' : `${formatINR(mw.net - ml.net)} more`} after costs.`
                : `The ${loser.platform} trip left you ${formatINR(ml.net - mw.net)} more in total, but took ${loser.duration - winner.duration} minutes longer.`}
            </p>
          )}
        </div>
        <div className="space-y-4">
          {[[a, hourA], [b, hourB]].map(([d, rate], i) => {
            const t = d as BLRDelivery;
            return (
              <div key={i}>
                <p className="flex justify-between gap-3 text-[15px]"><span className="truncate">{t.platform}, {t.pickup} to {t.drop}</span><strong className="whitespace-nowrap">{formatINR(rate as number)} an hour</strong></p>
                <div className="mt-1.5 h-7 bg-brand-800"><div className={`h-full ${winner && t.id !== winner.id ? 'bg-brand-300' : 'bg-white'}`} style={{ width: `${Math.max(0, (rate as number) / top) * 100}%` }} /></div>
              </div>
            );
          })}
        </div>
      </section>

      <table className="mt-8 w-full">
        <thead>
          <tr className="border-b border-ink text-sm">
            <th className="py-3 text-left font-medium text-ink-muted">Compare</th>
            <th className="py-3 pl-3 text-right font-semibold text-ink">{a.platform}<span className="sr-only"> first trip</span></th>
            <th className="py-3 pl-3 text-right font-semibold text-ink">{b.platform}<span className="sr-only"> second trip</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.label} className="border-b border-surface-border">
              <th scope="row" className="py-3.5 text-left font-normal text-[15px] text-ink-secondary">{r.label}</th>
              {cell(r.a, (r.diff ?? 0) > 0.05)}
              {cell(r.b, (r.diff ?? 0) < -0.05)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
