import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import SidebarV2 from './SidebarV2';
import TopbarV2 from './TopbarV2';
import MobileTabs from './MobileTabs';
import AlertToast from '../components/AlertToast';
import { useSidebar } from '../hooks';

export default function AppLayoutV2() {
  const { collapsed, toggle, mobileOpen, setMobileOpen } = useSidebar();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const main = useRef<HTMLElement>(null);

  useEffect(() => { main.current?.scrollTo(0, 0); }, [pathname]);

  // A tapped device alert opens its page in the tab that is already open.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.data?.type === 'worklens-open') navigate(e.data.path); };
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage);
  }, [navigate]);

  return (
    <div className="h-dvh flex bg-surface">
      <SidebarV2
        collapsed={collapsed}
        onToggle={toggle}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopbarV2 />
        <main ref={main} className="relative flex-1 overflow-y-auto overflow-x-hidden"><Outlet /></main>
        <AlertToast />
        <MobileTabs onMenuClick={() => setMobileOpen(true)} />
      </div>
    </div>
  );
}
