'use client'

import { Suspense, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useSession } from '@/features/session/session-context'

function CallbackProcessor() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { refetchSession } = useSession()
  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const error = searchParams.get('error')
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    function goToContactAdmin(opts: {
      reason: string
      status?: number
      title: string
      description: string
    }) {
      const p = new URLSearchParams({
        reason: opts.reason,
        title: opts.title,
        description: opts.description,
        ...(opts.status ? { status: String(opts.status) } : {}),
      })
      navigate(`/contact-admin?${p.toString()}`, { replace: true })
    }

    if (error) {
      goToContactAdmin({
        reason: 'denied',
        title: 'Otorisasi Google ditolak',
        description: `Permintaan masuk ditolak atau dibatalkan oleh Google (${error}).`,
      })
      return
    }

    if (!code || !state) {
      goToContactAdmin({
        reason: 'invalid_callback',
        status: 400,
        title: 'Parameter callback tidak valid',
        description:
          'URL callback tidak menyertakan parameter code dan state.',
      })
      return
    }

    void (async () => {
      try {
        const query = new URLSearchParams({ code, state })
        const res = await fetch(`/api/auth/callback?${query.toString()}`, {
          method: 'GET',
          credentials: 'same-origin',
        })
        const json = (await res.json()) as {
          success?: boolean
          status?: number
          message?: { title?: string; description?: string }
        }

        if (!res.ok || !json.success) {
          goToContactAdmin({
            reason: 'auth_failed',
            status: json.status ?? res.status,
            title: json.message?.title || 'Autentikasi gagal',
            description:
              json.message?.description ||
              'Akun belum terdaftar atau email Google belum terverifikasi.',
          })
          return
        }

        await refetchSession()
        navigate('/dashboard', { replace: true })
      } catch {
        goToContactAdmin({
          reason: 'auth_failed',
          status: 502,
          title: 'Gagal menyelesaikan autentikasi',
          description:
            'Tidak dapat menghubungi server BFF saat memverifikasi callback.',
        })
      }
    })()
  }, [refetchSession, navigate, searchParams])

  return (
    <Card className="w-full max-w-[440px]" padding="lg">
      <div className="flex flex-col items-center py-4 text-center">
        <span
          aria-hidden="true"
          className="h-7 w-7 animate-spin rounded-full border-[3px] border-brand-action border-t-transparent"
        />
        <CardTitle className="mt-4 text-[17px]">
          Memverifikasi akun Google...
        </CardTitle>
        <CardDescription className="mt-1.5">
          Mohon tunggu sebentar sementara sistem menyimpan sesi aman dan
          mengarahkan ke dashboard.
        </CardDescription>
      </div>
    </Card>
  )
}

export default function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#F5F9FC] to-[#EDF4F8] text-ink-primary">
      <PublicNavbar />
      <main className="flex flex-1 items-center justify-center p-4">
        <Suspense
          fallback={
            <Card className="w-full max-w-[440px]" padding="lg">
              <p className="text-center text-[13px] text-ink-muted">
                Memuat callback...
              </p>
            </Card>
          }
        >
          <CallbackProcessor />
        </Suspense>
      </main>
      <PublicFooter rightText="Proses autentikasi Google OAuth 2.0" />
    </div>
  )
}
