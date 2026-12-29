import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Bot, Camera, FileText } from 'lucide-react';
import { blrDeliveries, dailyBLR, formatINR, kpi, platformStats, WEEK_RANGE_LABEL } from '../utils/mockData';
import { paidTrips as trips, shortBy, totalShort, underpaidTrips as underpaid } from '../utils/shortfall';
import type { BLRDelivery } from '../types';
import WorkLensMap from '../components/map/WorkLensMap';

const WEEKLY_GOAL = 42000;
const PAGE_SIZE = 8;

const maxFare = Math.max(...trips.map(d => Math.max(d.fare, d.expectedFare)));

const SLOT_NAMES: Record<string, string> = {
  morning: 'Morning', lunch: 'Lunch', evening: 'Evening', night: 'Night', offpeak: 'Off-peak', 'off-peak': 'Off-peak',
};
const slotName = (slot: string) => SLOT_NAMES[slot] ?? slot;

/** Take-home per hour on the road for each time slot, best first. */
const slotRates = Object.entries(
  trips.reduce<Record<string, { net: number; minutes: number }>>((acc, d) => {
    const slot = (acc[d.peakSlot] ??= { net: 0, minutes: 0 });
    slot.net += d.netEarnings;
    slot.minutes += d.duration;
    return acc;
  }, {}),
).map(([slot, { net, minutes }]) => ({ slot, perHour: Math.round((net / minutes) * 60) }))
  .sort((a, b) => b.perHour - a.perHour);

const platformGaps = platformStats.map(p => {
  const mine = underpaid.filter(d => d.platform === p.name);
  return { name: p.name, earned: p.value, jobs: p.jobs, count: mine.length, short: mine.reduce((s, d) => s + shortBy(d), 0) };
}).sort((a, b) => b.short - a.short);

// ── Every trip as a column: white is what was paid, coral is what was missing ──
function TripColumns() {
  const [active, setActive] = useState<BLRDelivery | null>(null);
  return (
    <div onMouseLeave={() => setActive(null)}>
      <p className="text-[15px] text-white min-h-[24px]" aria-live="off">
        {active
          ? <><strong>{active.platform}</strong>, {active.pickup} to {active.drop}: paid {formatINR(active.fare)}, fair rate {formatINR(active.expectedFare)}</>
          : 'Each column is one trip'}
      </p>
      <div
        role="img"
        aria-label={`${trips.length} trips. ${underpaid.length} were paid below the fair rate. Details are in the trips table below.`}
        className="mt-3 flex items-end gap-px sm:gap-[2px] h-[150px] sm:h-[210px] lg:h-[250px]"
      >
        {trips.map(d => {
          const gap = d.underpaid ? shortBy(d) : 0;
          return (
            <div key={d.id} onMouseEnter={() => setActive(d)} className="flex-1 h-full flex flex-col justify-end">
              {gap > 0 && <div className="bg-danger-bright" style={{ height: `${(gap / maxFare) * 100}%` }} />}
              <div className={active?.id === d.id ? 'bg-white' : 'bg-white/80'} style={{ height: `${(d.fare / maxFare) * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white">
        <span className="flex items-center gap-2"><i className="w-3 h-3 bg-white/80" />What you were paid</span>
        <span className="flex items-center gap-2"><i className="w-3 h-3 bg-danger-bright" />Missing from the fair rate</span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="bg-brand-600 text-white px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="max-w-[1240px] mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-12 items-end">
        <div>
          <p className="text-base text-white">{WEEK_RANGE_LABEL}</p>
          <h1 className="mt-3 font-extrabold text-[44px] sm:text-[56px] leading-none">
            {underpaid.length > 0
              ? <>You may be owed {formatINR(totalShort)}</>
              : <>Every trip was paid fairly</>}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-white max-w-[46ch]">
            {underpaid.length > 0
              ? `${underpaid.length} of your ${trips.length} trips paid less than our estimated fair rate for the distance and time of day.`
              : `All ${trips.length} trips met our estimated fair rate for the distance and time of day.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {underpaid.length > 0 && (
              <Link to="/complaints" className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-lg bg-white text-brand-700 font-semibold hover:bg-brand-50 transition-colors">
                <FileText size={18} />Write a complaint
              </Link>
            )}
            <Link to="/upload" className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-lg border border-white/60 font-semibold hover:bg-brand-700 transition-colors">
              <Camera size={18} />Add a trip
            </Link>
          </div>
        </div>
        <TripColumns />
      </div>
    </section>
  );
}

function Figures() {
  const costs = kpi.weeklyEarnings - kpi.netEarnings;
  const items = [
    { label: 'Take-home', value: formatINR(kpi.netEarnings), note: `${formatINR(kpi.weeklyEarnings)} paid, ${formatINR(costs)} fuel and wear` },
    { label: 'Earned today', value: formatINR(kpi.todayEarnings), note: 'Before costs' },
    { label: 'Hours on trips', value: `${kpi.hoursWorked}`, note: `${kpi.jobsCompleted} trips completed` },
    { label: 'Pay per km', value: `₹${kpi.avgEarningsPerKm}`, note: `${formatINR(kpi.avgHourlyEarnings)} an hour before costs` },
    { label: 'Fairness score', value: `${kpi.fairnessScore}`, note: 'Average out of 100' },
  ];
  return (
    <dl className="grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-7">
      {items.map(({ label, value, note }, i) => (
        <div key={label} className={i === 0 ? 'col-span-2 lg:col-span-1' : ''}>
          <dt className="text-sm text-ink-muted">{label}</dt>
          <dd className="mt-1 font-display font-extrabold text-[40px] leading-none text-ink">{value}</dd>
          <dd className="mt-2 text-sm text-ink-muted">{note}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlatformGaps() {
  const max = Math.max(...platformGaps.map(p => p.short), 1);
  return (
    <section>
      <h2 className="section-title">Who paid you short</h2>
      <p className="section-subtitle">Total below the fair rate, by platform</p>
      <ul className="mt-5 space-y-4">
        {platformGaps.map(p => (
          <li key={p.name}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold text-ink">{p.name}</span>
              <span className={`font-display font-bold text-xl ${p.short ? 'text-danger' : 'text-success'}`}>{p.short ? formatINR(p.short) : 'Paid fairly'}</span>
            </div>
            <div className="mt-1.5 h-2.5 bg-surface-muted"><div className="h-full bg-danger" style={{ width: `${(p.short / max) * 100}%` }} /></div>
            <p className="mt-1.5 text-sm text-ink-muted">{p.count} of {p.jobs} trips, {formatINR(p.earned)} earned</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ChartTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const { net, earnings } = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <p className="font-semibold text-ink mb-1">{label}</p>
      <p>Paid {formatINR(earnings)}</p>
      <p>Take-home {formatINR(net)}</p>
    </div>
  );
};

function WeekChart() {
  const data = dailyBLR.map(d => ({ ...d, costs: Math.max(0, d.earnings - d.net) }));
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="section-title">What you kept each day</h2>
          <p className="section-subtitle">Last 7 days</p>
        </div>
        <div className="flex gap-4 text-sm text-ink-secondary">
          <span className="flex items-center gap-2"><i className="w-3 h-3 bg-brand-600" />Take-home</span>
          <span className="flex items-center gap-2"><i className="w-3 h-3 bg-brand-200" />Fuel and wear</span>
        </div>
      </div>
      <div className="mt-5 h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: -8 }} barCategoryGap="22%">
            <CartesianGrid stroke="#e3e3df" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#646773' }} axisLine={false} tickLine={false} />
            <YAxis width={62} tick={{ fontSize: 13, fill: '#646773' }} axisLine={false} tickLine={false} tickFormatter={v => formatINR(v)} />
            <Tooltip content={<ChartTip />} cursor={{ fill: '#f0f0ed' }} />
            <Bar dataKey="net" stackId="day" fill="#2238d8" isAnimationActive={false} />
            <Bar dataKey="costs" stackId="day" fill="#c0c9ff" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function NextSteps() {
  const [best] = slotRates;
  const worst = slotRates[slotRates.length - 1];
  const goal = Math.min(100, Math.round((kpi.weeklyEarnings / WEEKLY_GOAL) * 100));
  return (
    <section className="grid md:grid-cols-3 gap-px bg-surface-border border border-surface-border rounded-xl overflow-hidden">
      <div className="bg-surface-raised p-5 sm:p-6">
        <h2 className="section-title">Best time to ride</h2>
        <p className="mt-2 text-[15px] text-ink-secondary">
          {slotName(best.slot)} trips left you {formatINR(best.perHour)} an hour after costs. {slotName(worst.slot)} trips left {formatINR(worst.perHour)}.
        </p>
      </div>
      <div className="bg-surface-raised p-5 sm:p-6">
        <h2 className="section-title">Weekly goal</h2>
        <p className="mt-2 text-[15px] text-ink-secondary">{formatINR(kpi.weeklyEarnings)} of {formatINR(WEEKLY_GOAL)}, {goal}% there</p>
        <div className="mt-3 h-2.5 bg-surface-border"><div className="h-full bg-brand-600" style={{ width: `${goal}%` }} /></div>
      </div>
      <div className="bg-surface-raised p-5 sm:p-6">
        <h2 className="section-title">Not sure about a payout?</h2>
        <p className="mt-2 text-[15px] text-ink-secondary">Ask about any trip, your rights or your costs.</p>
        <Link to="/assistant" className="mt-3 inline-flex items-center gap-2 min-h-[44px] font-semibold text-brand-600 hover:text-brand-800"><Bot size={18} />Ask the assistant</Link>
      </div>
    </section>
  );
}

const FILTERS = ['All', 'Underpaid', ...platformStats.map(p => p.name)];

function TripsTable() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('All');
  const rows = useMemo(() => {
    const newestFirst = [...blrDeliveries].reverse();
    if (filter === 'All') return newestFirst;
    if (filter === 'Underpaid') return newestFirst.filter(d => d.underpaid && d.status !== 'cancelled');
    return newestFirst.filter(d => d.platform === filter);
  }, [filter]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const open = (d: BLRDelivery) => navigate('/fairness', { state: { tripId: d.id } });

  return (
    <section>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="section-title">Your trips</h2>
          <p className="section-subtitle">Open a trip to see how its fair rate was worked out</p>
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 py-1">
          {FILTERS.map(f => (
            <button key={f} onClick={() => { setFilter(f); setPage(0); }} aria-pressed={filter === f}
              className={`flex-none min-h-[40px] px-3.5 rounded-lg text-sm font-medium border transition-colors ${
                filter === f ? 'bg-ink border-ink text-white' : 'border-surface-border text-ink-secondary hover:border-ink-faint'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <table className="mt-4 w-full text-left">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-ink text-sm text-ink-muted">
            <th className="py-2.5 pr-4 font-medium">Trip</th>
            <th className="py-2.5 pr-4 font-medium">When</th>
            <th className="py-2.5 pr-4 font-medium text-right">Distance</th>
            <th className="py-2.5 pr-4 font-medium text-right">Fair rate</th>
            <th className="py-2.5 pr-4 font-medium text-right">Paid</th>
            <th className="py-2.5 pr-4 font-medium text-right">Result</th>
            <th><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {visible.map(d => {
            const cancelled = d.status === 'cancelled';
            const result = cancelled
              ? <span className="text-ink-muted">Cancelled</span>
              : d.underpaid
                ? <span className="font-semibold text-danger">{formatINR(shortBy(d))} short</span>
                : <span className="text-success font-medium">{d.status === 'active' ? 'In progress' : 'Fair'}</span>;
            return (
              <tr key={d.id} onClick={() => open(d)} className="border-b border-surface-border cursor-pointer hover:bg-surface-raised">
                <td className="py-3.5 pr-4">
                  <p className="font-semibold text-ink">{d.platform}</p>
                  <p className="text-sm text-ink-muted">{d.pickup} to {d.drop}</p>
                  <p className="md:hidden text-sm text-ink-muted">{d.date}, {d.time}, {d.distance} km</p>
                </td>
                <td className="hidden md:table-cell py-3.5 pr-4 text-[15px] text-ink-secondary whitespace-nowrap">{d.date}, {d.time}</td>
                <td className="hidden md:table-cell py-3.5 pr-4 text-[15px] text-ink-secondary text-right whitespace-nowrap">{d.distance} km</td>
                <td className="hidden md:table-cell py-3.5 pr-4 text-[15px] text-ink-secondary text-right">{formatINR(d.expectedFare)}</td>
                <td className="py-3.5 md:pr-4 text-right align-top md:align-middle whitespace-nowrap">
                  <span className="font-display font-bold text-xl text-ink">{formatINR(d.fare)}</span>
                  <span className="md:hidden block text-sm">{result}</span>
                </td>
                <td className="hidden md:table-cell py-3.5 pr-4 text-right text-[15px] whitespace-nowrap">{result}</td>
                <td className="w-11 text-right">
                  <button onClick={e => { e.stopPropagation(); open(d); }} aria-label={`Check ${d.platform} trip ${d.orderId}`}
                    className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-brand-600">
                    <ArrowRight size={18} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          {rows.length ? `${page * PAGE_SIZE + 1} to ${Math.min((page + 1) * PAGE_SIZE, rows.length)} of ${rows.length}` : 'No trips here'}
        </p>
        <div className="flex gap-2">
          <button className="btn-secondary disabled:opacity-40" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Newer</button>
          <button className="btn-secondary disabled:opacity-40" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Older</button>
        </div>
      </div>
    </section>
  );
}

export default function DashboardV2() {
  return (
    <>
      <Hero />
      <div className="max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
        <Figures />
        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12">
          <PlatformGaps />
          <WeekChart />
        </div>
        <NextSteps />
        <TripsTable />
        <section>
          <h2 className="section-title">Where it happened</h2>
          <p className="section-subtitle mb-5">Which drop-off areas paid you short</p>
          <WorkLensMap />
        </section>
      </div>
    </>
  );
}
