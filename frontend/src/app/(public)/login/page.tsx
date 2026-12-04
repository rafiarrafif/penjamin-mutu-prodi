'use client'

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/session/session-context'
import { call } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'

const AuthorizationUrlDataSchema = z.object({
  authorizationUrl: z.string().url(),
})

function GoogleColorLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { account, isAuthenticated, isLoading } = useSession()
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isLoading || !isAuthenticated || !account) return
    if (account.isVerified === false) {
      const params = new URLSearchParams({
        reason: 'unverified',
        status: '403',
        name: account.fullname,
        email: account.email,
        title: 'Akun Belum Disetujui Admin / Direktur',
        description:
          'Akun Anda sudah terdaftar namun belum berstatus terverifikasi. Kirim permohonan persetujuan akun ke Admin di bawah ini.',
      })
      navigate(`/contact-admin?${params.toString()}`, { replace: true })
      return
    }
    navigate('/dashboard', { replace: true })
  }, [account, isAuthenticated, isLoading, navigate])

  async function handleGoogleLogin() {
    setIsSubmitting(true)
    try {
      const callbackUrl = `${window.location.origin}/accounts/auth/callback/google`
      const res = await call(
        '/accounts/auth/request/google',
        undefined,
        {
          redirect_uri: callbackUrl,
          redirectUri: callbackUrl,
        },
        {
          schema: AuthorizationUrlDataSchema,
          skipUnauthorizedEvent: true,
        },
      )
      const url = res.data[0]?.authorizationUrl
      if (!url) {
        navigate(
          '/contact-admin?reason=missing_auth_url&title=URL+otorisasi+tidak+tersedia&description=Server+tidak+mengembalikan+tautan+login+Google.',
        )
        return
      }
      window.location.assign(url)
    } catch (err) {
      if (err instanceof ApiError) {
        const params = new URLSearchParams({
          reason: 'auth_request_failed',
          status: String(err.status),
          title: err.title,
          description: err.description,
        })
        navigate(`/contact-admin?${params.toString()}`)
      } else {
        navigate(
          '/contact-admin?reason=auth_request_failed&title=Gagal+memulai+login+Google&description=Terjadi+kesalahan+saat+menghubungi+layanan+autentikasi.',
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#F5F9FC] to-[#EDF4F8] text-[#1E252B]">
      <PublicNavbar activeNav="login" hideNavLinks />

      <main className="flex flex-1 items-center justify-center px-8 pt-9 pb-12">
        <div className="grid w-full max-w-[1040px] grid-cols-1 items-center gap-8 md:grid-cols-[1fr_440px] md:gap-16">
          <div className="text-center md:pr-4 md:text-left">
            <h1 className="m-0 text-[28px] font-bold leading-[1.25] tracking-[-0.02em] text-[#1E252B] sm:text-[36px]">
              Sistem Penjaminan Mutu
              <br />
              Program Studi
            </h1>
            <p className="mx-auto mt-[18px] max-w-[390px] text-[14px] leading-[1.65] text-[#7C8B96] md:mx-0">
              Ruang kerja pengumpulan bukti, verifikasi dokumen, dan penilaian
              mutu program studi.
            </p>
          </div>

          <div className="rounded-[10px] border border-[#D5E0E8]/70 bg-surface px-8 pt-10 pb-10 shadow-[0_12px_32px_rgba(16,42,67,0.06)] sm:px-9">
            <h2 className="m-0 text-[22px] font-bold tracking-[-0.015em] text-[#1E252B]">
              Masuk ke SPM-Prodi
            </h2>
            <p className="mt-1.5 mb-7 text-[12.5px] text-[#7C8B96]">
              Gunakan akun Google institusi Anda untuk mengakses ruang kerja.
            </p>

            <div className="flex flex-col gap-4">
              <Button
                variant="google"
                size="lg"
                className="h-[46px] w-full rounded-[8px] px-5 text-[13.5px] font-semibold"
                isLoading={isSubmitting || isLoading}
                loadingText="Mengarahkan ke Google..."
                onClick={() => {
                  void handleGoogleLogin()
                }}
              >
                <GoogleColorLogo />
                <span>Masuk dengan Google</span>
              </Button>

              <div className="my-1 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.06em] text-[#8795A1]">
                <span className="h-px flex-1 bg-[#DCE5EC]" />
                <span>Bantuan Akses</span>
                <span className="h-px flex-1 bg-[#DCE5EC]" />
              </div>

              <div className="rounded-[8px] border border-[#E2E9EE] bg-[#F8FBFD] px-4 py-3 text-center text-[12px] leading-relaxed text-[#5A6872]">
                Akun belum terdaftar atau belum disetujui Direktur?{' '}
                <Link
                  to="/contact-admin?reason=request_access"
                  className="font-bold text-brand-deep no-underline hover:underline"
                >
                  Kirim permohonan ke Admin &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
