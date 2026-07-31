import { memo, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import { divIcon } from 'leaflet';
import type { DivIcon, LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { blrDeliveries, formatINR } from '../../utils/mockData';
import type { BLRDelivery } from '../../types';

const BENGALURU_CENTER: LatLngTuple = [12.9716, 77.5946];
const DRIVER_LOCATION: LatLngTuple = [12.9684, 77.6048];

const AREA_COORDINATES: Record<string, LatLngTuple> = {
  Koramangala: [12.9352, 77.6245], Indiranagar: [12.9784, 77.6408],
  'HSR Layout': [12.9116, 77.6389], Whitefield: [12.9698, 77.7499],
  'Electronic City': [12.8456, 77.6603], Marathahalli: [12.9591, 77.6974],
  'BTM Layout': [12.9166, 77.6101], Jayanagar: [12.9308, 77.5839],
  'JP Nagar': [12.9094, 77.5790], 'Bannerghatta Road': [12.9078, 77.6022],
  Hebbal: [13.0358, 77.5970], Yelahanka: [13.1007, 77.5963],
  Rajajinagar: [12.9900, 77.5600], Malleshwaram: [13.0031, 77.5705],
  Basavanagudi: [12.9420, 77.5753], Bellandur: [12.9250, 77.6750],
  'Sarjapur Road': [12.9010, 77.7040], Domlur: [12.9601, 77.6387],
  Ulsoor: [12.9811, 77.6245], 'Richmond Town': [12.9633, 77.6047],
  'MG Road': [12.9758, 77.6066], 'Brigade Road': [12.9721, 77.6072],
  'Cunningham Road': [12.9875, 77.5944], Sadashivanagar: [13.0070, 77.5787],
  Nagarbhavi: [12.9578, 77.5126],
};

type FairnessBand = 'fair' | 'possible' | 'underpaid';

const FAIRNESS_STYLE: Record<FairnessBand, { label: string; color: string; tint: string }> = {
  fair: { label: 'Fair', color: '#22c55e', tint: '#dcfce7' },
  possible: { label: 'Possible Underpayment', color: '#eab308', tint: '#fef9c3' },
  underpaid: { label: 'Highly Underpaid', color: '#ef4444', tint: '#fee2e2' },
};

const fairnessBand = (score: number): FairnessBand =>
  score >= 80 ? 'fair' : score >= 60 ? 'possible' : 'underpaid';

const createJobIcon = (color: string, index: number): DivIcon => divIcon({
  className: 'worklens-svg-icon',
  iconSize: [38, 48],
  iconAnchor: [19, 46],
  popupAnchor: [0, -42],
  html: `<div class="worklens-marker-enter" style="--marker-delay:${Math.min(index * 16, 450)}ms"><svg width="38" height="48" viewBox="0 0 38 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M19 1.5C9.8 1.5 2.35 8.83 2.35 17.87c0 12.48 16.65 28.13 16.65 28.13s16.65-15.65 16.65-28.13C35.65 8.83 28.2 1.5 19 1.5Z" fill="${color}" stroke="#F8FAFC" stroke-width="2.6"/><circle cx="19" cy="17.5" r="8" fill="#0F172A" fill-opacity=".22"/><path d="M15.4 17.7h7.2M19 14.1v7.2" stroke="white" stroke-width="2" stroke-linecap="round"/></svg></div>`,
});

const DRIVER_ICON = divIcon({
  className: 'worklens-svg-icon',
  iconSize: [48, 48],
  iconAnchor: [24, 24],
  popupAnchor: [0, -25],
  html: '<div class="worklens-driver-marker"><span class="worklens-driver-pulse"></span><svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="24" cy="24" r="13" fill="#2563EB" stroke="#EFF6FF" stroke-width="3"/><path d="m29.5 18.5-3.4 10.9a1.5 1.5 0 0 1-2.7.35l-2.2-3.4-3.4-2.2a1.5 1.5 0 0 1 .35-2.7l10.9-3.4a.8.8 0 0 1 .45.45Z" fill="white"/></svg></div>',
});

const positionFor = (area: string, index: number, offset: number): LatLngTuple => {
  const base = AREA_COORDINATES[area] ?? BENGALURU_CENTER;
  const jitter = ((index % 5) - 2) * 0.00075;
  return [base[0] + jitter, base[1] + (((index + offset) % 5) - 2) * 0.00075];
};

interface MappedJob {
  job: BLRDelivery;
  pickupPosition: LatLngTuple;
  dropPosition: LatLngTuple;
  band: FairnessBand;
  icon: DivIcon;
}

const PopupDetails = ({ job, band }: Pick<MappedJob, 'job' | 'band'>) => {
  const details = [
    ['Platform', job.platform], ['Order ID', job.orderId], ['Pickup', job.pickup],
    ['Drop', job.drop], ['Distance', `${job.distance} km`], ['Duration', `${job.duration} min`],
    ['Actual Fare', formatINR(job.fare)], ['Expected Fare', formatINR(job.expectedFare)],
    ['Net Earnings', formatINR(job.netEarnings)], ['Fairness Score', `${job.fairnessScore}/100`],
    ['Status', job.status],
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.22, ease: 'easeOut' }} className="min-w-[258px]">
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-extrabold tracking-tight text-slate-950">{job.platform}</p>
          <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-slate-400">{job.orderId}</p>
        </div>
        <div className="text-right"><span className="rounded-full px-2 py-1 text-[10px] font-extrabold" style={{ color: FAIRNESS_STYLE[band].color, backgroundColor: FAIRNESS_STYLE[band].tint }}>{FAIRNESS_STYLE[band].label}</span><p className="mt-2 text-sm font-extrabold text-slate-950">{formatINR(job.netEarnings)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 border-t border-slate-100 pt-3.5">
        {details.map(([label, value]) => (
          <div key={label} className={label === 'Pickup' || label === 'Drop' ? 'col-span-2' : ''}>
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
            <p className="mt-0.5 text-[11px] font-semibold capitalize leading-tight text-slate-700">{value}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

function AnimatedJobMarker({ job, position, band, icon }: { job: BLRDelivery; position: LatLngTuple; band: FairnessBand; icon: DivIcon }) {
  return <Marker position={position} icon={icon}>
    <Popup className="worklens-popup" closeButton={false} offset={[0, -4]}><PopupDetails job={job} band={band} /></Popup>
  </Marker>;
}

const JobMarkers = memo(({ jobs }: { jobs: MappedJob[] }) => (
  <>
    {jobs.map(({ job, pickupPosition, dropPosition, band }) => {
      const style = FAIRNESS_STYLE[band];
      return (
        <Polyline key={`${job.id}-route`} positions={[pickupPosition, dropPosition]} pathOptions={{ color: style.color, weight: 3, opacity: 0.82, lineCap: 'round' }} />
      );
    })}
    {jobs.map(({ job, dropPosition, band, icon }) => <AnimatedJobMarker key={job.id} job={job} position={dropPosition} band={band} icon={icon} />)}
  </>
));

const OverlayCard = ({ jobs }: { jobs: BLRDelivery[] }) => {
  const stats = useMemo(() => {
    const latestDate = jobs[jobs.length - 1]?.date;
    const today = jobs.filter((job) => job.date === latestDate && job.status !== 'cancelled');
    return {
      earnings: today.reduce((sum, job) => sum + job.fare, 0),
      completed: today.filter((job) => job.status === 'completed').length,
      fairness: Math.round(today.reduce((sum, job) => sum + job.fairnessScore, 0) / Math.max(today.length, 1)),
      net: today.reduce((sum, job) => sum + job.netEarnings, 0),
    };
  }, [jobs]);

  const items = [['Today’s Earnings', formatINR(stats.earnings)], ['Jobs Completed', String(stats.completed)], ['Average Fairness Score', `${stats.fairness}%`], ['Net Earnings', formatINR(stats.net)]];
  return <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.22, duration: 0.35 }} className="pointer-events-none absolute left-4 top-4 z-[500] w-[220px] rounded-2xl border border-white/10 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-xl">
    <p className="text-sm font-bold text-white">Today’s Lens</p>
    <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">Bengaluru live view</p>
    <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
      {items.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3"><span className="text-[11px] text-slate-400">{label}</span><span className="text-xs font-bold text-white">{value}</span></div>)}
    </div>
  </motion.div>;
};

const Legend = () => <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.3 }} className="pointer-events-none absolute bottom-4 right-4 z-[500] rounded-2xl border border-white/10 bg-slate-950/90 p-3.5 shadow-2xl backdrop-blur-xl">
  <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Map legend</p>
  <div className="space-y-2">
    {[['#22c55e', 'Fair'], ['#eab308', 'Possible Underpayment'], ['#ef4444', 'Highly Underpaid'], ['#3b82f6', 'Driver Location']].map(([color, label]) => <div key={label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/20" style={{ backgroundColor: color }} /><span className="text-[11px] font-medium text-slate-200">{label}</span></div>)}
  </div>
</motion.div>;

export default function WorkLensMap() {
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    setIsMapReady(true);
    return () => setIsMapReady(false);
  }, []);

  const mappedJobs = useMemo<MappedJob[]>(() => blrDeliveries.map((job, index) => {
    const band = fairnessBand(job.fairnessScore);
    return { job, pickupPosition: positionFor(job.pickup, index, 0), dropPosition: positionFor(job.drop, index, 2), band, icon: createJobIcon(FAIRNESS_STYLE[band].color, index) };
  }), []);

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }} className="relative h-[500px] w-full overflow-hidden rounded-[20px] border border-slate-700/70 bg-slate-950 shadow-[0_24px_60px_rgba(15,23,42,0.28)]">
      <style>{`.worklens-svg-icon{background:transparent!important;border:0!important}.worklens-marker-enter{animation:worklens-marker-in .42s cubic-bezier(.16,1,.3,1) both;animation-delay:var(--marker-delay)}.worklens-marker-enter:hover{animation:worklens-marker-hover .7s ease-in-out infinite alternate}@keyframes worklens-marker-in{from{opacity:0;transform:translateY(10px) scale(.55)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes worklens-marker-hover{to{transform:translateY(-4px)}}.worklens-driver-marker{position:relative;display:grid;place-items:center;width:48px;height:48px;animation:worklens-driver-float 2.4s ease-in-out infinite}.worklens-driver-pulse{position:absolute;width:28px;height:28px;border-radius:9999px;background:#3b82f6;animation:worklens-driver-pulse 1.8s ease-out infinite}@keyframes worklens-driver-float{50%{transform:translateY(-4px)}}@keyframes worklens-driver-pulse{0%{transform:scale(.75);opacity:.75}100%{transform:scale(1.9);opacity:0}}.worklens-popup .leaflet-popup-content-wrapper{border-radius:20px;box-shadow:0 22px 55px rgba(15,23,42,.28)}.worklens-popup .leaflet-popup-content{margin:16px 18px}.worklens-popup .leaflet-popup-tip{box-shadow:3px 3px 8px rgba(15,23,42,.08)}.leaflet-control-zoom a{background:#0f172a;color:#e2e8f0;border-color:#334155}.leaflet-control-zoom a:hover{background:#1e293b;color:white}`}</style>
      <OverlayCard jobs={blrDeliveries} />
      <Legend />
      {isMapReady ? (
        <MapContainer key="worklens-map" center={BENGALURU_CENTER} zoom={11} scrollWheelZoom={false} zoomControl className="h-full w-full" aria-label="WorkLens job fairness map of Bengaluru">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
          <JobMarkers jobs={mappedJobs} />
          <Marker position={DRIVER_LOCATION} icon={DRIVER_ICON}>
            <Popup className="worklens-popup" closeButton={false}><motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="px-1 py-1 text-xs font-bold text-slate-800">Current driver location</motion.div></Popup>
          </Marker>
        </MapContainer>
      ) : (
        <div className="h-full w-full bg-slate-900/60" />
      )}
    </motion.section>
  );
}
