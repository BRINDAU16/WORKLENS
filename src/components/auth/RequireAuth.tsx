import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth } from '../../services/firebase';

export default function RequireAuth() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const location = useLocation();

  useEffect(() => onAuthStateChanged(firebaseAuth, (user) => {
    setSignedIn(Boolean(user));
    setReady(true);
  }), []);

  if (!ready) return <div className="min-h-screen bg-surface flex items-center justify-center"><div className="w-9 h-9 rounded-2xl bg-brand-gradient animate-pulse" /></div>;
  return signedIn ? <Outlet /> : <Navigate to="/signin" replace state={{ from: location.pathname }} />;
}
