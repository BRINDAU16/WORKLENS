import Tesseract from 'tesseract.js';
import type { OCRExtraction, OCRResult, BLRPlatform } from '../types';

// ── Platform detection ────────────────────────────────────────────────────────
function detectPlatform(text: string): BLRPlatform | '' {
  const t = text.toLowerCase();
  if (t.includes('swiggy'))  return 'Swiggy';
  if (t.includes('zomato'))  return 'Zomato';
  if (t.includes('uber'))    return 'Uber';
  if (/\bola\b/.test(t))     return 'Ola';
  if (t.includes('rapido'))  return 'Rapido';
  return '';
}

// ── Regex extractors ──────────────────────────────────────────────────────────
function extractFare(text: string): string {
  // The total is what was paid; base or distance fares are only parts of it.
  // OCR often misreads ₹ as another character, so allow one symbol before the number.
  const m = text.match(/(?:total\s+(?:fare|earnings?|payout)|you earned)[^\d\n]*?(\d[\d,]*(?:\.\d{1,2})?)/i)
    ?? text.match(/(?:₹|Rs\.?|fare[:\s]+)\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  return m ? m[1].replace(/,/g, '') : '';
}

function extractDistance(text: string): string {
  const m = text.match(/(\d+(?:\.\d+)?)\s*km/i);
  return m ? m[1] : '';
}

function extractDuration(text: string): string {
  const hr  = text.match(/(\d+)\s*hr/i);
  const min = text.match(/(\d+(?:\.\d+)?)\s*min/i);
  if (hr && min) return `${parseInt(hr[1]) * 60 + parseInt(min[1])} min`;
  if (min) return `${Math.round(parseFloat(min[1]))} min`;
  return '';
}

function extractOrderId(text: string, platform: BLRPlatform | ''): string {
  const patterns: Record<string, RegExp> = {
    Swiggy: /order[#\s:]*([A-Z0-9]{8,16})/i,
    Zomato: /order[#\s:]*([A-Z0-9]{8,16})/i,
    Uber:   /trip[#\s:]*([A-Z0-9\-]{8,20})/i,
    Ola:    /booking[#\s:]*([A-Z0-9]{8,16})/i,
    Rapido: /ride[#\s:]*([A-Z0-9]{8,16})/i,
  };
  const re = platform ? patterns[platform] : /(?:order|trip|booking|ride)[#\s:]*([A-Z0-9\-]{8,20})/i;
  const m = text.match(re ?? /(?:order|trip)[#\s:]*([A-Z0-9\-]{8,20})/i);
  return m ? m[1] : '';
}

function extractDateTime(text: string): { date: string; time: string } {
  const month = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*';
  const dateM = text.match(new RegExp(`\\b\\d{1,2}[\\s-]${month}[\\s,-]+\\d{2,4}`, 'i'))
    ?? text.match(new RegExp(`\\b${month}\\s+\\d{1,2},?\\s+\\d{4}`, 'i'))
    ?? text.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/);
  // A time with am/pm is the trip's; a bare one is usually the phone's own clock.
  const timeM = text.match(/(\d{1,2}:\d{2}\s*[AP]M)/i) ?? text.match(/(\d{1,2}:\d{2})/);
  return {
    date: dateM ? dateM[0].trim() : '',
    time: timeM ? timeM[1].trim() : '',
  };
}

function extractLocations(text: string): { pickup: string; drop: string } {
  const pickupRe = /\b(?:picked up from|pickup[:\s]+|from[:\s]+|restaurant[:\s]+)\s*([A-Za-z0-9\s,]+?)(?:\n|delivered|drop|to\b)/i;
  const dropRe   = /\b(?:delivered to|drop[:\s]+|to[:\s]+|destination[:\s]+)\s*([A-Za-z0-9\s,]+?)(?:\n|₹|rs|fare|km|$)/i;
  return {
    pickup: text.match(pickupRe)?.[1]?.replace(/[\s,]+$/, '').trim().slice(0, 40) ?? '',
    drop:   text.match(dropRe)?.[1]?.replace(/[\s,]+$/, '').trim().slice(0, 40) ?? '',
  };
}

// ── Parse raw OCR text → structured extraction ────────────────────────────────
export function parseOCRText(rawText: string, confidence = 0): OCRExtraction {
  const platform = detectPlatform(rawText);
  const { date, time } = extractDateTime(rawText);
  const { pickup, drop } = extractLocations(rawText);
  return {
    platform,
    orderId:    extractOrderId(rawText, platform),
    fare:       extractFare(rawText),
    distance:   extractDistance(rawText),
    pickup,
    drop,
    duration:   extractDuration(rawText),
    date,
    time,
    rawText,
    confidence: confidence > 0 ? confidence / 100 : (platform ? 0.82 : 0.45),
    source:     'tesseract',
  };
}

/** An empty form to fill in by hand. We never invent numbers for a scan that failed. */
const BLANK: OCRExtraction = {
  platform: '', orderId: '', fare: '', distance: '', pickup: '', drop: '',
  duration: '', date: '', time: '', rawText: '', confidence: 0, source: 'manual',
};

// ── Main export ───────────────────────────────────────────────────────────────
export async function extractFromScreenshot(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<OCRResult> {
  try {
    const result = await Tesseract.recognize(file, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round(m.progress * 100));
        }
      },
    });

    const rawText = result.data.text.trim();
    const confidence = result.data.confidence;

    if (!rawText) throw new Error('No text detected in image');

    return { success: true, data: parseOCRText(rawText, confidence) };
  } catch (err) {
    console.warn('Could not read the screenshot:', err);
    return { success: true, data: { ...BLANK } };
  }
}
