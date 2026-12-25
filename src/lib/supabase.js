import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

const sessionStorageAdapter = {
  async getItem(key) { return sessionStorage.getItem(key) ?? localStorage.getItem(key); },
  async setItem(key, value) {
    const persistent = localStorage.getItem('learnx-remember') !== 'false';
    const target = persistent ? localStorage : sessionStorage;
    const other = persistent ? sessionStorage : localStorage;
    target.setItem(key, value);
    other.removeItem(key);
  },
  async removeItem(key) { localStorage.removeItem(key); sessionStorage.removeItem(key); },
};

export const isSupabaseConfigured = Boolean(url && publicKey);
export const supabase = isSupabaseConfigured
  ? createClient(url, publicKey, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, storage: sessionStorageAdapter },
    })
  : null;

export function requireSupabase() {
  if (!supabase) throw new Error('Connect a Supabase project in your .env file to use LearnX accounts and materials.');
  return supabase;
}
