import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Upload, Scale, Bot, BarChart3,
  FileText, ShieldCheck, PiggyBank, Calculator, HelpCircle, ArrowRightLeft, ChevronLeft, X, Zap,
} from 'lucide-react';

const navItems = [
  { label: "Today's Lens", path: '/',           icon: LayoutDashboard },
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

interface SidebarProps {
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
      <div className={`flex items-center justify-between px-4 py-5 border-b border-surface-border ${collapsed ? 'px-3' : ''}`}>
        <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
          {/* Gradient logo mark */}
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
            style={{ background: 'linear-gradient(135deg, #1F2C8B 0%, #2E5BFF 100%)' }}>
            <Zap size={15} className="text-white" strokeWidth={2.5} />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <span className="font-bold text-ink text-[15px] tracking-tight whitespace-nowrap">
                  Work<span style={{ color: '#2E5BFF' }}>Lens</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors flex-shrink-0 hidden lg:flex"
        >
          <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronLeft size={15} />
          </motion.div>
        </button>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-2.5 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ label, path, icon: Icon }) => {
          const active = path === '/' ? pathname === '/' : pathname.startsWith(path);
          return (
            <NavLink key={path} to={path} title={collapsed ? label : undefined}>
              <div className={active ? 'nav-item-active' : 'nav-item'}>
                <Icon size={17} className="flex-shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.14 }}
                      className="whitespace-nowrap overflow-hidden text-[13.5px]"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* Active indicator dot */}
                {active && !collapsed && (
                  <motion.span
                    layoutId="nav-dot"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0"
                  />
                )}
              </div>
            </NavLink>
          );
        })}
      </nav>

      {/* ── User footer ── */}
      <div className="px-2.5 py-4 border-t border-surface-border">
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-raised ${collapsed ? 'justify-center px-2' : ''}`}>
          {/* Avatar with gradient ring */}
          <div className="relative flex-shrink-0">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, #1F2C8B, #2E5BFF)' }}>
              R
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-success rounded-full border-2 border-surface-card" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.14 }}
                className="overflow-hidden min-w-0"
              >
                <p className="text-[12.5px] font-semibold text-ink whitespace-nowrap">Demo User</p>
                <p className="text-[11px] text-ink-muted whitespace-nowrap">Bengaluru · Active</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  return (
    <>
      {/* Desktop */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 236 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
              className="fixed inset-0 bg-ink/30 backdrop-blur-sm z-40 lg:hidden"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 top-0 h-full w-[236px] bg-surface-card border-r border-surface-border z-50 lg:hidden shadow-modal"
            >
              <button
                onClick={onMobileClose}
                className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-surface-muted text-ink-muted"
              >
                <X size={15} />
              </button>
              <SidebarContent collapsed={false} onToggle={onToggle} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
