import { useEffect, useState } from 'react'
import { getDashboardSummary, getLeaveTypeSummary } from '@/services/api'
import type { DashboardSummary, LeaveTypeSummaryItem } from '@/types/dashboard'

interface UseDashboardSummaryResult {
  summary: DashboardSummary | null
  leaveTypeData: LeaveTypeSummaryItem[]
  isLoading: boolean
  error: string | null
}

/**
 * Mengambil data ringkasan (stat cards) dan rekap cuti untuk Dashboard.
 * Mengikuti arsitektur UI -> Hook -> Service -> Mock Data.
 */
export function useDashboardSummary(): UseDashboardSummaryResult {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [leaveTypeData, setLeaveTypeData] = useState<LeaveTypeSummaryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true
    setIsLoading(true)
    setError(null)

    Promise.all([
      getDashboardSummary(),
      getLeaveTypeSummary(),
    ])
      .then(([summaryResult, leaveTypeResult]) => {
        if (!isActive) return
        setSummary(summaryResult)
        setLeaveTypeData(leaveTypeResult)
      })
      .catch(() => {
        if (!isActive) return
        setError('Gagal memuat data ringkasan dashboard. Silakan muat ulang halaman.')
      })
      .finally(() => {
        if (!isActive) return
        setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  return { summary, leaveTypeData, isLoading, error }
}
