/**
 * @file supabase.ts — Supabase client initialization.
 *
 * Creates a singleton Supabase client from environment variables.
 * Exports `isSupabaseConfigured` so other modules can gracefully
 * skip DB calls when running without Supabase (local/mock mode).
 * Uses placeholder values when env vars are missing to avoid
 * initialization errors — all db.ts functions guard with the flag.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

/** Whether Supabase is configured (both env vars present and non-empty). */
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey)

/**
 * Supabase client instance.
 * Check `isSupabaseConfigured` before making any queries.
 * Placeholder URL/key used when not configured to prevent init crash.
 */
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)
