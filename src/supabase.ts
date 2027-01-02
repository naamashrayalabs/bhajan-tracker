import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';

const env =
  (import.meta as unknown as { env?: Record<string, string | undefined> })
    .env ?? {};
const supabaseUrl = env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
/** Explicit release flag gating unverified cloud-sync UI & claims until enabled. */
export const isCloudSyncFeatureEnabled =
  isSupabaseConfigured && env.VITE_ENABLE_CLOUD_SYNC === 'true';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  : null;

export async function getCurrentUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) {
    return { error: new Error('Cloud sync is not configured in this build.') };
  }
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail(email: string, password: string) {
  if (!supabase) {
    return { error: new Error('Cloud sync is not configured in this build.') };
  }
  return supabase.auth.signUp({ email, password });
}

export async function resetPasswordForEmail(email: string) {
  if (!supabase) {
    return { error: new Error('Cloud sync is not configured in this build.') };
  }
  return supabase.auth.resetPasswordForEmail(email);
}

export async function signInWithGoogle() {
  if (!supabase) {
    return { error: new Error('Cloud sync is not configured in this build.') };
  }
  const redirectTo = Capacitor.isNativePlatform()
    ? 'com.naamashrayalabs.bhajantracker://login-callback'
    : typeof window !== 'undefined'
      ? window.location.origin
      : undefined;
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
    },
  });
}

export async function signOutCloud() {
  if (!supabase) return { error: null };
  return supabase.auth.signOut();
}

/**
 * Invoke the single-transaction cleanup RPC and sign out.
 * Note: Deleting the auth.users row itself requires a trusted server-side Edge Function.
 */
export async function deleteAccountDataAndSignOut(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (!supabase) {
    return { ok: false, error: 'Cloud sync is not configured in this build.' };
  }
  const { error } = await supabase.rpc('delete_my_cloud_data');
  if (error) {
    return { ok: false, error: error.message };
  }
  await supabase.auth.signOut();
  return { ok: true };
}
