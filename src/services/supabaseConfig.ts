/**
 * Modular Supabase integration configuration boundary.
 * No secret keys are stored or exposed in client code.
 *
 * When connecting a live Supabase backend:
 * 1. Install @supabase/supabase-js
 * 2. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
 * 3. Swap the local repository implementations inside /src/services/*
 */

export interface SupabaseEnvConfig {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
}

export function getSupabaseConfig(): SupabaseEnvConfig {
  const url = import.meta.env.VITE_SUPABASE_URL ?? null;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? null;

  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

/**
 * Planned relational table names for Supabase migration.
 */
export const SUPABASE_TABLES = {
  profiles: 'profiles',
  designers: 'designers',
  portfolioItems: 'portfolio_items',
  favorites: 'favorite_designers',
  consultations: 'consultations',
  threads: 'chat_threads',
  messages: 'chat_messages',
  lookboards: 'lookboards',
  modificationRequests: 'lookboard_modifications',
  storageBucket: 'styleconnect-media',
} as const;
