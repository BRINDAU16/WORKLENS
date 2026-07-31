import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, Bell, BellRing, Search, MessageCircle, Upload, LogOut } from 'lucide-react';
import { signOut } from 'firebase/auth';
import WorkLensLogo from '../components/WorkLensLogo';
import { getBrowserNotificationPermission, requestBrowserNotifications, showBrowserNotification } from '../utils/browserNotifications';
import { firebaseAuth } from '../services/firebase';

const routeLabels: Record<string, { title: string; sub: string }> = {
  '/':           { title: 'Welcome back, Demo!',   sub: new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) },
  '/upload':     { title: 'Upload Job',             sub: 'Add a new delivery screenshot' },
  '/fairness':   { title: 'Fairness Analysis',      sub: 'AI-powered pay analysis for your trips' },
  '/assistant':  { title: 'AI Assistant',           sub: 'Chat with your earnings intelligence' },
  '/insights':   { title: 'Weekly Insights',        sub: 'Patterns & performance trends' },
  '/complaints': { title: 'Complaint Generator',    sub: 'Draft platform complaints instantly' },
  '/safety':     { title: 'Safety',                 sub: 'Alerts & safety monitoring' },
  '/savings':    { title: 'Savings Planner',        sub: 'Plan & grow your financial future' },
};

interface TopbarV2Props { onMenuClick: () => void; }

function IconBtn({ children, badge = false, onClick, title }: { children: React.ReactNode; badge?: boolean; onClick?: () => void; title?: string }) {
  return (
    <motion.button
      onClick={onClick}
      title={title}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      className="relative w-10 h-10 rounded-full bg-surface-card border border-surface-border shadow-xs flex items-center justify-center text-ink-secondary hover:text-brand-600 hover:border-brand-200 transition-all"
    >
      {children}
      {badge && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500 border-2 border-white" />
      )}
    </motion.button>
  );
}

export default function TopbarV2({ onMenuClick }: TopbarV2Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [notificationPermission, setNotificationPermission] = useState(getBrowserNotificationPermission);
  const route = routeLabels[pathname] ?? { title: 'WorkLens', sub: 'See Beyond Every Gig' };

  const enableNotifications = async () => {
    const permission = await requestBrowserNotifications();
    setNotificationPermission(permission);
    if (permission === 'granted') {
      showBrowserNotification('WorkLens notifications enabled', 'You’ll receive browser alerts while WORKLENS is open.');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-transparent px-5 lg:px-7 h-[70px] flex items-center justify-between gap-4">
      {/* Left — title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-xl bg-surface-card border border-surface-border shadow-xs flex items-center justify-center text-ink-secondary hover:text-brand-500 transition-all"
        >
          <Menu size={16} />
        </button>
        {/* Mobile logo */}
        <div className="lg:hidden">
          <WorkLensLogo size={28} showText={false} collapsed />
        </div>
        <div className="min-w-0">
          <h1 className="text-[18px] font-extrabold text-ink tracking-tight leading-tight truncate">
            {route.title}
          </h1>
          {/* Cyan underline accent matching logo stripe */}
          <div className="flex items-center gap-2 mt-0.5">
            <div className="h-0.5 w-8 rounded-full" style={{ background: 'linear-gradient(90deg, #2E5BFF, #26B8FF)' }} />
            <p className="text-[12px] text-ink-muted hidden sm:block truncate">{route.sub}</p>
          </div>
        </div>
      </div>

      {/* Right — icon buttons + CTA */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <IconBtn><Search size={16} /></IconBtn>
        <IconBtn badge={notificationPermission !== 'granted'} onClick={enableNotifications} title={notificationPermission === 'granted' ? 'Browser notifications enabled' : 'Enable browser notifications'}>
          {notificationPermission === 'granted' ? <BellRing size={16} className="text-brand-600" /> : <Bell size={16} />}
        </IconBtn>
        <IconBtn><MessageCircle size={16} /></IconBtn>
        <IconBtn onClick={() => signOut(firebaseAuth)} title="Sign out"><LogOut size={16} /></IconBtn>

        <div className="w-px h-6 bg-surface-border mx-1" />

        <motion.button
          whileHover={{ scale: 1.03, boxShadow: '0 6px 20px rgba(46,91,255,0.35)' }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/upload')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-[13px] font-bold shadow-sm transition-all"
          style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)' }}
        >
          <Upload size={14} />
          <span className="hidden sm:inline">Upload Screenshot</span>
          <span className="sm:hidden">Upload</span>
        </motion.button>
      </div>
    </header>
  );
}
