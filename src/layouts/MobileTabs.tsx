import { Link, useLocation } from 'react-router-dom';
import { Bot, Camera, House, Menu, Scale } from 'lucide-react';
import { isActivePath } from './navigation';

const tabs = [
  { label: 'Home', path: '/', icon: House },
  { label: 'Fairness', path: '/fairness', icon: Scale },
  { label: 'Add trip', path: '/upload', icon: Camera },
  { label: 'Ask AI', path: '/assistant', icon: Bot },
];

/** Thumb-reach navigation for phones; everything else lives behind Menu. */
export default function MobileTabs({ onMenuClick }: { onMenuClick: () => void }) {
  const { pathname } = useLocation();
  const base = 'flex flex-col items-center justify-center gap-1 h-16 text-[13px] font-medium';
  return (
    <nav aria-label="Quick links" className="lg:hidden flex-shrink-0 grid grid-cols-5 border-t border-surface-border bg-surface-card pb-[env(safe-area-inset-bottom,0px)]">
      {tabs.map(({ label, path, icon: Icon }) => {
        const active = isActivePath(pathname, path);
        return (
          <Link key={path} to={path} aria-current={active ? 'page' : undefined}
            className={`${base} ${active ? 'text-brand-600' : 'text-ink-muted'}`}>
            <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />{label}
          </Link>
        );
      })}
      <button onClick={onMenuClick} className={`${base} text-ink-muted`}><Menu size={20} strokeWidth={1.8} />Menu</button>
    </nav>
  );
}
