import Tesseract from 'tesseract.js';
import type { OCRExtraction, OCRResult, BLRPlatform } from '../types';

// ── Platform detection ────────────────────────────────────────────────────────
function detectPlatform(text: string): BLRPlatform | '' {
  const t = text.toLowerCase();
  if (t.includes('swiggy'))  return 'Swiggy';
  if (t.includes('zomato'))  return 'Zomato';
  if (t.includes('uber'))    return 'Uber';
  if (t.includes('ola'))     return 'Ola';
  if (t.includes('rapido'))  return 'Rapido';
  return '';
}

// ── Regex extractors ──────────────────────────────────────────────────────────
function extractFare(text: string): string {
  const m = text.match(/(?:₹|Rs\.?|fare[:\s]+)\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  return m ? m[1].replace(/,/g, '') : '';
}

function extractDistance(text: string): string {
  const m = text.match(/(\d+(?:\.\d+)?)\s*km/i);
  return m ? m[1] : '';
}

function extractDuration(text: string): string {
  const hr  = text.match(/(\d+)\s*hr/i);
  const min = text.match(/(\d+)\s*min/i);
  if (hr && min) return `${parseInt(hr[1]) * 60 + parseInt(min[1])} min`;
  if (min) return `${min[1]} min`;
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
  const dateM = text.match(/(\d{1,2})[\/\-\s](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{1,2})[\/\-\s,\s]*(\d{2,4})/i)
    ?? text.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i);
  const timeM = text.match(/(\d{1,2}:\d{2}(?:\s*[AP]M)?)/i);
  return {
    date: dateM ? dateM[0].trim() : '',
    time: timeM ? timeM[1].trim() : '',
  };
}

function extractLocations(text: string): { pickup: string; drop: string } {
  const pickupRe = /(?:picked up from|pickup[:\s]+|from[:\s]+|restaurant[:\s]+)\s*([A-Za-z0-9\s,]+?)(?:\n|delivered|drop|to\b)/i;
  const dropRe   = /(?:delivered to|drop[:\s]+|to[:\s]+|destination[:\s]+)\s*([A-Za-z0-9\s,]+?)(?:\n|₹|rs|fare|km|$)/i;
  return {
    pickup: text.match(pickupRe)?.[1]?.trim().slice(0, 40) ?? '',
    drop:   text.match(dropRe)?.[1]?.trim().slice(0, 40) ?? '',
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

// ── Mock extractions (fallback) ───────────────────────────────────────────────
// Use today's date so demo screenshots always show current date
const _todayOCR = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const _todayFull = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const _nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

const MOCK_EXTRACTIONS: Record<BLRPlatform, OCRExtraction> = {
  Swiggy: {
    platform: 'Swiggy', orderId: `SW-BLR-${Date.now().toString().slice(-8)}`,
    fare: '148', distance: '6.3', duration: '27 min',
    pickup: 'Koramangala 5th Block', drop: 'HSR Layout Sector 2',
    date: _todayOCR, time: _nowTime,
    rawText: `Swiggy\nOrder #SW-BLR-${Date.now().toString().slice(-8)}\nPicked up from Koramangala 5th Block\nDelivered to HSR Layout Sector 2\n6.3 km · 27 mins\n₹ 148\n${_todayFull}, ${_nowTime}`,
    confidence: 0.96, source: 'mock',
  },
  Zomato: {
    platform: 'Zomato', orderId: `ZO-BLR-${Date.now().toString().slice(-8)}`,
    fare: '212', distance: '9.1', duration: '38 min',
    pickup: 'Indiranagar 12th Main', drop: 'Whitefield ITPL Road',
    date: _todayOCR, time: _nowTime,
    rawText: `Zomato\nOrder #ZO-BLR-${Date.now().toString().slice(-8)}\nRestaurant: Indiranagar 12th Main\nDelivered to: Whitefield ITPL Road\n9.1 km · 38 min\nFare: ₹212\n${_todayFull} ${_nowTime}`,
    confidence: 0.94, source: 'mock',
  },
  Uber: {
    platform: 'Uber', orderId: `UB-BLR-${Date.now().toString().slice(-8)}`,
    fare: '385', distance: '15.2', duration: '55 min',
    pickup: 'MG Road Metro Station', drop: 'Electronic City Phase 1',
    date: _todayOCR, time: _nowTime,
    rawText: `Uber\nTrip #UB-BLR-${Date.now().toString().slice(-8)}\nFrom: MG Road Metro Station\nTo: Electronic City Phase 1\n15.2 km · 55 min\n₹385.00\n${_todayFull} · ${_nowTime}`,
    confidence: 0.97, source: 'mock',
  },
  Ola: {
    platform: 'Ola', orderId: `OL-BLR-${Date.now().toString().slice(-8)}`,
    fare: '165', distance: '7.6', duration: '32 min',
    pickup: 'Marathahalli Bridge', drop: 'Bellandur Lake Road',
    date: _todayOCR, time: _nowTime,
    rawText: `Ola\nBooking #OL-BLR-${Date.now().toString().slice(-8)}\nFrom: Marathahalli Bridge\nTo: Bellandur Lake Road\n7.6 km · 32 mins\nFare ₹165\n${_todayFull} ${_nowTime}`,
    confidence: 0.91, source: 'mock',
  },
  Rapido: {
    platform: 'Rapido', orderId: `RP-BLR-${Date.now().toString().slice(-8)}`,
    fare: '89', distance: '4.0', duration: '18 min',
    pickup: 'BTM Layout 2nd Stage', drop: 'JP Nagar 6th Phase',
    date: _todayOCR, time: _nowTime,
    rawText: `Rapido\nRide #RP-BLR-${Date.now().toString().slice(-8)}\nPickup: BTM Layout 2nd Stage\nDrop: JP Nagar 6th Phase\n4.0 km · 18 min\n₹89\n${_todayFull} ${_nowTime}`,
    confidence: 0.93, source: 'mock',
  },
};

function pickMockByFilename(filename: string): OCRExtraction {
  const f = filename.toLowerCase();
  if (f.includes('swiggy'))  return MOCK_EXTRACTIONS.Swiggy;
  if (f.includes('zomato'))  return MOCK_EXTRACTIONS.Zomato;
  if (f.includes('uber'))    return MOCK_EXTRACTIONS.Uber;
  if (f.includes('ola'))     return MOCK_EXTRACTIONS.Ola;
  if (f.includes('rapido'))  return MOCK_EXTRACTIONS.Rapido;
  const keys = Object.keys(MOCK_EXTRACTIONS) as BLRPlatform[];
  return MOCK_EXTRACTIONS[keys[Math.floor(Math.random() * keys.length)]];
}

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
    console.warn('Tesseract OCR failed, falling back to mock:', err);
    await new Promise(r => setTimeout(r, 800));
    return { success: true, data: { ...pickMockByFilename(file.name), source: 'mock' } };
  }
}
