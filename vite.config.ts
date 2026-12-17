import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // loadEnv dengan prefix '' membaca SEMUA env var (termasuk tanpa VITE_).
  // Ini berjalan di Node.js saat konfigurasi, BUKAN di browser — aman.
  const env = loadEnv(mode, process.cwd(), '')
  const gasUrl = env.GOOGLE_APPS_SCRIPT_URL
  const gasApiSecret = env.GAS_API_SECRET?.trim() || ''
  const supabaseUrl = env.VITE_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY

  /**
   * Dev-only plugin: intercept /api/employees dan /api/leave di Vite dev
   * server menggunakan Node.js fetch() yang mengikuti redirect (302) secara
   * server-side. Browser hanya menerima JSON final — tidak pernah melihat
   * 302 atau URL script.google.com/googleusercontent.com.
   *
   * Tidak ada efek pada production build — `apply: 'serve'` membatasi
   * plugin hanya aktif saat `npm run dev`.
   *
   * Jika GOOGLE_APPS_SCRIPT_URL tidak diisi, plugin tidak aktif dan
   * frontend fallback ke VITE_DATA_SOURCE=mock seperti biasa.
   */
  const devApiPlugin: Plugin = {
    name: 'dev-api-proxy',
    apply: 'serve',
    configureServer(server) {
      if (!gasUrl && !supabaseUrl) return

      const TIMEOUT_MS = 65_000
      const GAS_EXEC_RE = /^\/macros\/(?:u\/\d+\/)?s\/[A-Za-z0-9_-]+\/exec$/

      function validateDevGasUrl(rawUrl: string): { ok: true; normalizedUrl: string } | { ok: false; error: string } {
        const trimmed = rawUrl.trim()
        if (!trimmed) return { ok: false, error: 'URL Google Apps Script wajib diisi.' }
        let parsed: URL
        try {
          parsed = new URL(trimmed)
        } catch {
          return { ok: false, error: 'Format URL tidak valid.' }
        }
        if (parsed.protocol !== 'https:' || parsed.hostname !== 'script.google.com') {
          return { ok: false, error: 'URL harus menggunakan domain resmi https://script.google.com.' }
        }
        if (!GAS_EXEC_RE.test(parsed.pathname)) {
          return {
            ok: false,
            error: 'URL harus berupa link deployment Web App berakhiran /exec (contoh: https://script.google.com/macros/s/.../exec).',
          }
        }
        return { ok: true, normalizedUrl: `https://script.google.com${parsed.pathname}` }
      }

      async function resolveDevGasConfig() {
        const envFallback = gasUrl?.trim() || null
        if (!supabaseUrl || !serviceRoleKey) {
          return {
            gasUrl: envFallback,
            source: envFallback ? ('env' as const) : ('none' as const),
            updatedAt: null as string | null,
            envFallbackConfigured: Boolean(envFallback),
            databaseStorageReady: false,
          }
        }
        try {
          const { createClient } = await import('@supabase/supabase-js')
          const supaAdmin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
          const { data, error } = await supaAdmin
            .from('app_settings')
            .select('value, updated_at')
            .eq('key', 'gas_url')
            .maybeSingle()
          if (error) {
            return {
              gasUrl: envFallback,
              source: envFallback ? ('env' as const) : ('none' as const),
              updatedAt: null as string | null,
              envFallbackConfigured: Boolean(envFallback),
              databaseStorageReady: false,
            }
          }
          if (data?.value) {
            const checked = validateDevGasUrl(String(data.value))
            if (checked.ok) {
              return {
                gasUrl: checked.normalizedUrl,
                source: 'database' as const,
                updatedAt: data.updated_at ? String(data.updated_at) : null,
                envFallbackConfigured: Boolean(envFallback),
                databaseStorageReady: true,
              }
            }
          }
          return {
            gasUrl: envFallback,
            source: envFallback ? ('env' as const) : ('none' as const),
            updatedAt: null as string | null,
            envFallbackConfigured: Boolean(envFallback),
            databaseStorageReady: true,
          }
        } catch {
          return {
            gasUrl: envFallback,
            source: envFallback ? ('env' as const) : ('none' as const),
            updatedAt: null as string | null,
            envFallbackConfigured: Boolean(envFallback),
            databaseStorageReady: false,
          }
        }
      }

      function buildDevGasUrl(baseGasUrl: string, resource: string, extraParams?: Record<string, string>): string {
        const url = new URL(baseGasUrl)
        url.searchParams.set('resource', resource)
        if (extraParams) {
          for (const [k, v] of Object.entries(extraParams)) {
            url.searchParams.set(k, v)
          }
        }
        if (gasApiSecret) {
          url.searchParams.set('token', gasApiSecret)
        }
        return url.toString()
      }

      async function proxyToGas(resource: string, extraParams?: Record<string, string>): Promise<{ status: number; body: string }> {
        const resolved = await resolveDevGasConfig()
        if (!resolved.gasUrl) {
          return {
            status: 503,
            body: JSON.stringify({ error: 'URL Google Apps Script belum dikonfigurasi.' }),
          }
        }

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

        try {
          // fetch() Node.js: redirect: 'follow' adalah default.
          // GAS 302 diselesaikan di sini — tidak diteruskan ke browser.
          const upstream = await fetch(buildDevGasUrl(resolved.gasUrl, resource, extraParams), {
            signal: controller.signal,
          })
          clearTimeout(timeout)

          if (!upstream.ok) {
            return {
              status: 502,
              body: JSON.stringify({ error: `Upstream HTTP ${upstream.status}` }),
            }
          }

          const data: unknown = await upstream.json()
          if (data && typeof data === 'object' && !Array.isArray(data) && 'error' in data) {
            return {
              status: 502,
              body: JSON.stringify({
                error: String((data as { message?: unknown }).message ?? 'Upstream error'),
              }),
            }
          }
          return { status: 200, body: JSON.stringify(data) }
        } catch (err: unknown) {
          clearTimeout(timeout)
          const isAbort = err instanceof Error && err.name === 'AbortError'
          const detail = err instanceof Error ? err.message : 'unknown'
          return {
            status: isAbort ? 504 : 502,
            body: JSON.stringify({
              error: isAbort
                ? 'Koneksi ke Google Apps Script timeout. Data persuratan cukup besar, silakan klik Refresh sekali lagi.'
                : `Proxy error: ${detail}`,
            }),
          }
        }
      }

      async function verifyDevCaller(authHeader: string | undefined): Promise<{ ok: true; userId: string; role: string; nip: string | null } | { ok: false; status: number; body: string }> {
        if (!supabaseUrl || !supabaseAnonKey) {
          return { ok: true, userId: 'dev-superadmin', role: 'superadmin', nip: null }
        }
        if (!authHeader?.startsWith('Bearer ')) {
          return { ok: false, status: 401, body: JSON.stringify({ error: 'Token autentikasi tidak ditemukan.' }) }
        }
        const token = authHeader.slice(7).trim()
        const { createClient } = await import('@supabase/supabase-js')
        const anonClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } })
        const { data: { user }, error } = await anonClient.auth.getUser(token)
        if (error || !user) {
          return { ok: false, status: 401, body: JSON.stringify({ error: 'Token tidak valid atau kedaluwarsa.' }) }
        }
        const profileClient = serviceRoleKey
          ? createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })
          : createClient(supabaseUrl, supabaseAnonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } })
        const { data: profile } = await profileClient.from('profiles').select('role, nip').eq('id', user.id).single()
        if (!profile) {
          return { ok: false, status: 403, body: JSON.stringify({ error: 'Profil pengguna tidak ditemukan.' }) }
        }
        return { ok: true, userId: user.id, role: profile.role as string, nip: (profile.nip as string | null) ?? null }
      }

      function handleDevEmployeeResource(resource: 'employees' | 'upt') {
        return (
          req: { headers: { authorization?: string } },
          res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void },
          next: (err?: unknown) => void,
        ) => {
          verifyDevCaller(req.headers.authorization)
            .then(async (auth) => {
              if (!auth.ok) {
                res.statusCode = auth.status
                res.setHeader('Content-Type', 'application/json')
                res.end(auth.body)
                return
              }
              const { status, body } = await proxyToGas(resource)
              if (status === 200 && auth.role === 'user') {
                try {
                  const parsed = JSON.parse(body)
                  if (Array.isArray(parsed)) {
                    const cleanAuthNip = auth.nip ? auth.nip.replace(/\s+/g, '') : ''
                    const filtered = parsed.map((row: Record<string, unknown>) =>
                      cleanAuthNip && String(row.nip ?? '').replace(/\s+/g, '') === cleanAuthNip
                        ? row
                        : {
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
                          },
                    )
                    res.statusCode = 200
                    res.setHeader('Content-Type', 'application/json')
                    res.end(JSON.stringify(filtered))
                    return
                  }
                } catch { /* fallback ke body asli */ }
              }
              res.statusCode = status
              res.setHeader('Content-Type', 'application/json')
              res.end(body)
            })
            .catch(next)
        }
      }

      server.middlewares.use('/api/employees', handleDevEmployeeResource('employees'))
      server.middlewares.use('/api/upt', handleDevEmployeeResource('upt'))

      server.middlewares.use('/api/leave', (req, res, next) => {
        verifyDevCaller(req.headers.authorization)
          .then(async (auth) => {
            if (!auth.ok) {
              res.statusCode = auth.status
              res.setHeader('Content-Type', 'application/json')
              res.end(auth.body)
              return
            }
            const { status, body } = await proxyToGas('leave')
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.end(body)
          })
          .catch(next)
      })

      server.middlewares.use('/api/persuratan', (req, res, next) => {
        verifyDevCaller(req.headers.authorization)
          .then(async (auth) => {
            if (!auth.ok) {
              res.statusCode = auth.status
              res.setHeader('Content-Type', 'application/json')
              res.end(auth.body)
              return
            }
            if (auth.role !== 'superadmin' && auth.role !== 'admin') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Akses ditolak. Fitur Persuratan hanya untuk Superadmin dan Admin.' }))
              return
            }
            const { status, body } = await proxyToGas('persuratan')
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.end(body)
          })
          .catch(next)
      })

      server.middlewares.use('/api/peta-jabatan', (req, res, next) => {
        verifyDevCaller(req.headers.authorization)
          .then(async (auth) => {
            if (!auth.ok) {
              res.statusCode = auth.status
              res.setHeader('Content-Type', 'application/json')
              res.end(auth.body)
              return
            }
            if (auth.role !== 'superadmin' && auth.role !== 'admin') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Akses ditolak. Fitur Peta Jabatan hanya untuk Superadmin dan Admin.' }))
              return
            }
            const reqUrl = (req as { url?: string }).url ?? ''
            const forceRefresh = reqUrl.includes('refresh=1')
            const { status, body } = await proxyToGas(
              'peta-jabatan',
              forceRefresh ? { refresh: '1' } : undefined,
            )
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.end(body)
          })
          .catch(next)
      })

      // Dev proxy untuk /api/auth/create-user
      server.middlewares.use('/api/auth/create-user', async (req, res, next) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Method Not Allowed' }))
          return
        }

        if (!supabaseUrl || !serviceRoleKey || !supabaseAnonKey) {
          res.statusCode = 503
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              error:
                'SUPABASE_SERVICE_ROLE_KEY belum diisi di file .env. Buka dashboard Supabase -> Project Settings -> API, salin kunci service_role, simpan di file .env, lalu restart dev server.',
            }),
          )
          return
        }

          try {
            // Baca request body
            const chunks: Buffer[] = []
            for await (const chunk of req) {
              chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
            }
            const body = JSON.parse(Buffer.concat(chunks).toString())

            const authHeader = req.headers.authorization
            if (!authHeader?.startsWith('Bearer ')) {
              res.statusCode = 401
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Token autentikasi tidak ditemukan.' }))
              return
            }

            // Dynamic import supaya tidak memaksa @supabase/supabase-js di Node
            const { createClient } = await import('@supabase/supabase-js')
            const callerToken = authHeader.slice(7)

            const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey, {
              auth: { persistSession: false, autoRefreshToken: false },
            })
            const { data: { user: callerUser }, error: authErr } = await supabaseAnon.auth.getUser(callerToken)
            if (authErr || !callerUser) {
              res.statusCode = 401
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Token tidak valid.' }))
              return
            }

            const supaAdmin = createClient(supabaseUrl, serviceRoleKey, {
              auth: { persistSession: false, autoRefreshToken: false },
            })

            const { data: profile } = await supaAdmin.from('profiles').select('role').eq('id', callerUser.id).single()
            const callerRole = profile?.role as string
            if (callerRole !== 'superadmin' && callerRole !== 'admin') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Tidak memiliki izin.' }))
              return
            }

            const { email, password, nama, nip, role } = body
            if (!email || !password || !nama || !role) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Field wajib tidak lengkap.' }))
              return
            }
            if (callerRole === 'admin' && role !== 'user') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Hanya Superadmin yang dapat membuat akun Admin atau Superadmin.' }))
              return
            }

            const { data: newUser, error: createErr } = await supaAdmin.auth.admin.createUser({
              email,
              password,
              email_confirm: true,
              user_metadata: { nama, nip: nip || '', role },
            })

            if (createErr) {
              const status = createErr.message.includes('already') ? 409 : 400
              res.statusCode = status
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: createErr.message }))
              return
            }

            if (newUser.user) {
              const { error: upsertErr } = await supaAdmin
                .from('profiles')
                .upsert({ id: newUser.user.id, role, nama: nama.trim(), nip: nip?.trim() || null }, { onConflict: 'id' })
              if (upsertErr) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Gagal menyimpan profil/role pengguna.' }))
                return
              }
            }

            res.statusCode = 201
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              id: newUser.user!.id,
              email: newUser.user!.email,
              nama,
              nip: nip || null,
              role,
            }))
          } catch (err) {
            next(err)
          }
        })

        // Dev proxy untuk /api/auth/manage-user
        server.middlewares.use('/api/auth/manage-user', async (req, res, next) => {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Method Not Allowed' }))
            return
          }

          if (!supabaseUrl || !serviceRoleKey || !supabaseAnonKey) {
            res.statusCode = 503
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                error:
                  'SUPABASE_SERVICE_ROLE_KEY belum diisi di file .env. Buka dashboard Supabase -> Project Settings -> API, salin kunci service_role, simpan di file .env, lalu restart dev server.',
              }),
            )
            return
          }

          try {
            const chunks: Buffer[] = []
            for await (const chunk of req) {
              chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
            }
            const body = JSON.parse(Buffer.concat(chunks).toString())

            const authHeader = req.headers.authorization
            if (!authHeader?.startsWith('Bearer ')) {
              res.statusCode = 401
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Token autentikasi tidak ditemukan.' }))
              return
            }

            const { createClient } = await import('@supabase/supabase-js')
            const callerToken = authHeader.slice(7)

            const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey, {
              auth: { persistSession: false, autoRefreshToken: false },
            })
            const { data: { user: callerUser }, error: authErr } = await supabaseAnon.auth.getUser(callerToken)
            if (authErr || !callerUser) {
              res.statusCode = 401
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Token tidak valid.' }))
              return
            }

            const supaAdmin = createClient(supabaseUrl, serviceRoleKey, {
              auth: { persistSession: false, autoRefreshToken: false },
            })

            const { data: profile } = await supaAdmin.from('profiles').select('role').eq('id', callerUser.id).single()
            const callerRole = profile?.role as string
            if (callerRole !== 'superadmin' && callerRole !== 'admin') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Tidak memiliki izin.' }))
              return
            }

            const { action, userId, nama, nip, role, newPassword } = body
            if (!action || !userId) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Parameter tidak lengkap.' }))
              return
            }

            const { data: targetProfile } = await supaAdmin.from('profiles').select('role').eq('id', userId).single()
            const targetRole = targetProfile?.role as string

            if (callerRole === 'admin' && targetRole !== 'user') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Hanya Superadmin yang memiliki izin untuk mengelola akun Admin atau Superadmin.' }))
              return
            }

            if (action === 'update') {
              if (callerRole === 'admin' && role !== 'user') {
                res.statusCode = 403
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Hanya Superadmin yang dapat menetapkan role Admin atau Superadmin.' }))
                return
              }
              if (userId === callerUser.id && role !== targetRole) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Anda tidak dapat mengubah role akun Anda sendiri.' }))
                return
              }

              await supaAdmin.from('profiles').update({
                nama: nama?.trim(),
                nip: nip?.trim() || null,
                role,
                updated_at: new Date().toISOString(),
              }).eq('id', userId)

              await supaAdmin.auth.admin.updateUserById(userId, {
                user_metadata: { nama: nama?.trim(), nip: nip?.trim() || '', role },
              })

              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true }))
              return
            }

            if (action === 'reset-password') {
              if (!newPassword || newPassword.length < 6) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Password minimal 6 karakter.' }))
                return
              }

              const { error: resetErr } = await supaAdmin.auth.admin.updateUserById(userId, { password: newPassword })
              if (resetErr) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: resetErr.message }))
                return
              }

              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true }))
              return
            }

            if (action === 'delete') {
              if (userId === callerUser.id) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Tidak dapat menghapus akun sendiri.' }))
                return
              }

              const { error: delErr } = await supaAdmin.auth.admin.deleteUser(userId)
              if (delErr) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: delErr.message }))
                return
              }

              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ success: true }))
              return
            }

            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Aksi tidak valid.' }))
          } catch (err) {
            next(err)
          }
        })

        // Dev proxy untuk /api/settings/api-config
        server.middlewares.use('/api/settings/api-config', async (req, res, next) => {
          try {
            const auth = await verifyDevCaller(req.headers.authorization)
            if (!auth.ok) {
              res.statusCode = auth.status
              res.setHeader('Content-Type', 'application/json')
              res.end(auth.body)
              return
            }
            if (auth.role !== 'superadmin') {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Akses ditolak. Pengaturan API hanya tersedia untuk Superadmin.' }))
              return
            }

            if (req.method === 'GET') {
              const cfg = await resolveDevGasConfig()
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(cfg))
              return
            }

            if (req.method !== 'POST') {
              res.statusCode = 405
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Method Not Allowed' }))
              return
            }

            const chunks: Buffer[] = []
            for await (const chunk of req) {
              chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
            }
            const body = JSON.parse(Buffer.concat(chunks).toString()) as { action?: string; gasUrl?: string }

            if (body.action === 'test') {
              const checked = validateDevGasUrl(String(body.gasUrl ?? ''))
              if (!checked.ok) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: checked.error }))
                return
              }
              const startedAt = Date.now()
              const controller = new AbortController()
              const timeout = setTimeout(() => controller.abort(), 25_000)
              try {
                const upstream = await fetch(buildDevGasUrl(checked.normalizedUrl, 'employees'), { signal: controller.signal })
                clearTimeout(timeout)
                if (!upstream.ok) {
                  res.statusCode = 502
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ error: `Google Apps Script mengembalikan HTTP ${upstream.status}.` }))
                  return
                }
                const data: unknown = await upstream.json()
                if (!Array.isArray(data)) {
                  const msg =
                    data && typeof data === 'object' && 'message' in data
                      ? String((data as { message?: unknown }).message ?? 'Script mengembalikan error.')
                      : 'Format respon tidak sesuai kontrak endpoint ?resource=employees.'
                  res.statusCode = 502
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ error: msg }))
                  return
                }
                res.statusCode = 200
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ ok: true, latencyMs: Date.now() - startedAt, sampleCount: data.length }))
                return
              } catch (err: unknown) {
                clearTimeout(timeout)
                const isAbort = err instanceof Error && err.name === 'AbortError'
                res.statusCode = isAbort ? 504 : 502
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: isAbort ? 'Koneksi timeout setelah 25 detik.' : 'Gagal menghubungi Google Apps Script.' }))
                return
              }
            }

            if (!supabaseUrl || !serviceRoleKey) {
              res.statusCode = 503
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'SUPABASE_SERVICE_ROLE_KEY belum diisi di file .env.' }))
              return
            }

            const { createClient } = await import('@supabase/supabase-js')
            const supaAdmin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })

            if (body.action === 'save') {
              const checked = validateDevGasUrl(String(body.gasUrl ?? ''))
              if (!checked.ok) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: checked.error }))
                return
              }
              const now = new Date().toISOString()
              const { error } = await supaAdmin.from('app_settings').upsert(
                { key: 'gas_url', value: checked.normalizedUrl, updated_by: auth.userId, updated_at: now },
                { onConflict: 'key' },
              )
              if (error) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Gagal menyimpan konfigurasi. Pastikan tabel app_settings sudah dibuat dari supabase/schema.sql.' }))
                return
              }
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                gasUrl: checked.normalizedUrl,
                source: 'database',
                updatedAt: now,
                envFallbackConfigured: Boolean(gasUrl?.trim()),
                databaseStorageReady: true,
              }))
              return
            }

            if (body.action === 'reset') {
              const { error } = await supaAdmin.from('app_settings').delete().eq('key', 'gas_url')
              if (error) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Gagal mereset konfigurasi API.' }))
                return
              }
              const envFallback = gasUrl?.trim() || null
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                gasUrl: envFallback,
                source: envFallback ? 'env' : 'none',
                updatedAt: null,
                envFallbackConfigured: Boolean(envFallback),
                databaseStorageReady: true,
              }))
              return
            }

            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Aksi tidak valid.' }))
          } catch (err) {
            next(err)
          }
        })
    },
  }

  return {
    plugins: [react(), devApiPlugin],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
    },
  }
})
