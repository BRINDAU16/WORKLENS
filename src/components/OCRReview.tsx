import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Edit3, Code, Save, RotateCcw } from 'lucide-react';
import type { OCRExtraction, BLRPlatform } from '../types';
import Button from './Button';

const PLATFORMS: BLRPlatform[] = ['Swiggy', 'Zomato', 'Uber', 'Ola', 'Rapido'];

const PLATFORM_COLORS: Record<BLRPlatform, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

interface OCRReviewProps {
  data: OCRExtraction;
  onSave: (data: OCRExtraction) => void;
  onReset: () => void;
}

type Tab = 'form' | 'json';

export default function OCRReview({ data, onSave, onReset }: OCRReviewProps) {
  const [form, setForm] = useState<OCRExtraction>(data);
  const [tab, setTab] = useState<Tab>('form');
  const [saved, setSaved] = useState(false);

  const set = (k: keyof OCRExtraction) => (v: string) =>
    setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    onSave({ ...form, source: form.source === 'mock' ? 'manual' : form.source });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const pct = Math.round(form.confidence * 100);
  const confColor = pct >= 85 ? 'text-success-dark' : pct >= 65 ? 'text-warn-dark' : 'text-danger-dark';
  const confBg    = pct >= 85 ? 'bg-success'        : pct >= 65 ? 'bg-warn'        : 'bg-danger';

  const fields: { key: keyof OCRExtraction; label: string; placeholder: string; half?: boolean }[] = [
    { key: 'orderId',  label: 'Order ID',       placeholder: 'e.g. SW-BLR-20240129-4821', half: true },
    { key: 'date',     label: 'Date',            placeholder: 'e.g. 31 Jul 2026',          half: true },
    { key: 'time',     label: 'Time',            placeholder: 'e.g. 12:05 PM',             half: true },
    { key: 'fare',     label: 'Fare (₹)',        placeholder: 'e.g. 148',                  half: true },
    { key: 'distance', label: 'Distance (km)',   placeholder: 'e.g. 6.3',                  half: true },
    { key: 'duration', label: 'Duration',        placeholder: 'e.g. 27 min',               half: true },
    { key: 'pickup',   label: 'Pickup Location', placeholder: 'e.g. Koramangala 5th Block' },
    { key: 'drop',     label: 'Drop Location',   placeholder: 'e.g. HSR Layout Sector 2'  },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {form.platform && (
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: PLATFORM_COLORS[form.platform as BLRPlatform] }}>
              {form.platform}
            </span>
          )}
          <div>
            <p className="text-sm font-semibold text-ink">
              {form.source === 'tesseract' ? 'Tesseract OCR' : form.source === 'mock' ? 'Mock Extraction' : 'Manually Edited'}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="h-1.5 w-24 bg-surface-muted rounded-full overflow-hidden">
                <div className={`h-full ${confBg} rounded-full transition-all`} style={{ width: `${pct}%` }} />
              </div>
              <span className={`text-xs font-semibold ${confColor}`}>{pct}% confidence</span>
            </div>
          </div>
        </div>
        <div className="flex gap-1 bg-surface-raised rounded-xl p-1">
          {(['form', 'json'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5
                ${tab === t ? 'bg-surface-card shadow-xs text-ink' : 'text-ink-muted hover:text-ink'}`}>
              {t === 'form' ? <Edit3 size={12} /> : <Code size={12} />}
              {t === 'form' ? 'Edit Fields' : 'JSON'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'form' ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Platform</label>
            <div className="flex gap-2 flex-wrap">
              {PLATFORMS.map(p => (
                <button key={p} onClick={() => set('platform')(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all
                    ${form.platform === p ? 'text-white border-transparent' : 'bg-surface-card border-surface-border text-ink-secondary hover:border-brand-200'}`}
                  style={form.platform === p ? { backgroundColor: PLATFORM_COLORS[p] } : {}}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(({ key, label, placeholder, half }) => (
              <div key={key} className={half ? '' : 'col-span-2'}>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">{label}</label>
                <input className="input" placeholder={placeholder}
                  value={String(form[key] ?? '')} onChange={e => set(key)(e.target.value)} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-ink rounded-xl p-4 overflow-auto max-h-72">
          <pre className="text-xs text-accent font-mono leading-relaxed">
            {JSON.stringify({
              platform: form.platform, orderId: form.orderId,
              fare: `₹${form.fare}`, distance: `${form.distance} km`,
              duration: form.duration, pickup: form.pickup, drop: form.drop,
              date: form.date, time: form.time,
              confidence: `${pct}%`, source: form.source,
            }, null, 2)}
          </pre>
        </div>
      )}

      {form.rawText && (
        <details>
          <summary className="text-xs text-ink-muted cursor-pointer hover:text-ink-secondary select-none">
            View raw OCR text
          </summary>
          <div className="mt-2 bg-surface-raised rounded-xl p-3 text-xs text-ink-secondary font-mono whitespace-pre-wrap max-h-32 overflow-y-auto border border-surface-border">
            {form.rawText}
          </div>
        </details>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-surface-border">
        <Button variant="ghost" icon={<RotateCcw size={13} />} onClick={onReset}>Scan Another</Button>
        <Button
          icon={saved ? <CheckCircle size={14} /> : <Save size={14} />}
          onClick={handleSave}
          variant={saved ? 'accent' : 'primary'}
        >
          {saved ? 'Saved!' : 'Save Job'}
        </Button>
      </div>
    </motion.div>
  );
}
