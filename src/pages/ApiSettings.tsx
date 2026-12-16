import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Globe,
  Info,
  Loader2,
  RotateCcw,
  Save,
  Server,
  Wifi,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { SummaryChip } from '@/components/ui/summary-chip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isSupabaseConfigured } from '@/lib/supabase'
import {
  fetchApiConfig,
  resetGasApiUrl,
  saveGasApiUrl,
  testGasApiConnection,
  type ApiConfigState,
  type GasTestConnectionResult,
} from '@/services/apiConfig'

function formatUpdatedAt(iso: string | null): string {
  if (!iso) return 'Belum pernah diubah via UI'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function sourceLabel(source: ApiConfigState['source']): string {
  if (source === 'database') return 'Database (UI)'
  if (source === 'env') return 'Default (.env)'
  return 'Belum Diatur'
}

export default function ApiSettings() {
  const [config, setConfig] = useState<ApiConfigState | null>(null)
  const [gasUrlInput, setGasUrlInput] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [isTesting, setIsTesting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  const [testResult, setTestResult] = useState<GasTestConnectionResult | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const loadConfig = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await fetchApiConfig()
      setConfig(data)
      setGasUrlInput(data.gasUrl ?? '')
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat konfigurasi API.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isSupabaseConfigured) loadConfig()
    else setIsLoading(false)
  }, [loadConfig])

  if (!isSupabaseConfigured) {
    return (
      <div className="space-y-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Pengaturan API</h1>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
              <AlertCircle className="h-6 w-6 text-warning" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">Supabase Belum Dikonfigurasi</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Fitur pengaturan API dinamis memerlukan koneksi Supabase serta tabel{' '}
              <code>app_settings</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const busy = isTesting || isSaving || isResetting

  async function handleTestConnection() {
    setActionError(null)
    setActionSuccess(null)
    setTestResult(null)
    setIsTesting(true)
    try {
      const res = await testGasApiConnection(gasUrlInput)
      setTestResult(res)
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menguji koneksi ke Google Apps Script.')
    } finally {
      setIsTesting(false)
    }
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setActionError(null)
    setActionSuccess(null)
    setIsSaving(true)
    try {
      const updated = await saveGasApiUrl(gasUrlInput)
      setConfig(updated)
      setGasUrlInput(updated.gasUrl ?? '')
      setActionSuccess('URL Google Apps Script berhasil disimpan dan langsung aktif di seluruh menu.')
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan URL Google Apps Script.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReset() {
    setActionError(null)
    setActionSuccess(null)
    setTestResult(null)
    setIsResetting(true)
    try {
      const updated = await resetGasApiUrl()
      setConfig(updated)
      setGasUrlInput(updated.gasUrl ?? '')
      setActionSuccess('Konfigurasi dikembalikan ke nilai default environment (.env / Vercel).')
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengembalikan konfigurasi ke default.')
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Pengaturan API</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ubah endpoint Web App Google Apps Script aktif tanpa mengedit kode atau redeploy Vercel.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadConfig}
          disabled={isLoading || busy}
          className="self-start sm:self-auto"
        >
          <RotateCcw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Muat Ulang</span>
        </Button>
      </div>

      {/* Ringkasan Status */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryChip
          icon={Globe}
          label="Status Endpoint"
          value={config?.gasUrl ? 'Aktif' : 'Kosong'}
          tone={config?.gasUrl ? 'success' : 'amber'}
        />
        <SummaryChip
          icon={Server}
          label="Sumber Aktif"
          value={config ? sourceLabel(config.source) : '—'}
          tone={config?.source === 'database' ? 'primary' : 'cyan'}
        />
        <SummaryChip
          icon={Database}
          label="Penyimpanan Database"
          value={config?.databaseStorageReady ? 'Siap' : 'Perlu Setup SQL'}
          tone={config?.databaseStorageReady ? 'violet' : 'amber'}
        />
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
      )}

      {config && !config.databaseStorageReady && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs leading-relaxed text-foreground"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="font-semibold">Tabel database pengaturan belum siap</p>
            <p className="mt-0.5 text-muted-foreground">
              Pastikan skrip terbaru di{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-foreground">supabase/schema.sql</code>{' '}
              (bagian tabel <code className="rounded bg-muted px-1 py-0.5 text-foreground">app_settings</code>)
              sudah dijalankan di Supabase SQL Editor dan{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-foreground">SUPABASE_SERVICE_ROLE_KEY</code>{' '}
              terpasang di environment server.
            </p>
          </div>
        </div>
      )}

      {/* Form Pengaturan URL GAS */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="gas-webapp-url" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                URL Web App Google Apps Script
              </Label>
              <Input
                id="gas-webapp-url"
                type="url"
                value={gasUrlInput}
                onChange={(e) => {
                  setGasUrlInput(e.target.value)
                  setTestResult(null)
                  setActionError(null)
                  setActionSuccess(null)
                }}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                disabled={isLoading || busy}
                className="font-mono text-xs sm:text-sm"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Hanya menerima link resmi Web App Google Apps Script berakhiran{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">/exec</code>.
                Terakhir diubah: <span className="font-medium text-foreground">{formatUpdatedAt(config?.updatedAt ?? null)}</span>.
              </p>
            </div>

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}

            {testResult && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-success sm:text-sm"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Koneksi berhasil! Endpoint merespons dalam{' '}
                  <strong className="tabular-nums">{testResult.latencyMs} ms</strong> dengan{' '}
                  <strong className="tabular-nums">{testResult.sampleCount}</strong> data pegawai DUK.
                </span>
              </div>
            )}

            {actionSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-success sm:text-sm"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{actionSuccess}</span>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={isLoading || busy || !gasUrlInput.trim()}
                >
                  {isTesting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Wifi className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isTesting ? 'Menguji Koneksi...' : 'Uji Koneksi'}</span>
                </Button>

                <Button
                  type="submit"
                  disabled={isLoading || busy || !gasUrlInput.trim() || !config?.databaseStorageReady}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan URL'}</span>
                </Button>
              </div>

              {config?.source === 'database' && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  disabled={isLoading || busy}
                  className="text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                >
                  {isResetting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {config.envFallbackConfigured
                      ? 'Kembalikan ke Default (.env)'
                      : 'Hapus Override DB'}
                  </span>
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Catatan Syarat Deployment GAS */}
      <Card>
        <CardContent className="flex gap-3 p-4 sm:p-5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Syarat Google Apps Script Baru</p>
            <ul className="list-disc space-y-0.5 pl-4">
              <li>
                Script harus mendukung parameter{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">?resource=employees</code>,{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">upt</code>,{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">leave</code>,{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">persuratan</code>, dan{' '}
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">peta-jabatan</code>.
              </li>
              <li>
                Saat deploy sebagai Web App, atur <strong>Execute as: Me</strong> dan{' '}
                <strong>Who has access: Anyone</strong> agar server proxy dapat membaca data tanpa prompt login Google.
              </li>
              <li>
                Seluruh URL disimpan aman di server-side Supabase dan tidak pernah dikirim ke browser pengguna biasa.
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
