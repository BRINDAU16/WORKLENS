import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2, Mail } from 'lucide-react';
import { startDemo, useSession } from '../services/session';
import { firebaseAuth } from '../services/firebase';
import WorkLensLogo from '../components/WorkLensLogo';

type Mode = 'signin' | 'signup';

const authErrorMessage = (error: unknown) => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code.includes('invalid-credential')) return 'Incorrect email or password.';
  if (code.includes('email-already-in-use')) return 'An account already exists with this email.';
  if (code.includes('weak-password')) return 'Use a password with at least 6 characters.';
  if (code.includes('popup-closed')) return 'The Google window was closed before it finished.';
  if (code.includes('network-request-failed')) return 'You seem to be offline. Check your connection, or use the demo.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a few minutes, then try again.';
  if (code.includes('unauthorized-domain') || code.includes('operation-not-allowed')) return 'This way of logging in isn’t set up for this site yet. Use the demo instead.';
  if (code.includes('popup-blocked')) return 'Your browser blocked the Google window. Allow pop-ups, then try again.';
  return 'We couldn’t complete that request. Please try again.';
};

export default function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const destination = (location.state as { from?: string } | null)?.from ?? '/';

  const { account } = useSession();

  useEffect(() => {
    if (account) navigate(destination, { replace: true });
  }, [account, destination, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage(''); setLoading(true);
    try {
      if (mode === 'signin') await signInWithEmailAndPassword(firebaseAuth, email, password);
      else await createUserWithEmailAndPassword(firebaseAuth, email, password);
    } catch (authError) { setError(authErrorMessage(authError)); } finally { setLoading(false); }
  };

  const signInWithGoogle = async () => {
    setError(''); setLoading(true);
    try { await signInWithPopup(firebaseAuth, new GoogleAuthProvider()); } catch (authError) { setError(authErrorMessage(authError)); } finally { setLoading(false); }
  };

  const resetPassword = async () => {
    if (!email) { setError('Enter your email address first, then try again.'); return; }
    setError(''); setLoading(true);
    try { await sendPasswordResetEmail(firebaseAuth, email); setMessage('Password reset email sent. Check your inbox.'); } catch (authError) { setError(authErrorMessage(authError)); } finally { setLoading(false); }
  };

  return <main className="min-h-dvh grid lg:grid-cols-2 bg-surface">
      <section className="bg-brand-600 text-white px-6 py-8 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
        <div className="self-start bg-white rounded-xl px-4 py-3"><WorkLensLogo size={36} /></div>
        <div>
          <h1 className="font-extrabold text-[40px] sm:text-[56px] lg:text-[72px] leading-[.98] max-w-[11ch]">Know what your work is worth</h1>
          <p className="mt-4 text-[17px] leading-relaxed max-w-[44ch]">Check every trip against a fair rate, see what you keep after fuel, and claim what you’re owed.</p>
        </div>
        <div className="hidden lg:block max-w-md" role="img" aria-label="Example trip: fair rate 95 rupees, paid 72 rupees, 23 rupees missing">
          <div className="flex h-16 font-display font-bold text-2xl"><span className="bg-white text-brand-700 flex items-center px-4" style={{ width: '75.8%' }}>Paid ₹72</span><span className="bg-danger-bright text-ink flex items-center justify-center flex-1">₹23 short</span></div>
          <p className="mt-2 text-sm">Example trip with a fair rate of ₹95</p>
        </div>
      </section>
      <section className="px-6 py-10 sm:p-10 flex items-center justify-center"><div className="w-full max-w-[400px]">
        <h2 className="text-[34px] leading-tight font-extrabold text-ink">{mode === 'signin' ? 'Log in' : 'Create your account'}</h2>
        <button type="button" onClick={startDemo} className="btn-primary w-full mt-6 min-h-[52px] text-base">Try the demo <ArrowRight size={18} /></button>
        <p className="mt-2 text-sm text-ink-muted">Opens straight away with sample trips. No account needed.</p>
        <div className="mt-6 flex items-center gap-3"><span className="h-px flex-1 bg-surface-border" /><span className="text-sm text-ink-muted">or use your account</span><span className="h-px flex-1 bg-surface-border" /></div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block"><span className="mb-1.5 block text-sm font-semibold text-ink-secondary">Email address</span><div className="relative"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="input pl-10" placeholder="you@example.com" autoComplete="email" /></div></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold text-ink-secondary">Password</span><div className="relative"><KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} className="input pl-10 pr-10" placeholder="At least 6 characters" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-1 top-1/2 -translate-y-1/2 p-2.5 text-ink-muted hover:text-ink">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {mode === 'signin' && <button type="button" onClick={resetPassword} disabled={loading} className="block ml-auto text-sm font-semibold text-brand-600 hover:text-brand-700">Forgot password?</button>}
          {error && <p className="rounded-xl border border-danger-muted bg-danger-light px-3 py-2.5 text-sm font-medium text-danger-dark">{error}</p>}{message && <p className="rounded-xl border border-success-muted bg-success-light px-3 py-2.5 text-sm font-medium text-success-dark">{message}</p>}
          <button type="submit" disabled={loading} className="btn-secondary w-full py-3 disabled:opacity-60">{loading ? <Loader2 size={16} className="animate-spin" /> : <>{mode === 'signin' ? 'Log in' : 'Create account'} <ArrowRight size={16} /></>}</button>
        </form>
        <div className="h-3" />
        <button type="button" onClick={signInWithGoogle} disabled={loading} className="btn-secondary w-full py-3 disabled:opacity-60"><span className="text-base font-bold text-[#4285F4]">G</span> Continue with Google</button>
        <p className="mt-6 text-center text-sm text-ink-muted">{mode === 'signin' ? 'New to WorkLens?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMessage(''); }} className="font-bold text-brand-600 hover:text-brand-700">{mode === 'signin' ? 'Create an account' : 'Log in'}</button></p>
      </div></section>
  </main>;
}
