import { useContext } from 'react'
import { AuthContext } from '@/context/authContextValue'
export type { AuthUser, UserRole } from '@/types/auth'

/**
 * Hook `useAuth` terpusat yang terhubung ke `AuthContext` (didukung Supabase Auth & Mock).
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam <AuthProvider>')
  }
  return context
}
