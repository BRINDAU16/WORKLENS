import { useEffect, useState, useSyncExternalStore } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { firebaseAuth } from './firebase';

/**
 * One place that answers "who is logged in?".
 * Demo mode is a flag in this browser only: it opens the sample data and never touches Firebase.
 */
const DEMO_KEY = 'worklens-demo';
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(fn => fn());
const isDemo = () => localStorage.getItem(DEMO_KEY) === '1';

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener('storage', fn); // log out in one tab, log out in all
  return () => { listeners.delete(fn); window.removeEventListener('storage', fn); };
}

export function startDemo() {
  localStorage.setItem(DEMO_KEY, '1');
  emit();
}

export async function logOut() {
  localStorage.removeItem(DEMO_KEY);
  if (firebaseAuth.currentUser) await signOut(firebaseAuth);
  emit();
}

export interface Account { name: string; detail: string; initial: string }

export function useSession(): { ready: boolean; demo: boolean; account: Account | null } {
  const demo = useSyncExternalStore(subscribe, isDemo);
  const [user, setUser] = useState<User | null | undefined>(firebaseAuth.currentUser ?? undefined);
  useEffect(() => onAuthStateChanged(firebaseAuth, setUser), []);

  if (user) {
    const name = user.displayName || user.email?.split('@')[0] || 'Your account';
    return { ready: true, demo: false, account: { name, detail: user.email ?? '', initial: name[0].toUpperCase() } };
  }
  if (demo) return { ready: true, demo, account: { name: 'Demo rider', detail: 'Sample data', initial: 'D' } };
  return { ready: user !== undefined, demo: false, account: null };
}
