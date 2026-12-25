import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { getLearnXProfile } from '../lib/data.js';
import { useAuth } from '../auth.jsx';
import { Brand, friendlyError, Spinner, ThemeToggle } from '../ui.jsx';

export function AuthPage({ role }) {
  const isAdmin = role === 'admin';
  const [signup, setSignup] = useState(false);
  const [recovery, setRecovery] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(() => localStorage.getItem('learnx-remember') !== 'false');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); setSignup(false); setError(''); setMessage('Choose a new password for your account.'); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (event) => {
    event.preventDefault(); setError(''); setMessage('');
    if (!isSupabaseConfigured) { setError('LearnX is ready for your Supabase project. Follow the setup steps in README.md, then add your project URL and anon key to .env.'); return; }
    setBusy(true);
    try {
      if (recovery) {
        if (form.password !== confirmPassword) throw new Error('Your passwords do not match.');
        const { error: passwordError } = await supabase.auth.updateUser({ password: form.password });
        if (passwordError) throw passwordError;
        setRecovery(false); setForm((current) => ({ ...current, password: '' })); setConfirmPassword('');
        setMessage('Your password has been updated. Sign in with your new password.');
        await supabase.auth.signOut();
      } else if (signup) {
        const { data, error: signupError } = await supabase.auth.signUp({ email: form.email.trim(), password: form.password, options: { data: { full_name: form.name.trim() }, emailRedirectTo: `${window.location.origin}/student/login` } });
        if (signupError) throw signupError;
        if (!data.session) setMessage('Check your inbox to verify your email, then come back to sign in.');
        else { await refreshProfile(); setMessage('Your student account is ready.'); navigate('/student'); }
      } else {
        localStorage.setItem('learnx-remember', remember ? 'true' : 'false');
        const { data, error: loginError } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
        if (loginError) throw loginError;
        const profile = await getLearnXProfile(data.user);
        if (profile?.role !== role) { await supabase.auth.signOut(); throw new Error(isAdmin ? 'This account does not have administrator access.' : 'This account is not enabled as a student.'); }
        if (!isAdmin && !profile.active) {
          await supabase.auth.signOut();
          throw new Error('Student access for this account is currently paused. Contact the LearnX team.');
        }
        await refreshProfile(); navigate(isAdmin ? '/admin' : '/student');
      }
    } catch (submitError) { setError(friendlyError(submitError)); }
    finally { setBusy(false); }
  };

  const resetPassword = async () => {
    setError(''); setMessage('');
    if (!form.email.trim()) { setError('Enter your email address first, then choose forgot password.'); return; }
    if (!isSupabaseConfigured) { setError('Add your Supabase project settings to .env before requesting a reset.'); return; }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: `${window.location.origin}/${role}/login` });
    setBusy(false);
    if (resetError) setError(friendlyError(resetError)); else setMessage('If an account uses that email, password reset instructions are on the way.');
  };

  return <main className={`auth-page ${isAdmin ? 'auth-admin' : ''}`}><div className="auth-aside"><Brand light /><div className="auth-aside-copy"><span className="eyebrow eyebrow-light">{isAdmin ? 'LEARNX ADMINISTRATION' : 'A PLACE TO LEARN WELL'}</span><h1>{isAdmin ? <>A better way to<br /><em>share knowledge.</em></> : <>Your next idea<br />is <em>waiting.</em></>}</h1><p>{isAdmin ? 'Manage the LearnX library with care. Curate resources and help students find their next step.' : 'A thoughtful library of learning materials, organised for the way you study.'}</p><div className="auth-assurance"><span><ShieldCheck size={16} /></span><span>{isAdmin ? 'Protected administrator access' : 'Private student learning space'}</span></div></div><div className="auth-aside-footer"><Sparkles size={15} /> Learn Smarter. Grow Further.</div><div className="auth-orb auth-orb-one" /><div className="auth-orb auth-orb-two" /></div>
    <section className="auth-main"><div className="auth-theme-control"><ThemeToggle compact /></div><div className="auth-mobile-brand"><Brand /></div><div className="auth-card"><Link to="/" className="back-home"><ArrowLeft size={15} /> Back to LearnX</Link><span className="auth-kicker">{recovery ? 'PASSWORD RECOVERY' : isAdmin ? 'ADMINISTRATOR ACCESS' : signup ? 'JOIN LEARNX' : 'WELCOME BACK'}</span><h2>{recovery ? 'Choose a new password' : isAdmin ? 'Sign in to your admin space' : signup ? 'Create your student account' : 'Good to see you again.'}</h2><p className="auth-subtitle">{recovery ? 'Use at least six characters, then sign in with it.' : isAdmin ? 'Use your authorised LearnX administrator account.' : signup ? 'Your learning space is just a few details away.' : 'Sign in to continue your learning journey.'}</p>
      {!isSupabaseConfigured && <div className="setup-notice"><LockKeyhole size={17} /><span><b>Connect your LearnX backend</b><small>Add your Supabase URL and publishable key to <code>.env</code>. Setup guide: README.md</small></span></div>}
      {error && <div className="form-alert form-alert-error" role="alert">{error}</div>}{message && <div className="form-alert form-alert-success" role="status">{message}</div>}
      <form onSubmit={submit} className="auth-form">{signup && <label className="field-label">Full name<span className="input-wrap"><UserRound size={17} /><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required placeholder="Your name" /></span></label>}{!recovery && <label className="field-label">{isAdmin ? 'Admin email' : 'Email address'}<span className="input-wrap"><Mail size={17} /><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required placeholder="you@example.com" /></span></label>}<label className="field-label">{recovery ? 'New password' : 'Password'}<span className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete={signup || recovery ? 'new-password' : 'current-password'} minLength={6} required placeholder="At least 6 characters" /><button className="input-action" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((v) => !v)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>{recovery && <label className="field-label">Confirm new password<span className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={6} required placeholder="Enter it once more" /></span></label>}
        {!signup && !recovery && <div className="auth-options">{!isAdmin && <label className="check-label"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /><span>Keep me signed in</span></label>}<button type="button" className="text-button" onClick={resetPassword}>Forgot password?</button></div>}
        <button type="submit" className="button button-primary auth-submit" disabled={busy}>{busy ? <><Spinner /> Working…</> : <>{recovery ? 'Update password' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></>}</button>
      </form>
      {!isAdmin && !recovery && <p className="auth-switch">{signup ? 'Already have an account?' : 'New to LearnX?'} <button className="text-button" onClick={() => { setSignup((v) => !v); setError(''); setMessage(''); }}>{signup ? 'Sign in' : 'Create a student account'}</button></p>}
      {isAdmin && !recovery && <div className="admin-login-note"><LockKeyhole size={15} /> Administrator accounts are created by the LearnX team.</div>}
      {!recovery && <div className="auth-alt"><span />{isAdmin ? <Link to="/student/login">Go to student sign in</Link> : <Link to="/admin/login">Administrator sign in</Link>}<span /></div>}
    </div><p className="auth-legal">By continuing, you agree to LearnX’s <a href="mailto:hello@learnx.example?subject=Terms%20of%20Use">Terms</a> and <a href="mailto:privacy@learnx.example?subject=Privacy%20Policy">Privacy Policy</a>.</p></section>
  </main>;
}
