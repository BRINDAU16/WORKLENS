import { useSyncExternalStore } from 'react';
import { DATE_TODAY, formatINR } from '../utils/mockData';
import { paidTrips, shortBy, totalShort, underpaidTrips } from '../utils/shortfall';
import { getBrowserNotificationPermission, requestBrowserNotifications, showBrowserNotification } from '../utils/browserNotifications';
import type { BrowserNotificationPermission } from '../utils/browserNotifications';

export interface Alert { id: string; title: string; body: string; path: string; tripId?: string; when: string }
interface State {
  alerts: Alert[];
  read: string[];
  toast: Alert | null;
  permission: BrowserNotificationPermission;
  /** The rider's own on/off switch, separate from the browser's permission. */
  wanted: boolean;
}

const READ_KEY = 'worklens-alerts-read';
const WANTED_KEY = 'worklens-browser-alerts';

function savedReadIds(): string[] {
  try { return JSON.parse(localStorage.getItem(READ_KEY) ?? '[]'); } catch { return []; }
}

function startingAlerts(): Alert[] {
  const today = paidTrips.filter(d => d.date === DATE_TODAY);
  const list: Alert[] = [...today].reverse().filter(d => shortBy(d) > 0).slice(0, 3).map(d => ({
    id: `${d.date}-${d.id}`, tripId: d.id, path: '/fairness', when: `Today, ${d.time}`,
    title: `${d.platform} paid ${formatINR(shortBy(d))} short`,
    body: `${d.pickup} to ${d.drop}: ${formatINR(d.fare)} for a ${formatINR(d.expectedFare)} trip`,
  }));
  const hours = today.reduce((sum, d) => sum + d.duration, 0) / 60;
  if (hours >= 8) {
    list.push({ id: `hours-${DATE_TODAY}`, path: '/safety', when: 'Today', title: `${hours.toFixed(1)} hours on trips today`, body: 'That’s a long day. Check your fatigue level before the next trip.' });
  }
  if (underpaidTrips.length) {
    list.push({ id: `week-${DATE_TODAY}`, path: '/complaints', when: 'This week', title: `${underpaidTrips.length} trips you can dispute`, body: `Together they paid ${formatINR(totalShort)} below the fair rate.` });
  }
  return list;
}

let state: State = {
  alerts: startingAlerts(),
  read: savedReadIds(),
  toast: null,
  permission: getBrowserNotificationPermission(),
  wanted: localStorage.getItem(WANTED_KEY) !== 'off',
};
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const useAlerts = () => useSyncExternalStore(subscribe, () => state);

export function refreshPermission() {
  const permission = getBrowserNotificationPermission();
  if (permission !== state.permission) set({ permission });
}
// Browsers report a change made in site settings without a reload.
navigator.permissions?.query({ name: 'notifications' }).then(status => { status.onchange = refreshPermission; }).catch(() => {});

export function markRead(ids: string[]) {
  const read = [...new Set([...state.read, ...ids])];
  localStorage.setItem(READ_KEY, JSON.stringify(read.slice(-200)));
  set({ read });
}

export const dismissToast = () => set({ toast: null });

/** Always shows inside the app; also goes to the browser when that is on. */
export function sendAlert(alert: Omit<Alert, 'id' | 'when'>) {
  const full: Alert = { ...alert, id: `live-${Date.now()}`, when: 'Just now' };
  set({ alerts: [full, ...state.alerts], toast: full });
  if (state.wanted) void showBrowserNotification(full.title, full.body, full.path, full.id);
}

export async function turnOnBrowserAlerts() {
  const permission = await requestBrowserNotifications();
  localStorage.setItem(WANTED_KEY, 'on');
  set({ permission, wanted: true });
  if (permission === 'granted') return sendTestAlert();
  return false;
}

export function turnOffBrowserAlerts() {
  localStorage.setItem(WANTED_KEY, 'off');
  set({ wanted: false });
}

export const sendTestAlert = () =>
  showBrowserNotification('WorkLens alerts are on', 'We’ll tell you when a trip you add was paid short.', '/', 'worklens-test');
