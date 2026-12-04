'use client'

import { useEffect, type ReactNode } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { useSession } from '@/features/session/session-context'

export default function ProtectedAppLayout({
  children,
}: {
  children?: ReactNode
}) {
  const navigate = useNavigate()
  const { account, isAuthenticated, isLoading } = useSession()

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) {
      navigate('/login', { replace: true })
      return
    }
    if (account && account.isVerified === false) {
      const params = new URLSearchParams({
        reason: 'unverified',
        status: '403',
        name: account.fullname,
        email: account.email,
        title: 'Akun Belum Disetujui Admin / Direktur',
        description:
          'Akun Google Anda sudah terdaftar namun belum berstatus terverifikasi. Silakan kirim permohonan persetujuan kepada Admin melalui halaman ini.',
      })
      navigate(`/contact-admin?${params.toString()}`, { replace: true })
    }
  }, [account, isAuthenticated, isLoading, navigate])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="flex items-center gap-3 rounded-[8px] border border-border-default bg-surface px-5 py-4 text-[13px] text-ink-muted">
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand-action border-t-transparent"
          />
          <span>Memverifikasi sesi aktif...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || (account && account.isVerified === false)) {
    return null
  }

  return <AppShell>{children ?? <Outlet />}</AppShell>
}
