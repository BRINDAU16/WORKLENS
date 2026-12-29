import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import WorkLensLogo from '../components/WorkLensLogo';
import { logOut, useSession } from '../services/session';
import { isActivePath, navGroups } from './navigation';

interface SidebarV2Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function NavList({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {navGroups.map(({ label, items }, i) => (
        <div key={label ?? i}>
          {label && !collapsed && <p className="px-3 mb-1 text-[13px] text-ink-muted">{label}</p>}
          {label && collapsed && <div className="mx-2 mb-3 border-t border-surface-border" />}
          {items.map(({ label: name, path, icon: Icon }) => {
            const active = isActivePath(pathname, path);
            return (
              <Link
                key={path}
                to={path}
                onClick={onNavigate}
                title={collapsed ? name : undefined}
                aria-label={collapsed ? name : undefined}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[40px] rounded-lg text-[15px] transition-colors ${
                  collapsed ? 'justify-center' : 'px-3'
                } ${active ? 'bg-brand-600 text-white font-semibold' : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}`}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className="flex-shrink-0" />
                {!collapsed && name}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function UserFooter({ collapsed = false }: { collapsed?: boolean }) {
  const { account } = useSession();
  if (!account) return null;
  return (
    <div className={`flex items-center gap-3 border-t border-surface-border p-4 ${collapsed ? 'justify-center' : ''}`}>
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink truncate">{account.name}</p>
          <p className="text-[13px] text-ink-muted truncate">{account.detail}</p>
        </div>
      )}
      <button onClick={() => void logOut()} title="Log out" aria-label="Log out"
        className="flex items-center gap-2 min-h-[40px] px-2.5 rounded-lg text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink">
        <LogOut size={17} />{!collapsed && 'Log out'}
      </button>
    </div>
  );
}

export default function SidebarV2({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarV2Props) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onMobileClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      <aside className={`hidden lg:flex flex-col flex-shrink-0 h-full border-r border-surface-border bg-surface-card transition-[width] duration-200 ${collapsed ? 'w-[72px]' : 'w-[236px]'}`}>
        <div className={`flex items-center h-16 flex-shrink-0 ${collapsed ? 'justify-center' : 'justify-between pl-5 pr-3'}`}>
          {!collapsed && <WorkLensLogo size={32} />}
          <button
            onClick={onToggle}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            className="p-2 rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <NavList collapsed={collapsed} />
        <UserFooter collapsed={collapsed} />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-ink/50 z-[1100]"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 top-0 h-full w-[288px] max-w-[85vw] flex flex-col bg-surface-card z-[1110]"
            >
              <div className="flex items-center justify-between h-16 pl-5 pr-3 flex-shrink-0">
                <WorkLensLogo size={32} />
                <button onClick={onMobileClose} aria-label="Close menu" className="p-3 rounded-lg text-ink-muted hover:bg-surface-muted">
                  <X size={18} />
                </button>
              </div>
              <NavList onNavigate={onMobileClose} />
              <UserFooter />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
