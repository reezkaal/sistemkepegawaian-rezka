import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyCaller } from './auth.js'
import { buildGasResourceUrl, resolveGasConfig } from './apiConfig.js'

const TIMEOUT_MS = 60_000

/**
 * Shared proxy handler untuk resource kepegawaian GAS (`employees` dan `upt`).
 * Memerlukan JWT Supabase yang valid; role `user` hanya mendapatkan
 * field non-PII untuk statistik Dashboard (kecuali NIP miliknya sendiri).
 */
export async function handleGasEmployeesProxy(
  req: VercelRequest,
  res: VercelResponse,
  resource: 'employees' | 'upt',
): Promise<void> {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' })
    return
  }

  const auth = await verifyCaller(req)
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error })
    return
  }

  const { gasUrl } = await resolveGasConfig()
  if (!gasUrl) {
    console.error(`[api/${resource}] URL Google Apps Script belum dikonfigurasi.`)
    res.status(503).json({ error: 'Service tidak tersedia. Hubungi administrator.' })
    return
  }

  const targetUrl = buildGasResourceUrl(gasUrl, resource)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const upstream = await fetch(targetUrl, { signal: controller.signal })
    clearTimeout(timeout)

    if (!upstream.ok) {
      console.error(`[api/${resource}] GAS mengembalikan HTTP ${upstream.status}.`)
      res.status(502).json({ error: 'Gagal mengambil data dari sumber. Coba beberapa saat lagi.' })
      return
    }

    let data: unknown
    try {
      data = await upstream.json()
    } catch {
      console.error(`[api/${resource}] Response dari GAS bukan JSON valid.`)
      res.status(502).json({ error: 'Format response tidak valid dari sumber data.' })
      return
    }

    if (!Array.isArray(data)) {
      const msg =
        data && typeof data === 'object' && 'message' in data
          ? String((data as { message?: unknown }).message ?? 'Sumber data mengembalikan error.')
          : 'Format response tidak valid dari sumber data.'
      console.error(`[api/${resource}] GAS mengembalikan non-array:`, msg)
      res.status(502).json({ error: msg })
      return
    }

    const cleanAuthNip = auth.nip ? auth.nip.replace(/\s+/g, '') : ''
    const payload =
      auth.role === 'user'
        ? data.map((row: Record<string, unknown>) => {
            const cleanRowNip = String(row.nip ?? '').replace(/\s+/g, '')
            if (cleanAuthNip && cleanRowNip === cleanAuthNip) {
              return row
            }
            return {
              nama: '(Terbatas)',
              nip: '',
              golongan: row.golongan,
              status: row.status,
              satker: row.satker,
              bidangBagian: row.bidangBagian,
              jenisKelamin: row.jenisKelamin,
              tanggalLahir: row.tanggalLahir,
              tingkatPendidikan: row.tingkatPendidikan,
              statusAktif: row.statusAktif ?? true,
              aktifBulanCount: row.aktifBulanCount,
              aktifMulai: row.aktifMulai,
              aktifSampai: row.aktifSampai,
              aktifPeriode: row.aktifPeriode,
            }
          })
        : data

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(payload)
  } catch (err: unknown) {
    clearTimeout(timeout)
    if (err instanceof Error && err.name === 'AbortError') {
      console.error(`[api/${resource}] Request ke GAS timeout setelah`, TIMEOUT_MS, 'ms.')
      res.status(504).json({ error: 'Sumber data tidak merespons tepat waktu. Coba lagi.' })
    } else {
      console.error(`[api/${resource}] Fetch error:`, err instanceof Error ? err.message : 'unknown')
      res.status(502).json({ error: 'Gagal menghubungi sumber data.' })
    }
  }
}
