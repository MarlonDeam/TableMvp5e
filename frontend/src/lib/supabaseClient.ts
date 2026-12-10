import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { apiFetch } from './api';

let cachedClient: SupabaseClient | null = null;
let initPromise: Promise<SupabaseClient | null> | null = null;

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    let url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
    let anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

    if (!url || !anonKey) {
      try {
        const cfg = await apiFetch<{ supabaseUrl: string; supabaseAnonKey: string }>(
          '/auth/config'
        );
        url = cfg.supabaseUrl;
        anonKey = cfg.supabaseAnonKey;
      } catch {
        return null;
      }
    }

    if (!url || !anonKey) return null;

    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    return cachedClient;
  })();

  return initPromise;
}
