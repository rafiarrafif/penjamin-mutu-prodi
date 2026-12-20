'use client'

import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Home,
  Menu,
  Upload,
  X,
} from 'lucide-react'
import {
  useNotificationReadState,
  useNotificationsQuery,
} from '@/features/notifications/use-notifications'
import {
  canCrudMasterData,
  canManageAccounts,
  canReviewSubmissions,
  canUploadSubmissions,
  formatRoleLabel,
  isKnownRole,
  isReadOnlyRole,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { useReviewQueueQuery } from '@/features/submissions/use-submissions'
import { BrandLockup } from './BrandLockup'
import { QuickGuideModal } from '@/components/shared/QuickGuideModal'

interface NavItem {
  label: string
  href: string
  visible: boolean
  badgeCount?: number
}

export function AppShell({
  breadcrumb,
  children,
}: {
  breadcrumb?: string
  children: ReactNode
}) {
  const { pathname } = useLocation()
  const { account, role, logout, isLoggingOut } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const canReview = canReviewSubmissions(role)
  const canUpload = canUploadSubmissions(role)
  const reviewQueueQuery = useReviewQueueQuery(canReview)
  const notificationsQuery = useNotificationsQuery()
  const { readSet } = useNotificationReadState(account?.id)
  const holdCount = reviewQueueQuery.data?.length ?? 0
  const unreadCount = (notificationsQuery.data ?? []).filter(
    (n) => !readSet.has(n.id),
  ).length
  const isKnown = isKnownRole(role)

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: `RUANG KERJA · ${formatRoleLabel(role).toUpperCase()}`,
      items: [
        { label: 'Beranda', href: '/dashboard', visible: true },
        { label: 'Pengumpulan Data', href: '/submissions', visible: isKnown },
        {
          label: 'Unggah Dokumen',
          href: '/submissions/new',
          visible: canUpload,
        },
        {
          label: 'Antrian Review',
          href: '/review',
          visible: canReview,
          badgeCount: holdCount > 0 ? holdCount : undefined,
        },
        { label: 'Departemen & PIC', href: '/departments', visible: isKnown },
        { label: 'Kepatuhan Prodi', href: '/coverage', visible: isKnown },
      ],
    },
    {
      title: 'MASTER DATA & MUTU',
      items: [
        { label: 'Program Studi', href: '/programs', visible: isKnown },
        {
          label: 'Kategori Data',
          href: '/master/categories',
          visible: isKnown,
        },
        {
          label: 'Kebutuhan Data',
          href: '/master/requirements',
          visible: isKnown,
        },
        {
          label: 'Periode Pelaporan',
          href: '/master/periods',
          visible: isKnown,
        },
        {
          label: 'Frekuensi',
          href: '/master/frequencies',
          visible: isKnown,
        },
        {
          label: 'Penilaian Mutu (AMI)',
          href: '/scoring',
          visible: isKnown,
        },
      ],
    },
    {
      title: 'ADMINISTRASI',
      items: [
        {
          label: 'Kelola Pengguna',
          href: '/accounts',
          visible: canManageAccounts(role),
        },
        {
          label: 'Riwayat Aktivitas',
          href: '/audit',
          visible: canManageAccounts(role),
        },
      ],
    },
  ]

  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.visible) }))
    .filter((g) => g.items.length > 0)

  const SEGMENT_LABELS: Record<string, string> = {
    dashboard: 'Beranda',
    submissions: 'Pengumpulan Data',
    new: 'Unggah Dokumen',
    review: 'Antrian Review',
    departments: 'Departemen & PIC',
    coverage: 'Kepatuhan Prodi',
    programs: 'Program Studi',
    master: 'Master Data',
    categories: 'Kategori Data',
    requirements: 'Kebutuhan Data',
    periods: 'Periode Pelaporan',
    frequencies: 'Frekuensi',
    scoring: 'Penilaian Mutu (AMI)',
    accounts: 'Kelola Pengguna',
    audit: 'Riwayat Aktivitas',
    profile: 'Profil Saya',
    notifications: 'Notifikasi',
  }

  const computedBreadcrumb =
    breadcrumb ||
    pathname
      .split('/')
      .filter(Boolean)
      .map((s) => {
        if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(s)) return 'Detail'
        return SEGMENT_LABELS[s.toLowerCase()] ?? s.charAt(0).toUpperCase() + s.slice(1)
      })
      .join(' / ') ||
    'Beranda'

  const renderSidebarBody = (inMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-canvas px-4 py-6">
      <div className="px-2 pb-[18px]">
        <BrandLockup
          href="/dashboard"
          subtitle="Universitas Sebelas Maret"
          variant="sidebar"
        />
      </div>

      {account && (
        <div className="mb-5 rounded-[8px] border border-[#DCE7EF] bg-surface-tinted px-3.5 py-3">
          <div className="text-[9.5px] font-bold uppercase tracking-[0.04em] text-brand-teal">
            {formatRoleLabel(role)}
          </div>
          <div className="mt-1 truncate text-[13px] font-bold text-[#1E252B]">
            {account.fullname}
          </div>
          <div className="mt-0.5 truncate text-[10.5px] leading-[1.35] text-[#7A8994]">
            {account.email}
          </div>
        </div>
      )}

      <nav aria-label="Navigasi Utama" className="flex flex-col gap-4">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            <div className="mb-2 px-2.5 text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#8E9CA6]">
              {group.title}
            </div>
            <ul className="m-0 flex list-none flex-col gap-[3px] p-0">
              {group.items.map((item) => {
                const isActive =
                  item.href === '/submissions/new'
                    ? pathname === '/submissions/new'
                    : item.href === '/submissions'
                      ? pathname === '/submissions' ||
                        (pathname.startsWith('/submissions/') &&
                          pathname !== '/submissions/new')
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`)
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={[
                        'flex items-center justify-between rounded-[6px] px-3 py-[9px] text-[12px] transition-colors no-underline',
                        isActive
                          ? 'border border-border-tinted bg-nav-active font-bold text-brand-deep'
                          : 'border border-transparent font-medium text-[#4D5B66] hover:bg-[#EBF2F7] hover:text-brand-deep',
                      ].join(' ')}
                    >
                      <span>{item.label}</span>
                      {typeof item.badgeCount === 'number' && (
                        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-brand-deep px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          {item.badgeCount}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="my-3.5 mx-2 h-px bg-[#E3EBF0]" />

      <ul className="m-0 flex list-none flex-col gap-[3px] p-0">
        <li>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              setGuideOpen(true)
            }}
            className="block w-full rounded-[6px] px-3 py-[9px] text-left text-[12px] font-medium text-[#4D5B66] transition-colors hover:bg-[#EBF2F7] hover:text-brand-deep cursor-pointer"
          >
            Panduan Cepat (?)
          </button>
        </li>
        <li>
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={[
              'block rounded-[6px] px-3 py-[9px] text-[12px] transition-colors no-underline',
              pathname === '/profile'
                ? 'border border-border-tinted bg-nav-active font-bold text-brand-deep'
                : 'border border-transparent font-medium text-[#4D5B66] hover:bg-[#EBF2F7] hover:text-brand-deep',
            ].join(' ')}
          >
            Profil Saya
          </Link>
        </li>
        {(!inMobileDrawer || mobileOpen) && (
          <li>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => {
                void logout()
              }}
              className="block w-full rounded-[6px] px-3 py-[9px] text-left text-[12px] font-semibold text-danger-text transition-colors hover:bg-danger-soft disabled:opacity-55 cursor-pointer"
            >
              {isLoggingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </li>
        )}
      </ul>

      <div className="mt-auto px-2.5 pt-5 text-[10.5px] leading-[1.45] text-[#93A0AA]">
        <div>
          Mode:{' '}
          {canCrudMasterData(role)
            ? 'Kelola Data'
            : isReadOnlyRole(role)
              ? 'Baca Saja'
              : 'Ruang Kerja'}
        </div>
        <div className="mt-0.5">SPM-Prodi &middot; Workspace</div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      <aside className="hidden w-[245px] shrink-0 border-r border-border-default bg-canvas lg:block">
        {renderSidebarBody(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink-primary/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-[280px] max-w-[85vw] flex-col overflow-y-auto border-r border-border-default bg-canvas shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-default bg-canvas/95 px-4 py-3 backdrop-blur-sm">
              <span className="text-[11px] font-bold uppercase tracking-[0.05em] text-ink-subtle">
                Menu Navigasi
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-border-default bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-[#F9FBFD]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2.5 bg-brand-deep px-3.5 py-3 text-[12.5px] text-white shadow-[0_2px_10px_rgba(6,78,115,0.12)] sm:px-4 sm:py-[15px] lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[7px] border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="truncate font-semibold">
              <span className="hidden font-normal text-white/80 sm:inline">
                Penjaminan mutu /{' '}
              </span>
              <span>{computedBreadcrumb}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[12px] font-medium sm:gap-3.5">
            {canReview && holdCount > 0 && (
              <Link
                to="/review"
                className="inline-flex h-8 items-center rounded-[6px] bg-white px-2.5 text-[11px] font-bold text-brand-deep no-underline transition-opacity hover:opacity-90 sm:px-3"
              >
                <span className="hidden sm:inline">Antrian&nbsp;</span>
                Review ({holdCount})
              </Link>
            )}

            {account && (
              <div className="flex items-center gap-3">
                <Link
                  to="/notifications"
                  aria-label="Notifikasi"
                  title="Notifikasi"
                  className="relative inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-white/20 bg-white/10 px-2.5 text-[11.5px] font-semibold text-white no-underline transition-colors hover:bg-white/20 sm:h-8"
                >
                  <Bell className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-white px-1 py-0.2 text-[10px] font-bold text-brand-deep tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <span className="hidden max-w-[240px] truncate md:inline">
                  {account.fullname} &middot; {formatRoleLabel(role)}
                </span>
              </div>
            )}
          </div>
        </header>

        <main className="flex min-w-0 flex-1 flex-col gap-5 px-3.5 pt-5 pb-24 sm:gap-6 sm:px-4 sm:pt-6 lg:px-8 lg:pb-9">
          {children}
        </main>

        <footer className="border-t border-[#EAEFF3] bg-canvas px-4 pt-3.5 pb-20 text-[10.5px] text-[#93A0AA] lg:px-8 lg:pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>SPM-Prodi &middot; Sistem Penjaminan Mutu Program Studi</span>
            <span>Universitas Sebelas Maret</span>
          </div>
        </footer>

        <nav
          aria-label="Navigasi Cepat Mobile"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border-default bg-surface/95 shadow-[0_-4px_16px_rgba(16,42,67,0.06)] backdrop-blur-md lg:hidden"
        >
          <div className="grid grid-cols-5 items-stretch">
            <Link
              to="/dashboard"
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                pathname === '/dashboard'
                  ? 'font-bold text-brand-deep'
                  : 'font-medium text-ink-muted hover:text-brand-deep'
              }`}
            >
              <Home className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            <Link
              to="/submissions"
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                pathname === '/submissions' ||
                (pathname.startsWith('/submissions/') &&
                  pathname !== '/submissions/new')
                  ? 'font-bold text-brand-deep'
                  : 'font-medium text-ink-muted hover:text-brand-deep'
              }`}
            >
              <FileText className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Data</span>
            </Link>

            {canUpload ? (
              <Link
                to="/submissions/new"
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                  pathname === '/submissions/new'
                    ? 'font-bold text-brand-deep'
                    : 'font-medium text-ink-muted hover:text-brand-deep'
                }`}
              >
                <Upload className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Unggah</span>
              </Link>
            ) : (
              <Link
                to="/coverage"
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                  pathname.startsWith('/coverage')
                    ? 'font-bold text-brand-deep'
                    : 'font-medium text-ink-muted hover:text-brand-deep'
                }`}
              >
                <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Kepatuhan</span>
              </Link>
            )}

            {canReview ? (
              <Link
                to="/review"
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                  pathname.startsWith('/review')
                    ? 'font-bold text-brand-deep'
                    : 'font-medium text-ink-muted hover:text-brand-deep'
                }`}
              >
                <span className="relative">
                  <ClipboardCheck
                    className="h-[18px] w-[18px]"
                    aria-hidden="true"
                  />
                  {holdCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-brand-deep px-1 text-[9px] font-bold text-white tabular-nums">
                      {holdCount > 99 ? '99+' : holdCount}
                    </span>
                  )}
                </span>
                <span>Review</span>
              </Link>
            ) : (
              <Link
                to="/scoring"
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] no-underline transition-colors ${
                  pathname.startsWith('/scoring')
                    ? 'font-bold text-brand-deep'
                    : 'font-medium text-ink-muted hover:text-brand-deep'
                }`}
              >
                <BarChart3 className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>AMI</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] font-medium text-ink-muted transition-colors hover:text-brand-deep cursor-pointer"
            >
              <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>
      <QuickGuideModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
      />
    </div>
  )
}
