import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bell, CheckCircle2, GraduationCap, Moon, Sun, X } from 'lucide-react';

const ToastContext = createContext(null);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, kind = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setItems((current) => [...current, { id, message, kind }]);
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4200);
  }, []);
  return <ToastContext.Provider value={toast}>{children}<div className="toast-stack" aria-live="polite">{items.map((item) => <div className={`toast toast-${item.kind}`} key={item.id}>{item.kind === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}<span>{item.message}</span><button aria-label="Dismiss notification" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}><X size={15} /></button></div>)}</div></ToastContext.Provider>;
}
export function useToast() { return useContext(ToastContext) || (() => {}); }

export function Brand({ light = false, compact = false }) {
  return <Link className={`brand ${light ? 'brand-light' : ''} ${compact ? 'brand-compact' : ''}`} to="/" aria-label="LearnX home"><span className="brand-mark"><GraduationCap size={compact ? 19 : 22} strokeWidth={2.2} /></span><span className="brand-word">learn<span>x</span></span></Link>;
}

export function ThemeToggle({ compact = false }) {
  const [dark, setDark] = useState(() => localStorage.getItem('learnx-theme') === 'dark');
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('learnx-theme', dark ? 'dark' : 'light'); }, [dark]);
  return <button className={`theme-toggle ${compact ? 'theme-toggle-compact' : ''}`} onClick={() => setDark((value) => !value)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>{dark ? <Sun size={17} /> : <Moon size={17} />}{!compact && <span>{dark ? 'Light' : 'Dark'} mode</span>}</button>;
}

export function NotificationControl({ admin = false }) {
  const [open, setOpen] = useState(false);
  return <div className="notification-control"><button className="topbar-icon" aria-label={admin ? 'Admin notifications' : 'Student notifications'} aria-expanded={open} onClick={() => setOpen((value) => !value)}><Bell size={18} /></button>{open && <div className="notification-popover"><span className="eyebrow">{admin ? 'ADMIN UPDATES' : 'YOUR UPDATES'}</span><b>{admin ? 'All caught up.' : 'No new notifications.'}</b><p>{admin ? 'New uploads and account activity will appear here.' : 'Recently published notes appear in your dashboard library.'}</p></div>}</div>;
}

export function Spinner({ label = 'Please wait…' }) { return <span className="inline-spinner" aria-label={label} />; }
export function friendlyError(error) {
  const message = error?.message || 'Something went wrong. Please try again.';
  if (/Invalid login credentials/i.test(message)) return 'That email or password does not match an account.';
  if (/Email not confirmed/i.test(message)) return 'Please verify your email before signing in.';
  if (/User already registered/i.test(message)) return 'An account already exists for this email. Try signing in.';
  return message;
}
export const formatBytes = (bytes = 0) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
export const formatDate = (date) => date ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date)) : '—';
