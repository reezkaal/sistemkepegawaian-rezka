import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleGasEmployeesProxy } from './_lib/gasEmployeesProxy.js'

/**
 * GET /api/upt
 *
 * Server-side proxy ke Google Apps Script (?resource=upt).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  await handleGasEmployeesProxy(req, res, 'upt')
}
