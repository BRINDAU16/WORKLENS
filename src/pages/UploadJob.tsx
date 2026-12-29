import { Link } from 'react-router-dom';
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Scan, AlertCircle, Lightbulb } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import OCRReview from '../components/OCRReview';
import { extractFromScreenshot } from '../services/ocrService';
import { sendAlert } from '../services/alerts';
import { calcFareBreakdown, getPeakSlot } from '../services/fairnessEngine';
import { formatINR } from '../utils/mockData';
import ola from '../assets/demo-screenshots/ola.jpeg';
import rapido from '../assets/demo-screenshots/rapido.jpeg';
import type { OCRExtraction } from '../types';

type Stage = 'idle' | 'processing' | 'review' | 'done';

const PLATFORM_TIPS = [
  { platform: 'Swiggy',  tip: 'Open one order in your earnings and screenshot its details.' },
  { platform: 'Zomato',  tip: 'Screenshot the order details page showing fare and distance.' },
  { platform: 'Uber',    tip: 'Use the trip receipt screen from the Uber Driver app.' },
  { platform: 'Ola',     tip: 'Screenshot the ride summary from Ola Driver dashboard.' },
  { platform: 'Rapido',  tip: 'Use the completed ride screen showing fare and route.' },
];

const PLATFORM_COLORS: Record<string, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

const SAMPLES = [['Ola', ola], ['Rapido', rapido]];

/** Fair rate for a scanned trip, or null when the scan is missing a number it needs. */
function checkPay(d: OCRExtraction) {
  const fare = parseFloat(d.fare);
  const distance = parseFloat(d.distance);
  const duration = parseFloat(d.duration);
  if (![fare, distance, duration].every(n => Number.isFinite(n) && n > 0)) return null;
  const clock = d.time.match(/(\d{1,2}):(\d{2})\s*([ap]m)?/i);
  const hour = clock ? (Number(clock[1]) % (clock[3] ? 12 : 24)) + (/pm/i.test(clock[3] ?? '') ? 12 : 0) : 15;
  const slot = getPeakSlot(`${hour}:${clock?.[2] ?? '00'}`);
  const fair = Math.round(calcFareBreakdown(distance, duration, 0, slot, fare).expectedFare);
  return { fare, fair, short: Math.max(0, fair - Math.round(fare)) };
}

export default function UploadJob() {
  const [stage, setStage] = useState<Stage>('idle');
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');
  const [extraction, setExtraction] = useState<OCRExtraction | null>(null);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, WEBP).');
      return;
    }
    setError('');
    setFilename(file.name);
    setPreview(URL.createObjectURL(file));
    setStage('processing');
    setProgress(0);

    const result = await extractFromScreenshot(file, setProgress);
    if (result.success && result.data) {
      setExtraction(result.data);
      setStage('review');
    } else {
      setError(result.error ?? 'OCR extraction failed. Please try again.');
      setStage('idle');
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const openSample = async (platform: string, url: string) => {
    try {
      const blob = await (await fetch(url)).blob();
      await processFile(new File([blob], `${platform}-sample`, { type: blob.type }));
    } catch {
      setError('That sample couldn’t be opened. Please try another.');
    }
  };

  const save = (d: OCRExtraction) => {
    setExtraction(d);
    setStage('done');
    const check = checkPay(d);
    if (check && check.short > 0) {
      sendAlert({ title: `${d.platform || 'This trip'} paid ${formatINR(check.short)} short`, body: `${formatINR(check.fare)} for a trip with a fair rate of ${formatINR(check.fair)}`, path: '/complaints' });
    }
  };

  const reset = () => {
    setStage('idle');
    setPreview(null);
    setFilename('');
    setExtraction(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="page-wrap">
      <PageHeader
        title="Add a trip"
        subtitle="Upload a payout screenshot and we’ll read the fare, distance and time for you."
      />

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Left: Upload + OCR panel */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <AnimatePresence mode="wait">
              {/* ── Idle: drop zone ── */}
              {stage === 'idle' && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div
                    onDragOver={e => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    onClick={() => inputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
                      ${dragging ? 'border-brand-400 bg-brand-50 scale-[1.01]' : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50/60'}`}
                  >
                    <div className={`inline-flex p-4 rounded-2xl mb-4 transition-colors ${dragging ? 'bg-brand-100' : 'bg-slate-100'}`}>
                      <Upload size={28} className={dragging ? 'text-brand-600' : 'text-slate-400'} />
                    </div>
                    <p className="text-base font-semibold text-slate-700 mb-1">
                      {dragging ? 'Drop to scan' : 'Drop a payout screenshot here'}
                    </p>
                    <p className="text-sm text-slate-400 mb-4">PNG, JPG or WEBP</p>
                    <span className="btn-secondary pointer-events-none">Choose a file</span>
                    <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
                  </div>

                  <div className="mt-6">
                    <p className="font-semibold text-ink">No screenshot handy? Try a sample</p>
                    <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                      {SAMPLES.map(([platform, url]) => (
                        <button key={platform} onClick={() => openSample(platform, url)} className="flex-none w-[88px] text-left group">
                          <img src={url} alt="" className="w-full h-[112px] object-cover object-top rounded-lg border border-surface-border group-hover:border-brand-600" />
                          <span className="block mt-1.5 text-sm font-medium text-ink">{platform}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {error && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                      className="mt-3 flex items-center gap-2 p-3 bg-red-50 rounded-xl text-sm text-red-700 border border-red-100">
                      <AlertCircle size={15} className="flex-shrink-0" />
                      {error}
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* ── Processing ── */}
              {stage === 'processing' && (
                <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="flex flex-col items-center py-12 gap-5">
                  {preview && (
                    <div className="relative">
                      <img src={preview} alt="Uploaded screenshot" className="w-48 h-32 object-cover rounded-xl border border-slate-200 opacity-60" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white/90 rounded-xl px-3 py-2 flex items-center gap-2 shadow-sm">
                          <Scan size={16} className="text-brand-600 animate-pulse" />
                          <span className="text-sm font-semibold text-slate-700">Scanning…</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="text-center">
                    <div className="flex gap-1 justify-center mb-3">
                      {[0, 1, 2].map(i => (
                        <motion.div key={i} className="w-2 h-2 bg-brand-500 rounded-full"
                          animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, delay: i * 0.18, duration: 0.7 }} />
                      ))}
                    </div>
                    <p className="text-sm font-semibold text-slate-700">Extracting data from {filename}</p>
                    <p className="text-sm text-slate-400 mt-1">Detecting platform · Parsing fare · Reading locations</p>
                    {progress > 0 && (
                      <div className="mt-3 w-48 mx-auto">
                        <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full transition-all duration-200" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="text-sm text-ink-muted mt-1">{progress}%</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* ── Review ── */}
              {stage === 'review' && extraction && (
                <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100">
                    <div className="p-1.5 bg-emerald-50 rounded-lg">
                      <Scan size={15} className="text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Check what we read</p>
                      <p className="text-sm text-slate-400">{filename} · fix anything that’s wrong</p>
                    </div>
                    {preview && (
                      <img src={preview} alt="" className="ml-auto w-12 h-8 object-cover rounded-lg border border-slate-200" />
                    )}
                  </div>
                  <OCRReview
                    data={extraction}
                    onSave={save}
                    onReset={reset}
                  />
                </motion.div>
              )}

              {/* ── Done ── */}
              {stage === 'done' && extraction && (() => {
                const check = checkPay(extraction);
                return (
                  <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-4 sm:p-4">
                    <p className="text-[15px] text-ink-muted">{[extraction.platform, extraction.orderId].filter(Boolean).join(', ')}</p>
                    <h2 className={`mt-1 font-extrabold text-[36px] leading-none ${!check ? 'text-ink' : check.short ? 'text-danger' : 'text-success'}`}>
                      {!check ? 'We need a few more details' : check.short ? `${formatINR(check.short)} below the fair rate` : 'This trip was paid fairly'}
                    </h2>
                    <p className="mt-3 text-base text-ink-secondary">
                      {check ? `You were paid ${formatINR(check.fare)}. We estimate a fair rate of ${formatINR(check.fair)}.` : 'Fare, distance and time are needed to check this trip.'}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      {!check && <button onClick={() => setStage('review')} className="btn-primary">Fill in details</button>}
                      <button onClick={reset} className={check ? 'btn-primary' : 'btn-secondary'}>Add another trip</button>
                      <Link to="/" className="btn-secondary">Go to Home</Link>
                    </div>
                    <p className="mt-5 text-sm text-ink-muted">Checked trips aren’t added to your Home totals yet.</p>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </Card>
        </div>

        {/* Right: Tips panel */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-amber-50 rounded-lg">
                <Lightbulb size={15} className="text-amber-600" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Which screen to use</p>
            </div>
            <div className="space-y-3">
              {PLATFORM_TIPS.map(({ platform, tip }) => (
                <div key={platform} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                  <span className="px-2 py-0.5 rounded-full text-sm font-bold text-white flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: PLATFORM_COLORS[platform] }}>
                    {platform}
                  </span>
                  <p className="text-sm text-slate-600 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-sm font-semibold text-slate-800 mb-3">What we look for</p>
            <div className="grid grid-cols-2 gap-2">
              {['Platform', 'Order ID', 'Fare (₹)', 'Distance (km)', 'Pickup', 'Drop', 'Duration', 'Date & Time'].map(f => (
                <div key={f} className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                  {f}
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-ink-muted">Your screenshot is read on this device and isn’t uploaded.</p>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
