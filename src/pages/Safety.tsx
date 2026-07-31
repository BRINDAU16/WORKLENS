import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, AlertTriangle, MapPin, Clock, CreditCard,
  Phone, CheckCircle, Bell, Activity, RotateCcw,
} from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { mockSafetyAlerts } from '../utils/mockData';
import { calcFatigue, TRAFFIC_LABELS } from '../services/fatigueEngine';
import type { FatigueInput, TrafficIntensity } from '../services/fatigueEngine';

// ── Safety alerts config ──────────────────────────────────────────────────────
const severityConfig = {
  high:   { color: 'border-danger-muted bg-danger-light',   badge: 'badge-red',    icon: AlertTriangle, iconColor: 'text-danger' },
  medium: { color: 'border-warn-muted bg-warn-light',       badge: 'badge-yellow', icon: Clock,         iconColor: 'text-warn-dark' },
  low:    { color: 'border-success-muted bg-success-light', badge: 'badge-green',  icon: CheckCircle,   iconColor: 'text-success-dark' },
};
const typeIcons = { location: MapPin, time: Clock, contact: Phone, payment: CreditCard };

const safetyTips = [
  { icon: CreditCard, title: 'Always use platform payments',      desc: 'Never accept payment outside the platform. It removes your protection.' },
  { icon: Phone,      title: 'Keep communication on-platform',    desc: 'Moving off-platform removes dispute resolution options.' },
  { icon: MapPin,     title: 'Verify pickup location carefully',  desc: 'Confirm the address in-app before heading out to avoid wasted trips.' },
  { icon: ShieldCheck,title: 'Report unsafe customer behaviour',  desc: 'Use the in-app report feature immediately — your safety comes first.' },
];

// ── Fatigue meter arc ─────────────────────────────────────────────────────────
function FatigueMeter({ score }: { score: number }) {
  const clamped = Math.min(score, 100);
  // SVG arc: 180° semicircle, r=80, cx=100, cy=100
  const r = 80;
  const cx = 100; const cy = 100;
  const circumference = Math.PI * r; // half circle
  const offset = circumference * (1 - clamped / 100);

  const color = clamped <= 40 ? '#3DD598' : clamped <= 70 ? '#FFB547' : '#FF5B6E';
  const trackColor = clamped <= 40 ? '#d1fae5' : clamped <= 70 ? '#fef3c7' : '#fee2e2';

  return (
    <div className="relative flex flex-col items-center">
      <svg width="200" height="110" viewBox="0 0 200 110">
        {/* Track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none" stroke={trackColor} strokeWidth="14" strokeLinecap="round"
        />
        {/* Progress */}
        <motion.path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
        {/* Tick marks */}
        {[0, 40, 70, 100].map(v => {
          const angle = Math.PI * (1 - v / 100);
          const x1 = cx + (r - 10) * Math.cos(angle);
          const y1 = cy - (r - 10) * Math.sin(angle);
          const x2 = cx + (r + 2) * Math.cos(angle);
          const y2 = cy - (r + 2) * Math.sin(angle);
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth="1.5" />;
        })}
      </svg>
      {/* Score label */}
      <div className="absolute bottom-0 flex flex-col items-center" style={{ bottom: 4 }}>
        <motion.span
          key={score}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-4xl font-bold tracking-tight"
          style={{ color }}
        >
          {clamped}
        </motion.span>
        <span className="text-xs text-ink-muted mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

// ── Slider input ──────────────────────────────────────────────────────────────
function SliderField({
  label, value, min, max, step = 1, unit, onChange, color = '#2E5BFF',
}: {
  label: string; value: number; min: number; max: number;
  step?: number; unit: string; onChange: (v: number) => void; color?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <label className="text-xs font-semibold text-ink-secondary">{label}</label>
        <span className="text-xs font-bold text-ink tabular-nums">{value}{unit}</span>
      </div>
      <div className="relative h-1.5 bg-surface-muted rounded-full">
        <motion.div
          className="absolute h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: color }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.15 }}
        />
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full mt-1 h-1.5 appearance-none bg-transparent cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2
          [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:-mt-1"
        style={{ ['--thumb-border' as string]: color }}
      />
    </div>
  );
}

// ── Defaults ──────────────────────────────────────────────────────────────────
const DEFAULT_INPUT: FatigueInput = {
  hoursWorked: 4,
  continuousHours: 1.5,
  breakMinutes: 20,
  tripsCompleted: 8,
  distanceTravelled: 45,
  trafficIntensity: 2,
};

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Safety() {
  const [checkInModal, setCheckInModal] = useState(false);
  const [checkedIn, setCheckedIn]       = useState(false);
  const [alerts, setAlerts]             = useState(mockSafetyAlerts);
  const [inp, setInp]                   = useState<FatigueInput>(DEFAULT_INPUT);

  const set = <K extends keyof FatigueInput>(k: K) => (v: FatigueInput[K]) =>
    setInp(prev => ({ ...prev, [k]: v }));

  const result = useMemo(() => calcFatigue(inp), [inp]);

  const riskColor = result.risk === 'Low' ? '#3DD598' : result.risk === 'Moderate' ? '#FFB547' : '#FF5B6E';
  const riskBg    = result.risk === 'Low' ? 'bg-success-light border-success-muted text-success-dark'
                  : result.risk === 'Moderate' ? 'bg-warn-light border-warn-muted text-warn-dark'
                  : 'bg-danger-light border-danger-muted text-danger-dark';

  const dismiss = (id: string) => setAlerts(a => a.filter(x => x.id !== id));

  const breakdownItems = [
    { label: 'Hours worked',       value: `+${result.breakdown.hoursComponent}`, sub: `${inp.hoursWorked}h × 5` },
    { label: 'Continuous driving', value: `+${result.breakdown.continuousComponent}`, sub: `${inp.continuousHours}h × 10` },
    { label: 'Traffic intensity',  value: `+${result.breakdown.trafficComponent}`, sub: `${TRAFFIC_LABELS[inp.trafficIntensity]} × 5` },
    { label: 'Break reduction',    value: `−${result.breakdown.breakReduction}`, sub: `${inp.breakMinutes} min × 0.5`, green: true },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 py-5 lg:px-6">
      <PageHeader
        title="Safety"
        subtitle="Fatigue monitor and safety alerts for Bengaluru gig workers."
        actions={
          <Button icon={<Bell size={14} />} onClick={() => setCheckInModal(true)}>
            {checkedIn ? 'Checked In ✓' : 'Check In'}
          </Button>
        }
      />

      {/* ── Fatigue Engine ── */}
      <div className="grid lg:grid-cols-5 gap-5 mb-6">

        {/* Inputs */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-brand-50 rounded-lg">
                <Activity size={15} className="text-brand-600" />
              </div>
              <p className="section-title">Fatigue Inputs</p>
            </div>
            <button onClick={() => setInp(DEFAULT_INPUT)}
              className="btn-ghost text-xs flex items-center gap-1 px-2 py-1.5">
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          <div className="space-y-5">
            <SliderField label="Hours Worked Today"      value={inp.hoursWorked}        min={0} max={16} step={0.5} unit="h"   onChange={set('hoursWorked')}        color="#2E5BFF" />
            <SliderField label="Continuous Driving Hours" value={inp.continuousHours}   min={0} max={8}  step={0.5} unit="h"   onChange={set('continuousHours')}    color="#FF5B6E" />
            <SliderField label="Break Minutes Taken"     value={inp.breakMinutes}        min={0} max={120}           unit=" min" onChange={set('breakMinutes')}       color="#3DD598" />
            <SliderField label="Trips Completed"         value={inp.tripsCompleted}      min={0} max={30}            unit=""    onChange={set('tripsCompleted')}     color="#26B8FF" />
            <SliderField label="Distance Travelled"      value={inp.distanceTravelled}   min={0} max={200}           unit=" km" onChange={set('distanceTravelled')}  color="#FFB547" />

            {/* Traffic selector */}
            <div>
              <label className="text-xs font-semibold text-ink-secondary block mb-2">Traffic Intensity</label>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as TrafficIntensity[]).map(t => (
                  <button key={t} onClick={() => set('trafficIntensity')(t)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all text-center
                      ${inp.trafficIntensity === t
                        ? t === 1 ? 'bg-success-light border-success-muted text-success-dark'
                          : t === 2 ? 'bg-warn-light border-warn-muted text-warn-dark'
                          : 'bg-danger-light border-danger-muted text-danger-dark'
                        : 'bg-surface-raised border-surface-border text-ink-secondary hover:border-brand-200'}`}>
                    {t === 1 ? '🟢 Low' : t === 2 ? '🟡 Medium' : '🔴 Heavy BLR'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Meter + breakdown */}
        <Card className="lg:col-span-3 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg" style={{ backgroundColor: riskColor + '20' }}>
              <Activity size={15} style={{ color: riskColor }} />
            </div>
            <p className="section-title">Fatigue Meter</p>
            <span className={`ml-auto badge border ${riskBg} text-xs font-bold px-3 py-1`}>
              {result.risk} Risk
            </span>
          </div>

          {/* Arc meter */}
          <div className="flex justify-center my-2">
            <FatigueMeter score={result.score} />
          </div>

          {/* Stop driving banner */}
          <AnimatePresence>
            {result.shouldStopDriving && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2 p-3 bg-danger-light border border-danger-muted rounded-xl mb-3">
                <AlertTriangle size={15} className="text-danger flex-shrink-0" />
                <p className="text-xs font-semibold text-danger-dark">Stop driving immediately — fatigue level is unsafe.</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Score breakdown */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            {breakdownItems.map(({ label, value, sub, green }) => (
              <div key={label} className="p-3 bg-surface-raised rounded-xl border border-surface-border">
                <p className="text-[10px] text-ink-muted font-semibold uppercase tracking-wide mb-0.5">{label}</p>
                <p className={`text-lg font-bold tabular-nums ${green ? 'text-success-dark' : 'text-ink'}`}>{value}</p>
                <p className="text-[10px] text-ink-muted">{sub}</p>
              </div>
            ))}
          </div>

          {/* Formula display */}
          <div className="p-3 bg-surface-raised rounded-xl border border-surface-border text-xs text-ink-secondary font-mono text-center">
            ({inp.hoursWorked}×5) + ({inp.continuousHours}×10) + ({inp.trafficIntensity}×5) − ({inp.breakMinutes}×0.5)
            {' = '}
            <span className="font-bold text-ink">{result.score}</span>
          </div>
        </Card>
      </div>

      {/* ── Suggestions ── */}
      <motion.div layout className="mb-6">
        <p className="label-xs mb-3">Suggestions</p>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          <AnimatePresence mode="popLayout">
            {result.suggestions.map((s, i) => (
              <motion.div key={s.text}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-start gap-3 p-4 rounded-2xl border
                  ${s.priority === 'critical' ? 'bg-danger-light border-danger-muted'
                  : s.priority === 'warning'  ? 'bg-warn-light border-warn-muted'
                  : 'bg-surface-raised border-surface-border'}`}>
                <span className="text-xl flex-shrink-0 leading-none mt-0.5">{s.icon}</span>
                <p className={`text-xs leading-relaxed
                  ${s.priority === 'critical' ? 'text-danger-dark font-medium'
                  : s.priority === 'warning'  ? 'text-warn-dark'
                  : 'text-ink-secondary'}`}>
                  {s.text}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── Safety alerts + tips ── */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div>
          <p className="label-xs mb-3">Active Alerts ({alerts.length})</p>
          <div className="space-y-3">
            {alerts.map((alert, i) => {
              const cfg      = severityConfig[alert.severity];
              const TypeIcon = typeIcons[alert.type];
              return (
                <motion.div key={alert.id}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={`p-4 rounded-2xl border ${cfg.color}`}>
                  <div className="flex items-start gap-3">
                    <TypeIcon size={15} className={cfg.iconColor} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cfg.badge}>{alert.severity}</span>
                        <span className="text-xs text-ink-muted">{alert.timestamp}</span>
                      </div>
                      <p className="text-sm text-ink-secondary">{alert.message}</p>
                    </div>
                    <button onClick={() => dismiss(alert.id)}
                      className="text-xs text-ink-muted hover:text-ink flex-shrink-0 transition-colors">
                      Dismiss
                    </button>
                  </div>
                </motion.div>
              );
            })}
            {alerts.length === 0 && (
              <div className="text-center py-10 bg-success-light rounded-2xl border border-success-muted">
                <CheckCircle size={28} className="text-success mx-auto mb-2" />
                <p className="text-sm font-medium text-success-dark">All clear! No active alerts.</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="label-xs mb-3">Safety Best Practices</p>
          <div className="space-y-3">
            {safetyTips.map(({ icon: Icon, title, desc }, i) => (
              <motion.div key={title} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                <Card variant="hover">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-brand-50 rounded-xl flex-shrink-0">
                      <Icon size={15} className="text-brand-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">{title}</p>
                      <p className="text-xs text-ink-muted mt-0.5">{desc}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={checkInModal} onClose={() => setCheckInModal(false)} title="Safety Check-In" size="sm">
        <div className="text-center">
          <div className="p-4 bg-brand-50 rounded-2xl inline-block mb-4">
            <ShieldCheck size={32} className="text-brand-600" />
          </div>
          <p className="text-sm text-ink-secondary mb-5">
            Confirm you're safe and working in a secure environment. Your check-in will be logged.
          </p>
          <Button className="w-full justify-center" onClick={() => { setCheckedIn(true); setCheckInModal(false); }}>
            <CheckCircle size={14} /> Confirm I'm Safe
          </Button>
        </div>
      </Modal>
    </motion.div>
  );
}
