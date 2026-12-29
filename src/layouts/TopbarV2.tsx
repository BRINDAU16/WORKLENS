import { Link, useLocation } from 'react-router-dom';
import { Camera } from 'lucide-react';
import WorkLensLogo from '../components/WorkLensLogo';
import NotificationPanel from '../components/NotificationPanel';
import AccountMenu from '../components/AccountMenu';

const iconButton = 'relative w-11 h-11 rounded-lg flex items-center justify-center text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors';

export default function TopbarV2() {
  const { pathname } = useLocation();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header className="flex-shrink-0 h-16 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 border-b border-surface-border bg-surface-card">
      <Link to="/" className="lg:hidden rounded-lg" aria-label="WorkLens home"><WorkLensLogo size={30} /></Link>
      <p className="hidden lg:block text-sm text-ink-muted">{today}, Bengaluru</p>
      <div className="flex items-center gap-1">
        {pathname !== '/upload' && pathname !== '/' && (
          <Link to="/upload" className="btn-primary mr-2 hidden sm:inline-flex"><Camera size={16} />Add a trip</Link>
        )}
        <NotificationPanel buttonClass={iconButton} />
        <AccountMenu />
      </div>
    </header>
  );
}
