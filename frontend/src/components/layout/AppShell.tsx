'use client'

import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell } from 'lucide-react'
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
        { label: 'Dashboard', href: '/dashboard', visible: true },
        { label: 'Submissions', href: '/submissions', visible: isKnown },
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
        { label: 'Departemen', href: '/departments', visible: isKnown },
        { label: 'Monitoring Coverage', href: '/coverage', visible: isKnown },
      ],
    },
    {
      title: 'MASTER DOKUMEN',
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
          label: 'Scoring & Penilaian',
          href: '/scoring',
          visible: isKnown,
        },
      ],
    },
    {
      title: 'ADMINISTRASI',
      items: [
        {
          label: 'Akun & Provisi',
          href: '/accounts',
          visible: canManageAccounts(role),
        },
        {
          label: 'Audit & Log',
          href: '/audit',
          visible: canManageAccounts(role),
        },
      ],
    },
  ]

  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.visible) }))
    .filter((g) => g.items.length > 0)

  const computedBreadcrumb =
    breadcrumb ||
    pathname
      .split('/')
      .filter(Boolean)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' / ') ||
    'Dashboard'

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
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink-primary/35"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[264px] max-w-[82vw] overflow-y-auto border-r border-border-default bg-canvas shadow-xl">
            <div className="flex items-center justify-end border-b border-border-default px-3 py-2">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded px-2 py-1 text-[12px] font-medium text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                Tutup
              </button>
            </div>
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-[#F9FBFD]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-brand-deep px-4 py-[15px] text-[12.5px] text-white lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-white/25 bg-white/10 text-white hover:bg-white/20 lg:hidden cursor-pointer"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2.5 4.5H13.5M2.5 8H13.5M2.5 11.5H13.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div className="truncate font-semibold">
              Penjaminan mutu / {computedBreadcrumb}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4 text-[12px] font-medium">
            {canReview && holdCount > 0 && (
              <Link
                to="/review"
                className="inline-flex items-center rounded-[5px] bg-white px-3 py-1 text-[11px] font-bold text-brand-deep no-underline transition-opacity hover:opacity-90"
              >
                Antrian Review ({holdCount})
              </Link>
            )}

            {account && (
              <div className="flex items-center gap-3">
                <Link
                  to="/notifications"
                  aria-label="Notifikasi"
                  title="Notifikasi"
                  className="relative inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-2.5 text-[11.5px] font-semibold text-white no-underline transition-colors hover:bg-white/20"
                >
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-white px-1 py-0.2 text-[10px] font-bold text-brand-deep tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <span className="max-w-[240px] truncate">
                  {account.fullname} &middot; {formatRoleLabel(role)}
                </span>
              </div>
            )}
          </div>
        </header>

        <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-6 pb-9 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-[#EAEFF3] bg-canvas px-4 py-3.5 text-[10.5px] text-[#93A0AA] lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>SPM-Prodi &middot; Sistem Penjaminan Mutu Program Studi</span>
            <span>Universitas Sebelas Maret</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
