import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type {
  NormalizedAuditResult,
} from '../../cqi/types'
import { normalizeDomain } from '../../utils/validation'

let supabase: SupabaseClient | null = null
let supabaseAvailable = true // Tracks runtime availability (resets on success)

function getSupabaseClient(): SupabaseClient | null {
  if (supabase) return supabase

  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    console.warn('[Supabase Client] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing. Database persistence is disabled, falling back to local in-memory cache.')
    return null
  }

  try {
    supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
      global: {
        fetch: (url, options) => {
          return fetch(url, {
            ...options,
            cache: 'no-store',
          })
        }
      }
    })
    console.log('[Supabase Client] Initialized Supabase client successfully with fetch caching disabled.')
    return supabase
  } catch (initErr) {
    console.error('[Supabase Client] Failed to initialize Supabase client lazily:', initErr)
    return null
  }
}

interface AuditRow {
  id?: string
  domain: string
  shopify_url: string
  result: unknown
  competitor_benchmark?: unknown
  cqi_label?: unknown
  cache_expires_at?: string | null
  created_at?: string | null
  updated_at?: string | null
}

// ---------------------------------------------------------------------------
// In-memory fallback cache
// ---------------------------------------------------------------------------
const localCache = new Map<string, { result: NormalizedAuditResult; expiresAt: number }>()

const CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

function getFromLocalCache(domain: string): NormalizedAuditResult | null {
  const entry = localCache.get(domain)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localCache.delete(domain)
    return null
  }
  return entry.result
}

function saveToLocalCache(domain: string, result: NormalizedAuditResult): void {
  localCache.set(domain, { result, expiresAt: Date.now() + CACHE_TTL_MS })
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Retrieve a cached audit result for a domain.
 * Reads from Supabase if available, falls back to in-memory cache.
 * Returns null when no valid (non-expired) cache entry exists.
 */
export async function getAuditFromCache(domain: string): Promise<NormalizedAuditResult | null> {
  const normalized = normalizeDomain(domain)
  const client = getSupabaseClient()

  if (!client || !supabaseAvailable) {
    console.warn('[Supabase Client] Not available. Reading from memory cache.')
    return getFromLocalCache(normalized)
  }

  try {
    const { data, error } = await client
      .from('cqi_diagnostic_audits')
      .select('*')
      .eq('domain', normalized)
      .maybeSingle()

    if (error) {
      console.error('[Supabase Client] Error reading from cache:', error.message, error.code)
      supabaseAvailable = false
      // Fallback to in-memory
      return getFromLocalCache(normalized)
    }

    if (!data) {
      console.log('[Supabase Client] Cache miss in Supabase for:', normalized, 'Checking in-memory cache...')
      return getFromLocalCache(normalized)
    }

    const row = data as AuditRow

    // Check expiration
    if (row.cache_expires_at && new Date(row.cache_expires_at).getTime() < Date.now()) {
      console.log('[Supabase Client] Cache expired for:', normalized)
      return null
    }

    // Mark Supabase as healthy
    supabaseAvailable = true

    return mapRowToNormalizedResult(row)
  } catch (err) {
    console.error('[Supabase Client] Reading from cache failed:', err)
    supabaseAvailable = false
    return getFromLocalCache(normalized)
  }
}

/**
 * Save an audit result to both Supabase and the in-memory cache.
 * Uses upsert with `onConflict: 'domain'` (UNIQUE constraint exists on the table).
 * If Supabase fails, the result is still saved in-memory so the
 * /api/report endpoint can return it during the same server session.
 */
export async function saveAuditResult(
  domain: string,
  result: NormalizedAuditResult
): Promise<void> {
  const normalized = normalizeDomain(domain)

  // Always save to in-memory cache so /api/report works even if Supabase is down
  saveToLocalCache(normalized, result)

  const client = getSupabaseClient()
  if (!client || !supabaseAvailable) {
    console.warn('[Supabase Client] Not available. Result saved to memory cache only.')
    return
  }

  try {
    const row = mapResultToRow(normalized, result)

    const { error } = await client
      .from('cqi_diagnostic_audits')
      .upsert(
        { ...row, updated_at: new Date().toISOString() },
        { onConflict: 'domain' }
      )

    if (error) {
      console.error('[Supabase Client] Upsert failed:', error.message, error.code)
      supabaseAvailable = false
    } else {
      console.log('[Supabase Client] Upserted cached audit for:', normalized)
      supabaseAvailable = true
    }
  } catch (err) {
    console.error('[Supabase Client] Writing to cache failed:', err)
    supabaseAvailable = false
    // Result is already in localCache, so report endpoint will still work
  }
}

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

function mapRowToNormalizedResult(row: AuditRow): NormalizedAuditResult {
  return row.result as NormalizedAuditResult
}

function mapResultToRow(domain: string, result: NormalizedAuditResult): AuditRow {
  const cacheExpiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString()

  return {
    domain,
    shopify_url: domain,
    result,
    competitor_benchmark: result.modules.competitorBenchmark || null,
    cqi_label: { grade: result.cqi.grade, label: result.cqi.label },
    cache_expires_at: cacheExpiresAt,
  }
}
