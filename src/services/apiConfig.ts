import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export type GasUrlSource = 'database' | 'env' | 'none'

export interface ApiConfigState {
  gasUrl: string | null
  source: GasUrlSource
  updatedAt: string | null
  envFallbackConfigured: boolean
  databaseStorageReady: boolean
}

export interface GasTestConnectionResult {
  ok: true
  latencyMs: number
  sampleCount: number
}

async function requestApiConfig<T>(
  method: 'GET' | 'POST',
  body?: Record<string, unknown>,
): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi pada environment aplikasi.')
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('Sesi autentikasi tidak ditemukan. Silakan login kembali.')
  }

  const response = await fetch('/api/settings/api-config', {
    method,
    headers: {
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${session.access_token}`,
    },
    ...(method === 'POST' && body ? { body: JSON.stringify(body) } : {}),
  })

  let result: Record<string, unknown> = {}
  try {
    result = await response.json()
  } catch {
    throw new Error(`Respon server tidak valid (HTTP ${response.status}).`)
  }

  if (!response.ok) {
    throw new Error((result.error as string) || 'Gagal memproses pengaturan API.')
  }

  return result as unknown as T
}

export function fetchApiConfig(): Promise<ApiConfigState> {
  return requestApiConfig<ApiConfigState>('GET')
}

export function testGasApiConnection(gasUrl: string): Promise<GasTestConnectionResult> {
  return requestApiConfig<GasTestConnectionResult>('POST', {
    action: 'test',
    gasUrl,
  })
}

export function saveGasApiUrl(gasUrl: string): Promise<ApiConfigState> {
  return requestApiConfig<ApiConfigState>('POST', {
    action: 'save',
    gasUrl,
  })
}

export function resetGasApiUrl(): Promise<ApiConfigState> {
  return requestApiConfig<ApiConfigState>('POST', {
    action: 'reset',
  })
}
