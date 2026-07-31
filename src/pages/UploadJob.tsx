import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, ImageIcon, Scan, AlertCircle, Lightbulb } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import OCRReview from '../components/OCRReview';
import { extractFromScreenshot } from '../services/ocrService';
import type { OCRExtraction } from '../types';

type Stage = 'idle' | 'processing' | 'review' | 'done';

const PLATFORM_TIPS = [
  { platform: 'Swiggy',  tip: 'Use the earnings summary screen from the Swiggy Delivery app.' },
  { platform: 'Zomato',  tip: 'Screenshot the order details page showing fare and distance.' },
  { platform: 'Uber',    tip: 'Use the trip receipt screen from the Uber Driver app.' },
  { platform: 'Ola',     tip: 'Screenshot the ride summary from Ola Driver dashboard.' },
  { platform: 'Rapido',  tip: 'Use the completed ride screen showing fare and route.' },
];

const PLATFORM_COLORS: Record<string, string> = {
  Swiggy: '#FC8019', Zomato: '#E23744', Uber: '#1a1a1a', Ola: '#1C9C3C', Rapido: '#d4a800',
};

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

  const reset = () => {
    setStage('idle');
    setPreview(null);
    setFilename('');
    setExtraction(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 py-5 lg:px-6">
      <PageHeader
        title="Upload Screenshot"
        subtitle="Extract job data from Swiggy, Zomato, Uber, Ola, or Rapido screenshots using OCR."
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
                      {dragging ? 'Drop to scan' : 'Drop your screenshot here'}
                    </p>
                    <p className="text-sm text-slate-400 mb-4">PNG, JPG, WEBP · Max 10 MB</p>
                    <span className="btn-secondary pointer-events-none">Browse Files</span>
                    <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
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
                          <span className="text-xs font-semibold text-slate-700">Scanning…</span>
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
                    <p className="text-xs text-slate-400 mt-1">Detecting platform · Parsing fare · Reading locations</p>
                    {progress > 0 && (
                      <div className="mt-3 w-48 mx-auto">
                        <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full transition-all duration-200" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="text-xs text-ink-muted mt-1">{progress}%</p>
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
                      <p className="text-sm font-semibold text-slate-800">Extraction Complete</p>
                      <p className="text-xs text-slate-400">{filename} · Review and edit before saving</p>
                    </div>
                    {preview && (
                      <img src={preview} alt="" className="ml-auto w-12 h-8 object-cover rounded-lg border border-slate-200" />
                    )}
                  </div>
                  <OCRReview
                    data={extraction}
                    onSave={(d) => { setExtraction(d); setStage('done'); }}
                    onReset={reset}
                  />
                </motion.div>
              )}

              {/* ── Done ── */}
              {stage === 'done' && extraction && (
                <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-10 text-center gap-4">
                  <div className="p-4 bg-emerald-50 rounded-2xl">
                    <ImageIcon size={32} className="text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">Job Saved!</p>
                    <p className="text-sm text-slate-500 mt-1">
                      {extraction.platform} · {extraction.orderId} · ₹{extraction.fare}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={reset} className="btn-primary">Upload Another</button>
                    <button onClick={() => window.location.href = '/'} className="btn-secondary">Go to Dashboard</button>
                  </div>
                </motion.div>
              )}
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
              <p className="text-sm font-semibold text-slate-800">Screenshot Tips</p>
            </div>
            <div className="space-y-3">
              {PLATFORM_TIPS.map(({ platform, tip }) => (
                <div key={platform} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: PLATFORM_COLORS[platform] }}>
                    {platform}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-sm font-semibold text-slate-800 mb-3">What gets extracted</p>
            <div className="grid grid-cols-2 gap-2">
              {['Platform', 'Order ID', 'Fare (₹)', 'Distance (km)', 'Pickup', 'Drop', 'Duration', 'Date & Time'].map(f => (
                <div key={f} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                  {f}
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 bg-brand-50 rounded-xl border border-brand-100">
              <p className="text-xs text-brand-700 font-medium mb-1">Tesseract.js OCR</p>
              <p className="text-xs text-brand-600">
                OCR runs entirely in your browser — no API key needed. Works best with clear, high-contrast screenshots.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
