import { createClient } from '@supabase/supabase-js'

/**
 * Anon client for the public verify pages. It has no table access at all —
 * everything goes through the `verify_by_token` / `verify_by_report` RPCs.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // NEXT_PUBLIC_* values are inlined into the bundle at build time, so a
  // missing one fails at the point of use with supabase-js's opaque
  // "supabaseUrl is required". Name the variable instead.
  if (!url || !key) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are missing. ' +
        'They are read when the site is BUILT, so they must be set in the ' +
        'build environment (Netlify: Site configuration → Environment variables), ' +
        'not only at runtime.'
    )
  }

  return createClient(url, key, { auth: { persistSession: false } })
}
