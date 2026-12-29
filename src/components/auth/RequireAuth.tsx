import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../../services/session';

export default function RequireAuth() {
  const { ready, account } = useSession();
  const location = useLocation();
  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center" role="status" aria-label="Loading">
        <div className="w-9 h-9 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" />
      </div>
    );
  }
  return account ? <Outlet /> : <Navigate to="/signin" replace state={{ from: location.pathname }} />;
}
