import { gzipSync } from 'node:zlib'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyCaller } from './_lib/auth.js'
import { buildGasResourceUrl, resolveGasConfig } from './_lib/apiConfig.js'

/**
 * GET /api/peta-jabatan
 *
 * Server-side proxy ke Google Apps Script (?resource=peta-jabatan).
 * Memerlukan JWT Supabase yang valid dengan role `superadmin` atau `admin`.
 * Response dikompresi dengan gzip jika client mendukung Accept-Encoding: gzip.
 */

const TIMEOUT_MS = 60_000

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' })
    return
  }

  const auth = await verifyCaller(req)
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error })
    return
  }

  if (auth.role !== 'superadmin' && auth.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Fitur Peta Jabatan hanya untuk Superadmin dan Admin.' })
    return
  }

  const { gasUrl } = await resolveGasConfig()
  if (!gasUrl) {
    console.error('[api/peta-jabatan] URL Google Apps Script belum dikonfigurasi.')
    res.status(503).json({ error: 'Service tidak tersedia. Hubungi administrator.' })
    return
  }

  const forceRefresh = req.query.refresh === '1'
  const targetUrl = buildGasResourceUrl(
    gasUrl,
    'peta-jabatan',
    forceRefresh ? { refresh: '1' } : undefined,
  )

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const upstream = await fetch(targetUrl, { signal: controller.signal })
    clearTimeout(timeout)

    if (!upstream.ok) {
      console.error(`[api/peta-jabatan] GAS mengembalikan HTTP ${upstream.status}.`)
      res.status(502).json({ error: 'Gagal mengambil data dari sumber. Coba beberapa saat lagi.' })
      return
    }

    let data: unknown
    try {
      data = await upstream.json()
    } catch {
      console.error('[api/peta-jabatan] Response dari GAS bukan JSON valid.')
      res.status(502).json({ error: 'Format response tidak valid dari sumber data.' })
      return
    }

    if (!data || typeof data !== 'object' || ('error' in data && (data as { error?: unknown }).error)) {
      const msg =
        data && typeof data === 'object' && 'message' in data
          ? String((data as { message?: unknown }).message ?? 'Sumber data mengembalikan error.')
          : 'Format response tidak valid dari sumber data.'
      console.error('[api/peta-jabatan] GAS mengembalikan error:', msg)
      res.status(502).json({ error: msg })
      return
    }

    const jsonStr = JSON.stringify(data)
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')

    const acceptsGzip = /\bgzip\b/i.test(String(req.headers['accept-encoding'] ?? ''))
    if (acceptsGzip) {
      const compressed = gzipSync(jsonStr)
      res.setHeader('Content-Encoding', 'gzip')
      res.status(200).send(compressed)
      return
    }

    res.status(200).send(jsonStr)
  } catch (err: unknown) {
    clearTimeout(timeout)
    if (err instanceof Error && err.name === 'AbortError') {
      console.error('[api/peta-jabatan] Request ke GAS timeout setelah', TIMEOUT_MS, 'ms.')
      res.status(504).json({ error: 'Sumber data tidak merespons tepat waktu. Coba lagi.' })
    } else {
      console.error('[api/peta-jabatan] Fetch error:', err instanceof Error ? err.message : 'unknown')
      res.status(502).json({ error: 'Gagal menghubungi sumber data.' })
    }
  }
}
