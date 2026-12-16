import { isSupabaseConfigured, supabase } from '@/lib/supabase'

let pendingRefresh: Promise<string | null> | null = null

async function refreshSessionOnce(): Promise<string | null> {
  if (pendingRefresh) return pendingRefresh

  pendingRefresh = supabase.auth
    .refreshSession()
    .then(({ data, error }) => {
      if (error || !data.session?.access_token) return null
      return data.session.access_token
    })
    .catch(() => null)
    .finally(() => {
      pendingRefresh = null
    })

  return pendingRefresh
}

function buildHeadersWithToken(initHeaders: HeadersInit | undefined, token: string): Headers {
  const headers = new Headers(initHeaders)
  headers.set('Authorization', `Bearer ${token}`)
  return headers
}

/**
 * Wrapper fetch dengan JWT Supabase + auto-refresh sekali saat menerima HTTP 401.
 * Request paralel (misal di Dashboard) berbagi satu promise refresh yang sama.
 */
export async function fetchWithAuth(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  if (!isSupabaseConfigured) {
    return fetch(input, init)
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()

  let token = session?.access_token ?? (await refreshSessionOnce())
  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan Logout lalu Login kembali.')
  }

  const response = await fetch(input, {
    ...init,
    headers: buildHeadersWithToken(init.headers, token),
  })

  if (response.status !== 401) {
    return response
  }

  // Token ditolak / kedaluwarsa (misal perbedaan jam perangkat atau lewat 1 jam): refresh sekali lalu ulangi
  const refreshedToken = await refreshSessionOnce()
  if (!refreshedToken) {
    throw new Error('Sesi login Anda telah berakhir. Silakan Logout lalu Login kembali.')
  }

  token = refreshedToken
  return fetch(input, {
    ...init,
    headers: buildHeadersWithToken(init.headers, token),
  })
}
