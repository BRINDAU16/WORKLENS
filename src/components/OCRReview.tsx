import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Save, RotateCcw } from 'lucide-react';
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

export default function OCRReview({ data, onSave, onReset }: OCRReviewProps) {
  const [form, setForm] = useState<OCRExtraction>(data);
  const [saved, setSaved] = useState(false);

  const set = (k: keyof OCRExtraction) => (v: string) =>
    setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    onSave({ ...form, source: form.source });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const pct = Math.round(form.confidence * 100);
  const confColor = pct >= 85 ? 'text-success-dark' : pct >= 65 ? 'text-warn-dark' : 'text-danger-dark';

  const fields: { key: keyof OCRExtraction; label: string; placeholder: string; half?: boolean }[] = [
    { key: 'orderId',  label: 'Order ID',       placeholder: 'e.g. SW-BLR-20240129-4821', half: true },
    { key: 'date',     label: 'Date',            placeholder: 'e.g. 31 Jul 2026',          half: true },
    { key: 'time',     label: 'Time',            placeholder: 'e.g. 12:05 PM',             half: true },
    { key: 'fare',     label: 'Fare (₹)',        placeholder: 'e.g. 148',                  half: true },
    { key: 'distance', label: 'Distance (km)',   placeholder: 'e.g. 6.3',                  half: true },
    { key: 'duration', label: 'Duration',        placeholder: 'e.g. 27 min',               half: true },
    { key: 'pickup',   label: 'Pickup', placeholder: 'e.g. Koramangala 5th Block' },
    { key: 'drop',     label: 'Drop-off',   placeholder: 'e.g. HSR Layout Sector 2'  },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {form.platform && (
            <span className="px-3 py-1 rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: PLATFORM_COLORS[form.platform as BLRPlatform] }}>
              {form.platform}
            </span>
          )}
          <div>
            {form.source === 'manual'
              ? <p className="text-[15px] font-semibold text-ink">We couldn’t read this image. Fill in the details below.</p>
              : <p className={`text-[15px] font-semibold ${pct >= 65 ? 'text-ink' : confColor}`}>{pct >= 65 ? 'Read from your screenshot' : 'Hard to read. Please check every field.'}</p>}
          </div>
        </div>
      </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink-secondary mb-1.5">Platform</label>
            <div className="flex gap-2 flex-wrap">
              {PLATFORMS.map(p => (
                <button key={p} onClick={() => set('platform')(p)}
                  className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all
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
                <label className="block text-sm font-semibold text-ink-secondary mb-1.5">{label}</label>
                <input className="input" placeholder={placeholder}
                  value={String(form[key] ?? '')} onChange={e => set(key)(e.target.value)} />
              </div>
            ))}
          </div>
        </div>

      {form.rawText && (
        <details>
          <summary className="text-sm text-ink-muted cursor-pointer hover:text-ink-secondary select-none">
            See the text we read
          </summary>
          <div className="mt-2 bg-surface-raised rounded-xl p-3 text-sm text-ink-secondary font-mono whitespace-pre-wrap max-h-32 overflow-y-auto border border-surface-border">
            {form.rawText}
          </div>
        </details>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-surface-border">
        <Button variant="ghost" icon={<RotateCcw size={13} />} onClick={onReset}>Start again</Button>
        <Button
          icon={saved ? <CheckCircle size={14} /> : <Save size={14} />}
          onClick={handleSave}
          variant={saved ? 'accent' : 'primary'}
        >
          {saved ? 'Saved!' : 'Check this trip'}
        </Button>
      </div>
    </motion.div>
  );
}
