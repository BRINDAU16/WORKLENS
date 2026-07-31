import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// ── Bengaluru zone coordinates ────────────────────────────────────────────────
const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

const COMPLETED_TRIPS: Array<{ pos: [number, number]; label: string; earnings: number }> = [
  { pos: [12.9352, 77.6245], label: 'Koramangala', earnings: 187 },
  { pos: [12.9784, 77.6408], label: 'Indiranagar',  earnings: 210 },
  { pos: [12.9082, 77.6476], label: 'HSR Layout',   earnings: 156 },
  { pos: [12.9698, 77.7499], label: 'Whitefield',   earnings: 298 },
  { pos: [12.8456, 77.6603], label: 'Electronic City', earnings: 340 },
  { pos: [12.9591, 77.6974], label: 'Marathahalli', earnings: 175 },
  { pos: [12.9166, 77.6101], label: 'BTM Layout',   earnings: 143 },
  { pos: [12.9308, 77.5839], label: 'Jayanagar',    earnings: 165 },
  { pos: [12.9094, 77.5790], label: 'JP Nagar',     earnings: 198 },
  { pos: [13.0358, 77.5970], label: 'Hebbal',        earnings: 220 },
  { pos: [12.9900, 77.5600], label: 'Rajajinagar',  earnings: 134 },
  { pos: [12.9850, 77.5700], label: 'Malleshwaram', earnings: 155 },
];

const UNDERPAID_TRIPS: Array<{ pos: [number, number]; label: string; shortfall: number }> = [
  { pos: [12.9250, 77.6750], label: 'Bellandur',      shortfall: 42 },
  { pos: [12.9010, 77.7040], label: 'Sarjapur Road',  shortfall: 38 },
  { pos: [12.9500, 77.6350], label: 'Domlur',         shortfall: 25 },
  { pos: [12.9800, 77.6100], label: 'Ulsoor',         shortfall: 31 },
  { pos: [12.9600, 77.5900], label: 'MG Road',        shortfall: 55 },
];

// Route polylines (pickup → drop)
const ROUTES: Array<[[number, number], [number, number]]> = [
  [[12.9352, 77.6245], [12.9784, 77.6408]],
  [[12.9784, 77.6408], [12.9698, 77.6974]],
  [[12.9082, 77.6476], [12.8456, 77.6603]],
  [[12.9591, 77.6974], [12.9698, 77.7499]],
  [[12.9308, 77.5839], [12.9094, 77.5790]],
  [[13.0358, 77.5970], [12.9900, 77.5600]],
];

function FlyToCenter() {
  const map = useMap();
  useEffect(() => {
    map.setView(BENGALURU_CENTER, 12);
  }, [map]);
  return null;
}

export default function BengaluruMap() {
  const mapRef = useRef<any>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    setIsMapReady(true);
    return () => setIsMapReady(false);
  }, []);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden">
      {/* Legend */}
      <div className="absolute top-3 left-3 z-[500] flex flex-col gap-1.5 bg-white/90 backdrop-blur-sm rounded-2xl px-3 py-2.5 shadow-card border border-surface-border">
        <p className="text-[10px] font-bold text-ink uppercase tracking-wider mb-0.5">Map Legend</p>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: '#3DD598' }} />
          <span className="text-[11px] text-ink-secondary">Completed trips</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: '#FF5B6E' }} />
          <span className="text-[11px] text-ink-secondary">Underpaid trips</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full flex-shrink-0 border-2" style={{ background: '#2E5BFF', borderColor: 'white' }} />
          <span className="text-[11px] text-ink-secondary">Current location</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-0.5 flex-shrink-0 rounded-full" style={{ background: 'rgba(46,91,255,0.5)' }} />
          <span className="text-[11px] text-ink-secondary">Route lines</span>
        </div>
      </div>

      {/* Stats overlay */}
      <div className="absolute top-3 right-3 z-[500] flex gap-2">
        <div className="bg-white/90 backdrop-blur-sm rounded-xl px-2.5 py-1.5 shadow-card border border-surface-border text-center">
          <p className="text-[18px] font-bold text-success">{COMPLETED_TRIPS.length}</p>
          <p className="text-[9px] text-ink-muted font-semibold uppercase tracking-wider">Done</p>
        </div>
        <div className="bg-white/90 backdrop-blur-sm rounded-xl px-2.5 py-1.5 shadow-card border border-surface-border text-center">
          <p className="text-[18px] font-bold text-danger">{UNDERPAID_TRIPS.length}</p>
          <p className="text-[9px] text-ink-muted font-semibold uppercase tracking-wider">Underpaid</p>
        </div>
      </div>

      {isMapReady ? (
        <MapContainer
          key="bengaluru-map"
          center={BENGALURU_CENTER}
          zoom={12}
          scrollWheelZoom={false}
          style={{ width: '100%', height: '100%' }}
          ref={mapRef}
          zoomControl={false}
        >
          <FlyToCenter />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />

          {/* Route polylines */}
          {ROUTES.map((positions, i) => (
            <Polyline
              key={`route-${i}`}
              positions={positions}
              pathOptions={{
                color: '#2E5BFF',
                weight: 2.5,
                opacity: 0.45,
                dashArray: '6 4',
              }}
            />
          ))}

          {/* Completed trips */}
          {COMPLETED_TRIPS.map((trip) => (
            <CircleMarker
              key={trip.label}
              center={trip.pos}
              radius={9}
              pathOptions={{
                fillColor: '#3DD598',
                fillOpacity: 0.85,
                color: 'white',
                weight: 2,
              }}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                <div className="text-xs font-semibold">
                  <p className="text-ink">{trip.label}</p>
                  <p className="text-success-dark">₹{trip.earnings}</p>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Underpaid trips */}
          {UNDERPAID_TRIPS.map((trip) => (
            <CircleMarker
              key={trip.label}
              center={trip.pos}
              radius={9}
              pathOptions={{
                fillColor: '#FF5B6E',
                fillOpacity: 0.85,
                color: 'white',
                weight: 2,
              }}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                <div className="text-xs">
                  <p className="font-semibold text-ink">{trip.label}</p>
                  <p className="text-danger-dark font-medium">−₹{trip.shortfall} underpaid</p>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Current location */}
          <CircleMarker
            center={BENGALURU_CENTER}
            radius={12}
            pathOptions={{
              fillColor: '#2E5BFF',
              fillOpacity: 1,
              color: 'white',
              weight: 3,
            }}
          >
            <Tooltip direction="top" offset={[0, -14]} opacity={1} permanent>
              <span className="text-[10px] font-bold text-brand-700">📍 You</span>
            </Tooltip>
          </CircleMarker>
        </MapContainer>
      ) : (
        <div className="h-full w-full bg-slate-900/60" />
      )}
    </div>
  );
}
