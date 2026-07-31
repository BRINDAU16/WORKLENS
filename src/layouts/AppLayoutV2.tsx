import { Outlet } from 'react-router-dom';
import SidebarV2 from './SidebarV2';
import TopbarV2 from './TopbarV2';
import { useSidebar } from '../hooks';

export default function AppLayoutV2() {
  const { collapsed, toggle, mobileOpen, setMobileOpen } = useSidebar();

  return (
    /*
     * WorkLens outer shell — inspired by Dropify:
     * – Cool blue-grey outer background (matching logo palette)
     * – App lives inside one large rounded-3xl card with shadow
     * – Top accent stripe mirrors the cyan stripe on the logo
     */
    <div className="min-h-screen p-3 lg:p-5 flex items-stretch" style={{ background: '#D6E0F5' }}>
      <div className="flex-1 flex flex-col rounded-3xl overflow-hidden shadow-modal min-h-0 bg-surface-card">

        {/* ── Logo-matching accent stripe across the very top ── */}
        <div
          className="h-[3px] flex-shrink-0 w-full"
          style={{ background: 'linear-gradient(90deg, #1F2C8B 0%, #2E5BFF 55%, #26B8FF 100%)' }}
        />

        {/* ── Main shell: sidebar + content ── */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <SidebarV2
            collapsed={collapsed}
            onToggle={toggle}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden" style={{ background: '#F4F7FC' }}>
            <TopbarV2 onMenuClick={() => setMobileOpen(true)} />
            <main className="flex-1 overflow-y-auto">
              <Outlet />
            </main>
          </div>
        </div>

      </div>
    </div>
  );
}
