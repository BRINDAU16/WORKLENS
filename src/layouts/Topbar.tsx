import { useLocation } from 'react-router-dom';
import { Menu, Bell, Search, Zap } from 'lucide-react';

const routeLabels: Record<string, string> = {
  '/':           "Today's Lens",
  '/upload':     'Upload Job',
  '/fairness':   'Fairness Analysis',
  '/assistant':  'AI Assistant',
  '/insights':   'Weekly Insights',
  '/complaints': 'Complaint Generator',
  '/safety':     'Safety',
  '/savings':    'Savings Planner',
};

interface TopbarProps { onMenuClick: () => void; }

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { pathname } = useLocation();
  const title = routeLabels[pathname] ?? 'WorkLens';

  return (
    <header className="sticky top-0 z-30 bg-surface-card/90 backdrop-blur-xl border-b border-surface-border px-4 lg:px-6 h-14 flex items-center justify-between">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl hover:bg-surface-muted text-ink-secondary transition-colors"
        >
          <Menu size={17} />
        </button>
        <div className="flex items-center gap-2.5">
          {/* Mobile logo */}
          <div className="lg:hidden w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' }}>
            <Zap size={13} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-[13.5px] font-semibold text-ink leading-none">{title}</h2>
            <p className="text-[11px] text-ink-muted mt-0.5 hidden sm:block">WorkLens · See Beyond Every Gig.</p>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1.5">
        {/* Search */}
        <button className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-raised border border-surface-border text-ink-muted text-xs hover:border-brand-200 hover:text-ink-secondary transition-all">
          <Search size={13} />
          <span>Search…</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-md bg-surface-border text-[10px] font-medium text-ink-muted">⌘K</span>
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-xl hover:bg-surface-muted text-ink-secondary transition-colors">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full border-2 border-surface-card"
            style={{ backgroundColor: '#FF5B6E' }} />
        </button>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ml-1 shadow-xs"
          style={{ background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' }}>
          R
        </div>
      </div>
    </header>
  );
}
