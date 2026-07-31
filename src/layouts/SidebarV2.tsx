import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Upload, Scale, Bot, BarChart3,
  FileText, ShieldCheck, PiggyBank, Calculator, HelpCircle, ArrowRightLeft, ChevronLeft, X,
} from 'lucide-react';
import WorkLensLogo from '../components/WorkLensLogo';

// Brand constants extracted from the WorkLens logo
const NAVY    = '#1F2C8B';
const BLUE    = '#2E5BFF';
const CYAN    = '#26B8FF';

const navItems = [
  { label: 'Dashboard',    path: '/',           icon: LayoutDashboard },
  { label: 'Upload Job',   path: '/upload',      icon: Upload },
  { label: 'Fairness',     path: '/fairness',    icon: Scale },
  { label: 'AI Assistant', path: '/assistant',   icon: Bot },
  { label: 'Insights',     path: '/insights',    icon: BarChart3 },
  { label: 'Compare Jobs', path: '/compare',     icon: ArrowRightLeft },
  { label: 'Hidden Costs', path: '/hidden-costs', icon: Calculator },
  { label: 'Complaints',   path: '/complaints',  icon: FileText },
  { label: 'Safety',       path: '/safety',      icon: ShieldCheck },
  { label: 'Savings',      path: '/savings',     icon: PiggyBank },
  { label: 'Help Desk',    path: '/help',        icon: HelpCircle },
];

interface SidebarV2Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function SidebarContent({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { pathname } = useLocation();

  return (
    <div className="flex flex-col h-full">

      {/* ── Logo ── */}
      <div className={`flex items-center justify-between border-b border-surface-border ${collapsed ? 'px-3 py-5' : 'px-5 py-5'}`}>
        <WorkLensLogo size={collapsed ? 30 : 34} showText collapsed={collapsed} />
        <button
          onClick={onToggle}
          className="p-1.5 rounded-xl hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors flex-shrink-0 hidden lg:flex ml-1"
        >
          <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.22 }}>
            <ChevronLeft size={14} />
          </motion.div>
        </button>
      </div>

      {/* ── Nav ── */}
      <nav className={`flex-1 py-4 space-y-0.5 overflow-y-auto ${collapsed ? 'px-2' : 'px-3'}`}>
        {!collapsed && (
          <p className="text-[10px] font-bold text-ink-muted uppercase tracking-widest px-2 mb-3">
            Menu
          </p>
        )}
        {navItems.map(({ label, path, icon: Icon }) => {
          const active = path === '/' ? pathname === '/' : pathname.startsWith(path);
          return (
            <NavLink key={path} to={path} title={collapsed ? label : undefined}>
              <motion.div
                whileHover={{ x: collapsed ? 0 : 3 }}
                transition={{ duration: 0.12 }}
                className={`flex items-center gap-3 rounded-xl cursor-pointer transition-all duration-150 ${
                  collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
                }`}
                style={
                  active
                    ? {
                        background: `linear-gradient(135deg, ${NAVY} 0%, ${BLUE} 100%)`,
                        color: 'white',
                        boxShadow: '0 4px 12px rgba(46,91,255,0.25)',
                      }
                    : {}
                }
              >
                <Icon
                  size={16}
                  className={`flex-shrink-0 ${active ? '' : 'text-ink-secondary'}`}
                  style={active ? { color: 'white' } : {}}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.14 }}
                      className={`whitespace-nowrap overflow-hidden text-[13.5px] font-medium ${
                        active ? 'text-white' : 'text-ink-secondary'
                      }`}
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* Cyan right-arrow accent on active item */}
                {active && !collapsed && (
                  <motion.span
                    layoutId="nav-active-dot"
                    className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: CYAN }}
                  />
                )}
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      {/* ── Cyan accent stripe at bottom of nav area ── */}
      {!collapsed && (
        <div className="mx-3 mb-3 h-px rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${CYAN}40, transparent)` }} />
      )}

      {/* ── User footer ── */}
      <div className={`border-t border-surface-border py-4 ${collapsed ? 'px-2' : 'px-3'}`}>
        <div className={`flex items-center gap-3 p-2.5 rounded-2xl hover:bg-surface-muted transition-colors cursor-pointer ${collapsed ? 'justify-center' : ''}`}>
          <div className="relative flex-shrink-0">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-xs"
              style={{ background: `linear-gradient(135deg, ${NAVY}, ${BLUE})` }}
            >
              J
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white"
              style={{ background: '#10b981' }} />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.14 }}
                className="overflow-hidden min-w-0"
              >
                <p className="text-[13px] font-bold text-ink whitespace-nowrap">Demo</p>
                <p className="text-[11px] text-ink-muted whitespace-nowrap">Bengaluru, IN</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function SidebarV2({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarV2Props) {
  return (
    <>
      {/* Desktop */}
      <motion.aside
        animate={{ width: collapsed ? 64 : 232 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col h-screen bg-surface-card border-r border-surface-border sticky top-0 overflow-hidden flex-shrink-0 shadow-nav"
      >
        <SidebarContent collapsed={collapsed} onToggle={onToggle} />
      </motion.aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-ink/20 backdrop-blur-sm z-40 lg:hidden"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 top-0 h-full w-[232px] bg-surface-card border-r border-surface-border z-50 lg:hidden shadow-modal"
            >
              <button
                onClick={onMobileClose}
                className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-surface-muted text-ink-muted"
              >
                <X size={14} />
              </button>
              <SidebarContent collapsed={false} onToggle={onToggle} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
