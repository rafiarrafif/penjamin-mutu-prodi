'use client'

import { Link } from 'react-router-dom'
import { useSession } from '@/features/session/session-context'
import { BrandLockup } from './BrandLockup'

export function PublicNavbar({
  activeNav,
  hideNavLinks = false,
}: {
  activeNav?: 'beranda' | 'login' | 'contact'
  hideNavLinks?: boolean
}) {
  const { account, isAuthenticated } = useSession()
  const isVerifiedUser = isAuthenticated && account?.isVerified !== false

  return (
    <header className="relative z-20 w-full px-4 pt-4 sm:px-8">
      <nav
        aria-label="Navigasi Publik"
        className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 rounded-full bg-brand-deep px-6 py-3.5 text-white shadow-[0_6px_20px_rgba(6,78,115,0.16)] sm:px-9"
      >
        <BrandLockup
          href="/"
          variant="navbar"
          subtitle="Universitas Sebelas Maret"
        />

        {!hideNavLinks && (
          <div className="flex items-center gap-5 text-[13px] font-semibold">
            {isVerifiedUser ? (
              <Link
                to="/dashboard"
                className="text-white no-underline transition-opacity hover:opacity-85"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/"
                className={`no-underline transition-opacity hover:opacity-85 ${
                  activeNav === 'beranda' ? 'text-white' : 'text-white/90'
                }`}
              >
                Beranda
              </Link>
            )}
          </div>
        )}
      </nav>
    </header>
  )
}

export function PublicFooter({
  rightText = 'Akses terbatas untuk pengguna terdaftar',
}: {
  rightText?: string
}) {
  return (
    <footer className="border-t border-[#E5EDF2] bg-surface px-4 py-4.5 text-[11px] text-[#8795A1] sm:px-10">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2">
        <span>Universitas Sebelas Maret &middot; SPM-Prodi</span>
        <span>{rightText}</span>
      </div>
    </footer>
  )
}
