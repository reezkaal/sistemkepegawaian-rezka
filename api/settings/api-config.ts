import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyCaller } from '../_lib/auth.js'
import {
  resetGasUrlConfig,
  resolveGasConfig,
  saveGasUrlConfig,
  testGasWebAppConnection,
} from '../_lib/apiConfig.js'

interface ApiConfigActionBody {
  action?: 'test' | 'save' | 'reset'
  gasUrl?: string
}

/**
 * GET / POST /api/settings/api-config
 *
 * Pengaturan URL Google Apps Script Web App dinamis khusus role `superadmin`.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' })
    return
  }

  const auth = await verifyCaller(req)
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error })
    return
  }

  if (auth.role !== 'superadmin') {
    res.status(403).json({
      error: 'Akses ditolak. Pengaturan API hanya tersedia untuk Superadmin.',
    })
    return
  }

  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    const config = await resolveGasConfig()
    res.status(200).json(config)
    return
  }

  const body = (req.body ?? {}) as ApiConfigActionBody
  const action = body.action

  if (action === 'test') {
    const tested = await testGasWebAppConnection(String(body.gasUrl ?? ''))
    if (!tested.ok) {
      res.status(tested.status).json({ error: tested.error })
      return
    }
    res.status(200).json({ ok: true, ...tested.result })
    return
  }

  if (action === 'save') {
    const saved = await saveGasUrlConfig(String(body.gasUrl ?? ''), auth.userId)
    if (!saved.ok) {
      res.status(saved.status).json({ error: saved.error })
      return
    }
    res.status(200).json(saved.config)
    return
  }

  if (action === 'reset') {
    const reset = await resetGasUrlConfig()
    if (!reset.ok) {
      res.status(reset.status).json({ error: reset.error })
      return
    }
    res.status(200).json(reset.config)
    return
  }

  res.status(400).json({ error: 'Aksi tidak valid.' })
}
