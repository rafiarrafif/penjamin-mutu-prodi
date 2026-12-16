'use client'

import { RefreshCw, Trash2, X } from 'lucide-react'
import type { Account } from '@/lib/api/schemas/session'
import { formatRoleLabel } from '@/features/session/rbac'

interface AccountDetailPanelProps {
  account: Account
  canManage: boolean
  canApprove: boolean
  canReactivate: boolean
  onClose: () => void
  onEdit: (a: Account) => void
  onDelete: (a: Account) => void
  onPurge: (a: Account) => void
  onApprove: (a: Account) => void
  onReactivate: (a: Account) => void
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  try {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    // Check if same date (today)
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()

    // Check if yesterday
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear()

    if (isToday) return 'Hari ini'
    if (isYesterday) return 'Kemarin'
    if (diffDays > 0 && diffDays < 7) return `${diffDays} hari lalu`

    // Fall back to standard format for older dates
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

function StatusBadge({ account }: { account: Account }) {
  if (account.deletedAt) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-danger-border bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger-text">
        Dihapus
      </span>
    )
  }
  if (!account.isVerified) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning-text">
        Belum Verifikasi
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-success-border bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success-text">
      Aktif
    </span>
  )
}

export function AccountDetailPanel({
  account,
  canManage,
  canApprove,
  canReactivate,
  onClose,
  onEdit,
  onDelete,
  onPurge,
  onApprove,
  onReactivate,
}: AccountDetailPanelProps) {
  const isDeleted = Boolean(account.deletedAt)
  const isUnverified = !account.isVerified && !isDeleted
  const isDirectorAccount = account.role.toLowerCase() === 'director'

  const fields: { label: string; value: string }[] = [
    { label: 'ID', value: account.id },
    { label: 'Email', value: account.email },
    { label: 'Peran', value: formatRoleLabel(account.role) },
    {
      label: 'Jenis Kelamin',
      value: account.sex === 'male' ? 'Laki-laki' : account.sex === 'female' ? 'Perempuan' : account.sex ?? '—',
    },
    { label: 'NIP', value: account.nip ?? '—' },
    { label: 'No. Telepon', value: (account.phoneNo ?? account.phone_no) ?? '—' },
    { label: 'Alamat', value: account.address ?? '—' },
    { label: 'Dibuat', value: formatDate(account.createdAt) },
    { label: 'Diperbarui', value: formatDate(account.updatedAt) },
    ...(isDeleted
      ? [{ label: 'Dihapus pada', value: formatDate(account.deletedAt) }]
      : []),
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-ink-primary/30 sm:items-start"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[420px] flex-col overflow-y-auto bg-surface shadow-[−4px_0_24px_rgba(15,23,42,0.12)] sm:rounded-l-[12px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border-default px-5 py-4">
          <div className="min-w-0 flex-1 pr-3">
            <div className="truncate text-[15px] font-bold text-ink-primary">
              {account.fullname}
            </div>
            <div className="mt-0.5 truncate font-mono text-[12px] text-ink-muted">
              {account.email}
            </div>
            <div className="mt-1.5">
              <StatusBadge account={account} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-[6px] text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
            aria-label="Tutup panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Detail fields */}
        <div className="flex-1 px-5 py-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-[12.5px]">
            {fields.map((f) => (
              <div key={f.label} className="contents">
                <dt className="font-semibold text-ink-secondary whitespace-nowrap">{f.label}</dt>
                <dd className="min-w-0 break-all text-ink-primary font-mono text-[12px]">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Actions */}
        {canManage && (
          <div className="border-t border-border-default px-5 py-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-subtle mb-3">
              Tindakan
            </div>

            {isDeleted ? (
              <>
                {/* Reactivate */}
                {canReactivate && (
                  <button
                    type="button"
                    onClick={() => onReactivate(account)}
                    className="flex w-full items-center gap-2.5 rounded-[8px] border border-border-default bg-surface px-3.5 py-2.5 text-left text-[13px] font-medium text-ink-primary hover:bg-surface-subtle"
                  >
                    <RefreshCw className="h-4 w-4 flex-shrink-0 text-brand-action" />
                    <div>
                      <div className="font-semibold">Aktifkan Kembali</div>
                      <div className="text-[11.5px] text-ink-muted">
                        Pulihkan akun yang sudah dihapus
                      </div>
                    </div>
                  </button>
                )}
                {/* Purge */}
                {canReactivate && (
                  <button
                    type="button"
                    onClick={() => onPurge(account)}
                    className="flex w-full items-center gap-2.5 rounded-[8px] border border-danger-border bg-danger-soft px-3.5 py-2.5 text-left text-[13px] font-medium text-danger-text hover:brightness-95"
                  >
                    <Trash2 className="h-4 w-4 flex-shrink-0" />
                    <div>
                      <div className="font-semibold">Hapus Permanen</div>
                      <div className="text-[11.5px] opacity-80">
                        Tidak dapat dibatalkan
                      </div>
                    </div>
                  </button>
                )}
              </>
            ) : (
              <>
                {/* Edit */}
                <button
                  type="button"
                  onClick={() => onEdit(account)}
                  className="flex w-full items-center gap-2.5 rounded-[8px] border border-border-default bg-surface px-3.5 py-2.5 text-left text-[13px] font-medium text-ink-primary hover:bg-surface-subtle"
                >
                  <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <div>
                    <div className="font-semibold">Edit Akun</div>
                    <div className="text-[11.5px] text-ink-muted">
                      Ubah informasi akun
                    </div>
                  </div>
                </button>
                {/* Approve provision */}
                {isUnverified && canApprove && (
                  <button
                    type="button"
                    onClick={() => onApprove(account)}
                    className="flex w-full items-center gap-2.5 rounded-[8px] border border-success-border bg-success-soft px-3.5 py-2.5 text-left text-[13px] font-medium text-success-text hover:brightness-95"
                  >
                    <div className="h-4 w-4 flex-shrink-0 font-bold">✓</div>
                    <div>
                      <div className="font-semibold">Setujui Akun</div>
                      <div className="text-[11.5px] opacity-80">
                        Aktifkan akun belum terverifikasi
                      </div>
                    </div>
                  </button>
                )}
                {/* Soft delete */}
                {!isDirectorAccount && (
                  <button
                    type="button"
                    onClick={() => onDelete(account)}
                    className="flex w-full items-center gap-2.5 rounded-[8px] border border-danger-border bg-danger-soft px-3.5 py-2.5 text-left text-[13px] font-medium text-danger-text hover:brightness-95"
                  >
                    <Trash2 className="h-4 w-4 flex-shrink-0" />
                    <div>
                      <div className="font-semibold">Hapus Akun</div>
                      <div className="text-[11.5px] opacity-80">
                        Soft-delete, masih bisa dipulihkan
                      </div>
                    </div>
                  </button>
                )}
                {isDirectorAccount && (
                  <p className="text-[12px] text-ink-muted">
                    Akun Direktur tidak dapat dihapus melalui rute ini.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
