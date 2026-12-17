import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const GAS_URL_KEY = 'gas_url'
const GAS_EXEC_PATH_RE = /^\/macros\/(?:u\/\d+\/)?s\/[A-Za-z0-9_-]+\/exec$/
const TEST_TIMEOUT_MS = 25_000

export type GasUrlSource = 'database' | 'env' | 'none'

export interface ResolvedGasConfig {
  gasUrl: string | null
  source: GasUrlSource
  updatedAt: string | null
  envFallbackConfigured: boolean
  databaseStorageReady: boolean
}

export interface GasConnectionTestResult {
  latencyMs: number
  sampleCount: number
}

function getServiceClient(): SupabaseClient | null {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return null

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * Validasi ketat URL Web App Google Apps Script untuk mencegah SSRF.
 * Hanya mengizinkan `https://script.google.com/macros/s/.../exec`.
 */
export function validateGasWebAppUrl(
  rawUrl: string,
): { ok: true; normalizedUrl: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { ok: false, error: 'URL Google Apps Script wajib diisi.' }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, error: 'Format URL tidak valid.' }
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'script.google.com') {
    return {
      ok: false,
      error: 'URL harus menggunakan domain resmi https://script.google.com.',
    }
  }

  if (!GAS_EXEC_PATH_RE.test(parsed.pathname)) {
    return {
      ok: false,
      error: 'URL harus berupa link deployment Web App berakhiran /exec (contoh: https://script.google.com/macros/s/.../exec).',
    }
  }

  return { ok: true, normalizedUrl: `https://script.google.com${parsed.pathname}` }
}

function getEnvFallbackUrl(): string | null {
  const raw = process.env.GOOGLE_APPS_SCRIPT_URL?.trim()
  return raw || null
}

/**
 * Menyusun URL permintaan ke Web App Google Apps Script secara aman.
 * Menyertakan parameter `token` dari env server-side `GAS_API_SECRET`
 * apabila telah dikonfigurasi (tidak pernah dikirim ke browser).
 */
export function buildGasResourceUrl(
  gasUrl: string,
  resource: string,
  extraParams?: Record<string, string>,
): string {
  const url = new URL(gasUrl)
  url.searchParams.set('resource', resource)
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      url.searchParams.set(k, v)
    }
  }
  const secret = process.env.GAS_API_SECRET?.trim()
  if (secret) {
    url.searchParams.set('token', secret)
  }
  return url.toString()
}

/**
 * Mengambil URL GAS aktif dari tabel `public.app_settings` di Supabase.
 * Jika tabel belum tersedia/kosong, fallback otomatis ke `GOOGLE_APPS_SCRIPT_URL`.
 */
export async function resolveGasConfig(): Promise<ResolvedGasConfig> {
  const envUrl = getEnvFallbackUrl()
  const client = getServiceClient()

  if (!client) {
    return {
      gasUrl: envUrl,
      source: envUrl ? 'env' : 'none',
      updatedAt: null,
      envFallbackConfigured: Boolean(envUrl),
      databaseStorageReady: false,
    }
  }

  try {
    const { data, error } = await client
      .from('app_settings')
      .select('value, updated_at')
      .eq('key', GAS_URL_KEY)
      .maybeSingle()

    if (error) {
      console.warn('[apiConfig] Gagal membaca app_settings, menggunakan fallback env:', error.message)
      return {
        gasUrl: envUrl,
        source: envUrl ? 'env' : 'none',
        updatedAt: null,
        envFallbackConfigured: Boolean(envUrl),
        databaseStorageReady: false,
      }
    }

    if (data?.value) {
      const check = validateGasWebAppUrl(String(data.value))
      if (check.ok) {
        return {
          gasUrl: check.normalizedUrl,
          source: 'database',
          updatedAt: data.updated_at ? String(data.updated_at) : null,
          envFallbackConfigured: Boolean(envUrl),
          databaseStorageReady: true,
        }
      }
    }

    return {
      gasUrl: envUrl,
      source: envUrl ? 'env' : 'none',
      updatedAt: null,
      envFallbackConfigured: Boolean(envUrl),
      databaseStorageReady: true,
    }
  } catch (err: unknown) {
    console.warn(
      '[apiConfig] Exception saat membaca app_settings:',
      err instanceof Error ? err.message : 'unknown',
    )
    return {
      gasUrl: envUrl,
      source: envUrl ? 'env' : 'none',
      updatedAt: null,
      envFallbackConfigured: Boolean(envUrl),
      databaseStorageReady: false,
    }
  }
}

export async function saveGasUrlConfig(
  rawUrl: string,
  userId: string,
): Promise<{ ok: true; config: ResolvedGasConfig } | { ok: false; status: number; error: string }> {
  const checked = validateGasWebAppUrl(rawUrl)
  if (!checked.ok) {
    return { ok: false, status: 400, error: checked.error }
  }

  const client = getServiceClient()
  if (!client) {
    return {
      ok: false,
      status: 503,
      error: 'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi pada server.',
    }
  }

  const now = new Date().toISOString()
  const { error } = await client.from('app_settings').upsert(
    {
      key: GAS_URL_KEY,
      value: checked.normalizedUrl,
      updated_by: userId,
      updated_at: now,
    },
    { onConflict: 'key' },
  )

  if (error) {
    console.error('[apiConfig] Gagal menyimpan gas_url:', error.message)
    return {
      ok: false,
      status: 500,
      error: 'Gagal menyimpan konfigurasi. Pastikan tabel app_settings sudah dijalankan dari supabase/schema.sql.',
    }
  }

  return {
    ok: true,
    config: {
      gasUrl: checked.normalizedUrl,
      source: 'database',
      updatedAt: now,
      envFallbackConfigured: Boolean(getEnvFallbackUrl()),
      databaseStorageReady: true,
    },
  }
}

export async function resetGasUrlConfig(): Promise<
  { ok: true; config: ResolvedGasConfig } | { ok: false; status: number; error: string }
> {
  const client = getServiceClient()
  if (!client) {
    return {
      ok: false,
      status: 503,
      error: 'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi pada server.',
    }
  }

  const { error } = await client.from('app_settings').delete().eq('key', GAS_URL_KEY)
  if (error) {
    console.error('[apiConfig] Gagal menghapus override gas_url:', error.message)
    return { ok: false, status: 500, error: 'Gagal mengembalikan pengaturan ke default environment.' }
  }

  const envUrl = getEnvFallbackUrl()
  return {
    ok: true,
    config: {
      gasUrl: envUrl,
      source: envUrl ? 'env' : 'none',
      updatedAt: null,
      envFallbackConfigured: Boolean(envUrl),
      databaseStorageReady: true,
    },
  }
}

/**
 * Menguji koneksi ke Web App Google Apps Script (?resource=employees).
 */
export async function testGasWebAppConnection(
  rawUrl: string,
): Promise<{ ok: true; result: GasConnectionTestResult } | { ok: false; status: number; error: string }> {
  const checked = validateGasWebAppUrl(rawUrl)
  if (!checked.ok) {
    return { ok: false, status: 400, error: checked.error }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TEST_TIMEOUT_MS)
  const startedAt = Date.now()

  try {
    const upstream = await fetch(buildGasResourceUrl(checked.normalizedUrl, 'employees'), {
      signal: controller.signal,
    })
    clearTimeout(timeout)

    if (!upstream.ok) {
      return {
        ok: false,
        status: 502,
        error: `Google Apps Script mengembalikan HTTP ${upstream.status}. Pastikan akses Web App diset ke "Anyone".`,
      }
    }

    let data: unknown
    try {
      data = await upstream.json()
    } catch {
      return {
        ok: false,
        status: 502,
        error: 'Respon bukan JSON valid. Periksa izin akses Web App (Who has access: Anyone) atau halaman login Google.',
      }
    }

    if (!Array.isArray(data)) {
      const msg =
        data && typeof data === 'object' && 'message' in data
          ? String((data as { message?: unknown }).message ?? 'Script mengembalikan error.')
          : 'Format respon tidak sesuai kontrak endpoint ?resource=employees.'
      return { ok: false, status: 502, error: msg }
    }

    return {
      ok: true,
      result: {
        latencyMs: Date.now() - startedAt,
        sampleCount: data.length,
      },
    }
  } catch (err: unknown) {
    clearTimeout(timeout)
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        error: 'Koneksi timeout setelah 25 detik. Coba uji ulang beberapa saat lagi.',
      }
    }
    return {
      ok: false,
      status: 502,
      error: 'Gagal menghubungi Google Apps Script. Periksa URL dan konfigurasi jaringan.',
    }
  }
}
