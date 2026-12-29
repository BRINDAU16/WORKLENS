import { useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { logOut, useSession } from '../services/session';
import { useDismiss } from '../hooks';

export default function AccountMenu() {
  const { account, demo } = useSession();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));
  if (!account) return null;
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={`Account: ${account.name}`}
        className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-surface-muted">
        <span className="w-8 h-8 rounded-full bg-ink text-white text-sm font-bold flex items-center justify-center">{account.initial}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-[52px] w-[260px] bg-surface-card border border-surface-border rounded-xl shadow-modal z-[1050] p-2">
          <div className="px-3 py-2">
            <p className="font-semibold text-ink truncate">{account.name}</p>
            <p className="text-sm text-ink-muted truncate">{account.detail}</p>
            {demo && <p className="mt-2 text-sm text-ink-secondary">You’re exploring with made-up trips.</p>}
          </div>
          <button onClick={() => void logOut()} className="mt-1 w-full flex items-center gap-3 min-h-[44px] px-3 rounded-lg font-semibold text-ink hover:bg-surface-muted">
            <LogOut size={18} />Log out
          </button>
        </div>
      )}
    </div>
  );
}
