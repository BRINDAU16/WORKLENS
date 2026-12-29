import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Browser, divIcon, latLngBounds } from 'leaflet';
import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, ArrowRight, Maximize } from 'lucide-react';
import { formatINR } from '../../utils/mockData';
import { paidTrips, shortBy } from '../../utils/shortfall';
import type { BLRDelivery } from '../../types';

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

/** Trips share a few drop-off areas, so the map shows areas rather than 80 stacked pins. */
interface Area { name: string; position: LatLngTuple; trips: BLRDelivery[]; short: number; shortCount: number }

const AREAS: Area[] = Object.entries(AREA_COORDINATES).map(([name, position]) => {
  const trips = paidTrips.filter(d => d.drop === name).reverse();
  return { name, position, trips, short: trips.reduce((s, d) => s + shortBy(d), 0), shortCount: trips.filter(d => shortBy(d) > 0).length };
}).filter(a => a.trips.length > 0).sort((a, b) => b.short - a.short);

const BOUNDS = latLngBounds(AREAS.map(a => a.position));
const FIT = { padding: [36, 36] as [number, number] };
const CLUSTER_PX = 66; // widest bubble

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function bubble(short: number, count: number, selected: boolean) {
  const ring = selected ? 'box-shadow:0 0 0 3px #14151a;' : 'box-shadow:0 1px 5px rgba(20,21,26,.35);';
  const label = short > 0 ? formatINR(short) : String(count);
  const width = short > 0 ? 24 + label.length * 9 : 32;
  return divIcon({
    className: 'worklens-bubble',
    iconSize: [width, 32],
    iconAnchor: [width / 2, 16],
    html: `<span style="display:flex;align-items:center;justify-content:center;height:32px;border-radius:16px;border:2px solid #fff;${ring}background:${short > 0 ? '#d93a1c' : '#12875a'};color:#fff;font:700 14px 'Instrument Sans',sans-serif">${label}</span>`,
  });
}

/** Groups areas that would overlap at the current zoom; zooming in splits them apart. */
function Bubbles({ areas, selected, onSelect }: { areas: Area[]; selected: string[]; onSelect: (names: string[]) => void }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const groups = useMemo(() => {
    const out: { at: { x: number; y: number }; areas: Area[] }[] = [];
    for (const area of areas) {
      const at = map.project(area.position, zoom);
      const near = out.find(g => Math.abs(g.at.x - at.x) < CLUSTER_PX && Math.abs(g.at.y - at.y) < 36);
      if (near) near.areas.push(area); else out.push({ at, areas: [area] });
    }
    return out;
  }, [areas, map, zoom]);

  return <>
    {groups.map(({ areas: members }) => {
      const names = members.map(a => a.name);
      const short = members.reduce((s, a) => s + a.short, 0);
      const count = members.reduce((s, a) => s + a.trips.length, 0);
      const title = `${names.join(', ')}: ${plural(count, 'trip')}, ${short > 0 ? `${formatINR(short)} short` : 'all paid fairly'}`;
      return (
        <Marker key={names.join('|')} position={members[0].position} title={title} alt={title}
          icon={bubble(short, count, names.some(n => selected.includes(n)))}
          eventHandlers={{ click: () => onSelect(names) }} />
      );
    })}
  </>;
}

/** Keeps the map the right size and moves it to whatever is picked in the list. */
function MapControl({ focus, resetKey }: { focus: LatLngTuple[]; resetKey: number }) {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  useEffect(() => {
    if (focus.length > 1) map.fitBounds(latLngBounds(focus), { padding: [56, 56], maxZoom: 14 });
    else if (focus.length === 1) map.setView(focus[0], Math.max(map.getZoom(), 13));
  }, [focus, map]);
  useEffect(() => { if (resetKey) map.fitBounds(BOUNDS, FIT); }, [resetKey, map]);
  return null;
}

export default function WorkLensMap() {
  const navigate = useNavigate();
  const [shortOnly, setShortOnly] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [trip, setTrip] = useState<BLRDelivery | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [tilesFailed, setTilesFailed] = useState(false);

  const areas = useMemo(() => shortOnly
    ? AREAS.filter(a => a.short > 0).map(a => ({ ...a, trips: a.trips.filter(d => shortBy(d) > 0) }))
    : AREAS, [shortOnly]);
  const picked = areas.filter(a => selected.includes(a.name));
  const trips = picked.flatMap(a => a.trips);

  const select = useCallback((names: string[]) => { setSelected(names); setTrip(null); }, []);
  const reset = () => { select([]); setResetKey(k => k + 1); };

  const focus = useMemo<LatLngTuple[]>(() => {
    if (trip) return [AREA_COORDINATES[trip.pickup], AREA_COORDINATES[trip.drop]];
    return AREAS.filter(a => selected.includes(a.name)).map(a => a.position);
  }, [trip, selected]);

  const row = 'w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-raised';

  return (
    <div>
      <style>{`.worklens-bubble{background:none!important;border:0!important}.worklens-map .leaflet-tile-pane{filter:grayscale(1) contrast(.8) brightness(1.12)}.worklens-map .leaflet-bar a{width:40px;height:40px;line-height:40px;color:#14151a}`}</style>
      <div className="flex gap-2 mb-4">
        {[['All trips', false], ['Paid short', true]].map(([label, value]) => (
          <button key={String(label)} aria-pressed={shortOnly === value} onClick={() => { setShortOnly(value as boolean); select([]); }}
            className={`min-h-[40px] px-3.5 rounded-lg text-sm font-medium border transition-colors ${shortOnly === value ? 'bg-ink border-ink text-white' : 'border-surface-border text-ink-secondary hover:border-ink-faint'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] rounded-xl border border-surface-border overflow-hidden">
        <div className="worklens-map relative isolate h-[360px] lg:h-[520px] bg-surface-muted">
          <MapContainer bounds={BOUNDS} boundsOptions={FIT} minZoom={10} maxZoom={17} scrollWheelZoom={false}
            dragging={!Browser.mobile} className="h-full w-full">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{ tileerror: () => setTilesFailed(true), tileload: () => setTilesFailed(false) }} />
            <MapControl focus={focus} resetKey={resetKey} />
            {trip && <Polyline positions={[AREA_COORDINATES[trip.pickup], AREA_COORDINATES[trip.drop]]} pathOptions={{ color: '#2238d8', weight: 4, dashArray: '2 9', lineCap: 'round' }} />}
            <Bubbles areas={areas} selected={selected} onSelect={select} />
          </MapContainer>
          <button onClick={reset} className="absolute top-3 right-3 z-[500] inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg bg-white border border-surface-border text-sm font-semibold text-ink hover:bg-surface-raised">
            <Maximize size={16} />Show all
          </button>
          {tilesFailed && <p role="status" className="absolute bottom-6 left-3 z-[500] bg-white rounded-lg px-3 py-2 text-sm">The street map isn’t loading. Your trips still work.</p>}
          <p className="lg:hidden absolute bottom-6 left-3 z-[500] pointer-events-none bg-white/90 rounded px-2 py-1 text-[13px] text-ink-secondary">Use two fingers to move the map</p>
        </div>

        <div className="flex flex-col max-h-[420px] lg:h-[520px] lg:max-h-none border-t lg:border-t-0 lg:border-l border-surface-border" aria-live="polite">
          {picked.length === 0 ? <>
            <h3 className="px-4 py-3 font-semibold text-ink border-b border-surface-border">Drop-off areas, most missing pay first</h3>
            <ul className="overflow-y-auto divide-y divide-surface-border">
              {areas.map(a => (
                <li key={a.name}><button className={row} onClick={() => select([a.name])}>
                  <span><span className="block text-[15px] font-medium text-ink">{a.name}</span><span className="block text-[13px] text-ink-muted">{shortOnly ? `${plural(a.shortCount, 'trip')} paid short` : `${a.shortCount} of ${plural(a.trips.length, 'trip')} paid short`}</span></span>
                  <span className={`font-display font-bold text-xl ${a.short ? 'text-danger' : 'text-success'}`}>{a.short ? formatINR(a.short) : 'Fair'}</span>
                </button></li>
              ))}
            </ul>
          </> : <>
            <div className="px-4 py-3 border-b border-surface-border">
              <button onClick={reset} className="inline-flex items-center gap-1.5 min-h-[32px] text-sm font-semibold text-brand-600 hover:text-brand-800"><ArrowLeft size={16} />All areas</button>
              <h3 className="mt-1 font-semibold text-ink">{picked.length > 2 ? `${picked[0].name} and ${picked.length - 1} nearby areas` : picked.map(a => a.name).join(' and ')}</h3>
              <p className="text-[13px] text-ink-muted">Pick a trip to see where it started</p>
            </div>
            <ul className="overflow-y-auto divide-y divide-surface-border">
              {trips.map(d => {
                const active = trip?.id === d.id;
                return (
                  <li key={d.id} className={active ? 'bg-brand-50' : ''}>
                    <button className={row} aria-pressed={active} onClick={() => setTrip(active ? null : d)}>
                      <span className="min-w-0"><span className="block text-[15px] font-medium text-ink">{d.platform}, {formatINR(d.fare)}</span><span className="block text-[13px] text-ink-muted">From {d.pickup}, {d.date}, {d.time}</span></span>
                      <span className={`text-sm font-semibold whitespace-nowrap ${shortBy(d) ? 'text-danger' : 'text-success'}`}>{shortBy(d) ? `${formatINR(shortBy(d))} short` : 'Fair'}</span>
                    </button>
                    {active && (
                      <div className="px-4 pb-3">
                        <button onClick={() => navigate('/fairness', { state: { tripId: d.id } })} className="btn-primary w-full">Check this trip <ArrowRight size={16} /></button>
                        <p className="mt-2 text-[13px] text-ink-muted">The dotted line joins pickup and drop-off. It isn’t the road route.</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>}
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-secondary">
        <li className="flex items-center gap-2"><span className="w-7 h-3.5 rounded-full bg-danger" />Pay missing at this drop-off</li>
        <li className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-success" />Number of trips, all paid fairly</li>
      </ul>
    </div>
  );
}
