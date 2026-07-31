import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2, Mail, Sparkles } from 'lucide-react';
import { firebaseAuth } from '../services/firebase';
import WorkLensLogo from '../components/WorkLensLogo';

type Mode = 'signin' | 'signup';

const authErrorMessage = (error: unknown) => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code.includes('invalid-credential')) return 'Incorrect email or password.';
  if (code.includes('email-already-in-use')) return 'An account already exists with this email.';
  if (code.includes('weak-password')) return 'Use a password with at least 6 characters.';
  if (code.includes('popup-closed')) return 'Google sign-in was closed before it finished.';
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

  useEffect(() => onAuthStateChanged(firebaseAuth, (user) => {
    if (user) navigate(destination, { replace: true });
  }), [destination, navigate]);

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

  return <main className="min-h-screen bg-[#D6E0F5] px-4 py-8 sm:p-8 flex items-center justify-center" style={{ backgroundImage: 'radial-gradient(circle at 15% 15%, rgba(38,184,255,.24), transparent 27rem), radial-gradient(circle at 85% 80%, rgba(46,91,255,.2), transparent 30rem)' }}>
    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/70 bg-white shadow-modal lg:grid-cols-[1.08fr_.92fr]">
      <section className="hidden lg:flex relative overflow-hidden bg-brand-gradient p-10 text-white flex-col justify-between">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/30 blur-3xl" />
        <WorkLensLogo size={42} textColor="#ffffff" />
        <div className="relative"><div className="mb-5 inline-flex rounded-2xl bg-white/15 p-3 backdrop-blur-sm"><Sparkles size={24} /></div><h1 className="max-w-sm text-4xl font-extrabold leading-tight tracking-tight">See beyond every gig.</h1><p className="mt-4 max-w-sm text-sm leading-relaxed text-blue-100">Track your actual earnings, spot unfair fares, and make sharper decisions on every delivery.</p></div>
        <p className="relative text-xs font-medium text-blue-100">WORKLENS · Bengaluru gig intelligence</p>
      </section>
      <section className="p-7 sm:p-10">
        <div className="lg:hidden mb-8"><WorkLensLogo size={34} /></div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-600">Welcome to WorkLens</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{mode === 'signin' ? 'Sign in to your account' : 'Create your account'}</h2><p className="mt-2 text-sm text-ink-muted">{mode === 'signin' ? 'Continue building a clearer view of your earnings.' : 'Start making every gig decision count.'}</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-ink-secondary">Email address</span><div className="relative"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="input pl-10" placeholder="you@example.com" autoComplete="email" /></div></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-ink-secondary">Password</span><div className="relative"><KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} className="input pl-10 pr-10" placeholder="At least 6 characters" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {mode === 'signin' && <button type="button" onClick={resetPassword} disabled={loading} className="block ml-auto text-xs font-semibold text-brand-600 hover:text-brand-700">Forgot password?</button>}
          {error && <p className="rounded-xl border border-danger-muted bg-danger-light px-3 py-2.5 text-xs font-medium text-danger-dark">{error}</p>}{message && <p className="rounded-xl border border-success-muted bg-success-light px-3 py-2.5 text-xs font-medium text-success-dark">{message}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 disabled:opacity-60">{loading ? <Loader2 size={16} className="animate-spin" /> : <>{mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></>}</button>
        </form>
        <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-surface-border" /><span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">or</span><span className="h-px flex-1 bg-surface-border" /></div>
        <button type="button" onClick={signInWithGoogle} disabled={loading} className="btn-secondary w-full py-3 disabled:opacity-60"><span className="text-base font-bold text-[#4285F4]">G</span> Continue with Google</button>
        <p className="mt-6 text-center text-xs text-ink-muted">{mode === 'signin' ? 'New to WorkLens?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMessage(''); }} className="font-bold text-brand-600 hover:text-brand-700">{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p>
      </section>
    </div>
  </main>;
}
