'use client'

import { Link } from 'react-router-dom'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import { useSession } from '@/features/session/session-context'

export default function LandingPage() {
  const { isAuthenticated } = useSession()

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink-primary">
      <div className="relative overflow-hidden bg-gradient-to-b from-hero-top to-hero-bottom pb-16">
        <PublicNavbar activeNav="beranda" />

        <img
          src="/images/uns-tower.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[56px] right-[4%] z-[1] hidden h-[440px] w-auto select-none object-contain opacity-100 mix-blend-multiply md:block"
        />

        <section className="relative z-[5] mx-auto flex max-w-[820px] flex-col items-center px-6 pt-[58px] pb-3 text-center">
          <span className="mb-6 inline-block rounded-full bg-[#E2EEF5] px-[18px] py-[5px] text-[11px] font-bold tracking-[0.01em] text-brand-teal">
            SPM-Prodi
          </span>

          <h1 className="m-0 text-[34px] font-extrabold leading-[1.14] tracking-[-0.025em] text-ink-primary sm:text-[54px]">
            Sistem Penjaminan
            <br />
            <span className="relative inline-block text-brand-teal">
              Mutu
              <svg
                className="absolute -bottom-2 -left-1 h-[12px] w-[calc(100%+12px)]"
                viewBox="0 0 180 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 10.5C58 5.2 124 4.8 177 8.5"
                  stroke="#F4C430"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            Program Studi
          </h1>

          <p className="mt-[26px] mb-[34px] max-w-[440px] text-[16px] leading-[1.55] text-ink-muted">
            Kelola bukti dan capaian mutu program studi
            <br />
            dalam satu ruang kerja.
          </p>

          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-[8px] bg-brand-deep px-[56px] py-[14px] text-[14px] font-semibold text-white no-underline shadow-[0_4px_12px_rgba(6,78,115,0.18)] transition-colors hover:bg-brand-deep-hover"
            >
              Buka Workspace
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-[8px] bg-brand-deep px-[68px] py-[14px] text-[14px] font-semibold text-white no-underline shadow-[0_4px_12px_rgba(6,78,115,0.18)] transition-colors hover:bg-brand-deep-hover"
            >
              Masuk
            </Link>
          )}

          <p className="mt-[14px] text-[12px] font-semibold tracking-[0.01em] text-brand-teal">
            Terpusat. Terstruktur. Terlacak.
          </p>
        </section>
      </div>

      <section className="flex-1 bg-surface px-8 pt-[44px] pb-[64px]">
        <div className="mx-auto max-w-[1260px]">
          <h2 className="mb-6 text-[20px] font-bold tracking-[-0.01em] text-[#1E252B]">
            Lebih sederhana, lebih terarah.
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-[12px] bg-surface-subtle px-7 pt-[26px] pb-[34px] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,45,65,0.05)]">
              <svg
                className="mb-3.5 h-6 w-6 text-[#1D2932]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <h3 className="mb-2 text-[17px] font-bold text-[#1E252B]">
                Kumpulkan bukti
              </h3>
              <p className="text-[13px] leading-[1.5] text-[#7C8B96]">
                Unggah dokumen sesuai penugasan.
              </p>
            </div>

            <div className="rounded-[12px] bg-surface-subtle px-7 pt-[26px] pb-[34px] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,45,65,0.05)]">
              <svg
                className="mb-3.5 h-6 w-6 text-[#1D2932]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <polyline points="9 15 11 17 15 13" />
              </svg>
              <h3 className="mb-2 text-[17px] font-bold text-[#1E252B]">
                Verifikasi dokumen
              </h3>
              <p className="text-[13px] leading-[1.5] text-[#7C8B96]">
                Tinjau bukti dan berikan penilaian.
              </p>
            </div>

            <div className="rounded-[12px] bg-surface-subtle px-7 pt-[26px] pb-[34px] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,45,65,0.05)]">
              <svg
                className="mb-3.5 h-6 w-6 text-[#1D2932]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 3v18h18" />
                <line x1="8" y1="17" x2="8" y2="11" />
                <line x1="13" y1="17" x2="13" y2="7" />
                <line x1="18" y1="17" x2="18" y2="13" />
              </svg>
              <h3 className="mb-2 text-[17px] font-bold text-[#1E252B]">
                Pantau mutu
              </h3>
              <p className="text-[13px] leading-[1.5] text-[#7C8B96]">
                Lihat capaian dalam satu ringkasan.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
