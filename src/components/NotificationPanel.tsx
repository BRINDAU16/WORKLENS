import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing } from 'lucide-react';
import { markRead, refreshPermission, sendTestAlert, turnOffBrowserAlerts, turnOnBrowserAlerts, useAlerts } from '../services/alerts';
import type { Alert } from '../services/alerts';
import { useDismiss } from '../hooks';

function BrowserAlerts() {
  const { permission, wanted } = useAlerts();
  const [note, setNote] = useState('');
  const report = (sent: boolean) => setNote(sent
    ? 'Test alert sent. If you didn’t see it, check that Do Not Disturb is off on this device.'
    : '');

  if (permission === 'unsupported') {
    return <p className="text-sm text-ink-secondary">This browser can’t show device alerts. Your alerts still appear here. On iPhone, add WorkLens to your Home Screen first.</p>;
  }
  if (permission === 'denied') {
    return (
      <div className="text-sm text-ink-secondary">
        <p className="font-semibold text-ink">Device alerts are blocked by your browser</p>
        <p className="mt-1">Select the icon to the left of the web address, open site settings, then set Notifications to Allow. Your alerts still appear here.</p>
      </div>
    );
  }
  const on = permission === 'granted' && wanted;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink" id="device-alerts">Alerts on this device</p>
          <p className="text-[13px] text-ink-muted">Sent while WorkLens is open</p>
        </div>
        <button role="switch" aria-checked={on} aria-labelledby="device-alerts"
          onClick={async () => { if (on) { turnOffBrowserAlerts(); setNote(''); } else report(await turnOnBrowserAlerts()); }}
          className={`relative w-12 h-7 flex-shrink-0 rounded-full transition-colors ${on ? 'bg-brand-600' : 'bg-ink-faint'}`}>
          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
        </button>
      </div>
      {on && <button onClick={async () => report(await sendTestAlert())} className="mt-2 text-sm font-semibold text-brand-600 hover:text-brand-800">Send a test alert</button>}
      <p role="status" className="text-[13px] text-ink-secondary">{note}</p>
    </div>
  );
}

export default function NotificationPanel({ buttonClass }: { buttonClass: string }) {
  const { alerts, read } = useAlerts();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));
  useEffect(() => { if (open) refreshPermission(); }, [open]);

  const unread = alerts.filter(a => !read.includes(a.id));
  const go = (a: Alert) => {
    markRead([a.id]);
    setOpen(false);
    navigate(a.path, { state: a.tripId ? { tripId: a.tripId } : null });
  };

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="dialog" className={buttonClass}
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}>
        {unread.length ? <BellRing size={19} /> : <Bell size={19} />}
        {unread.length > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-danger text-white text-xs leading-[19px] font-bold text-center">{unread.length}</span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notifications"
          className="fixed sm:absolute inset-x-3 top-[68px] sm:inset-x-auto sm:right-0 sm:top-[52px] sm:w-[384px] max-h-[calc(100dvh-150px)] flex flex-col bg-surface-card border border-surface-border rounded-xl shadow-modal z-[1050] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-[22px] font-bold text-ink">Notifications</h2>
            {unread.length > 0 && <button onClick={() => markRead(alerts.map(a => a.id))} className="text-sm font-semibold text-brand-600 hover:text-brand-800 p-1">Mark all as read</button>}
          </div>
          <ul className="overflow-y-auto border-t border-surface-border divide-y divide-surface-border">
            {alerts.length === 0 && <li className="p-6 text-sm text-ink-muted">Nothing yet. We’ll tell you here when a trip is paid short.</li>}
            {alerts.map(a => {
              const isNew = !read.includes(a.id);
              return (
                <li key={a.id}>
                  <button onClick={() => go(a)} className={`w-full text-left px-4 py-3 hover:bg-surface-raised ${isNew ? 'bg-brand-50' : ''}`}>
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={`text-[15px] text-ink ${isNew ? 'font-bold' : 'font-medium'}`}>{a.title}{isNew && <span className="sr-only"> (new)</span>}</span>
                      <span className="text-[13px] text-ink-muted whitespace-nowrap">{a.when}</span>
                    </span>
                    <span className="block mt-0.5 text-sm text-ink-secondary">{a.body}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-surface-border bg-surface-raised p-4"><BrowserAlerts /></div>
        </div>
      )}
    </div>
  );
}
