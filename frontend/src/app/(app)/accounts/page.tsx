'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import UserDetailModal from '@/components/accounts/UserDetailModal'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { RoleGate } from '@/components/shared/RoleGate'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import {
  DangerBanner,
  InfoBanner,
  SuccessBanner,
} from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  parseBulkApproveEmails,
  useBulkApproveMutation,
  type BulkApproveRowResult,
} from '@/features/derived/use-derived'
import {
  useSessionAccountCache,
  useSoftDeletedAccounts,
} from '@/features/accounts/account-cache'
import {
  useAllAccountsQuery,
  useApproveProvisionMutation,
  useCreateAccountMutation,
  useDeleteFromAdminMutation,
  useRestoreAccountMutation,
  useSoftDeletedAccountsQuery,
  type AccountDeleteMode,
} from '@/features/accounts/use-accounts'
import type { Account } from '@/lib/api/schemas/session'
import {
  canApproveAccount,
  canChangeRole,
  canEditOrDeleteAccountRow,
  canManageAccounts,
  formatRoleLabel,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  ApprovalProvisionFormSchema,
  CreateAccountFormSchema,
  type ApprovalProvisionFormValues,
  type CreateAccountFormValues,
} from '@/lib/api/schemas/account'

type TabId = 'list' | 'create' | 'approve'

export default function AccountsPage() {
  const { account: currentAccount, role } = useSession()
  const { showToast } = useToast()
  const cachedAccounts = useSessionAccountCache()
  const softDeletedFromCache = useSoftDeletedAccounts()
  const softDeletedQuery = useSoftDeletedAccountsQuery()
  const allAccountsQuery = useAllAccountsQuery()

  const [tab, setTab] = useState<TabId>('list')
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('')
  const [banner, setBanner] = useState<{
    kind: 'success' | 'info' | 'error'
    title: string
    description: string
  } | null>(null)
  const [lastCreatedEmail, setLastCreatedEmail] = useState<string | null>(null)

  const [deleteEmailInput, setDeleteEmailInput] = useState('')
  const [deleteMode, setDeleteMode] = useState<AccountDeleteMode>('soft')
  const [deleteTargetAccount, setDeleteTargetAccount] =
    useState<Account | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [detailUser, setDetailUser] = useState<Account | null>(null)
  const [detailIsSoftDeleted, setDetailIsSoftDeleted] = useState(false)
  const [bulkEmailsInput, setBulkEmailsInput] = useState('')
  const [bulkResults, setBulkResults] = useState<BulkApproveRowResult[] | null>(
    null,
  )
  const [bulkCreateCsv, setBulkCreateCsv] = useState('')
  const [bulkCreatePending, setBulkCreatePending] = useState(false)
  const [bulkCreateResults, setBulkCreateResults] = useState<
    Array<{ row: number; email: string; ok: boolean; message: string }> | null
  >(null)

  const createMut = useCreateAccountMutation()
  const deleteMut = useDeleteFromAdminMutation()
  const restoreMut = useRestoreAccountMutation()
  const approveMut = useApproveProvisionMutation()
  const bulkApproveMut = useBulkApproveMutation()

  const createForm = useForm<CreateAccountFormValues>({
    resolver: zodResolver(CreateAccountFormSchema),
    defaultValues: {
      fullname: '',
      email: '',
      role: 'lecturer',
      sex: 'male',
      phone_no: '',
      address: '',
    },
  })

  const approveForm = useForm<ApprovalProvisionFormValues>({
    resolver: zodResolver(ApprovalProvisionFormSchema),
    defaultValues: { email: '' },
  })

  if (!canManageAccounts(role)) {
    return (
      <Card padding="lg" className="mx-auto my-8 max-w-[560px]">
        <span className="inline-flex rounded-full bg-danger-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-danger-text">
          403 &middot; Akses Terbatas
        </span>
        <CardTitle className="mt-3 text-[18px]">
          Hanya Admin atau Direktur yang dapat mengelola akun
        </CardTitle>
        <CardDescription className="mt-1">
          Peran Anda saat ini adalah {formatRoleLabel(role)}.
        </CardDescription>
      </Card>
    )
  }

  const isDirector = canChangeRole(role)

  async function handleCreate(values: CreateAccountFormValues) {
    setBanner(null)
    try {
      const res = await createMut.mutateAsync({
        fullname: values.fullname,
        email: values.email,
        role: values.role,
        sex: values.sex,
        ...(values.phone_no ? { phone_no: values.phone_no } : {}),
        ...(values.address ? { address: values.address } : {}),
      })
      setLastCreatedEmail(values.email)
      setBanner({
        kind: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      createForm.reset()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          createForm.setError(k as keyof CreateAccountFormValues, {
            message: msg,
          })
        }
        const desc =
          err.status === 409 ? 'Email sudah dipakai oleh akun lain.' : err.description
        setBanner({ kind: 'error', title: err.title, description: desc })
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  async function handleConfirmDelete() {
    setBanner(null)
    try {
      const res = await deleteMut.mutateAsync({
        email: deleteEmailInput.trim(),
        account_id: deleteTargetAccount?.id,
        mode: deleteMode,
        account: deleteTargetAccount ?? undefined,
      })
      setDeleteTargetAccount(null)
      setBanner({
        kind: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      setDeleteEmailInput('')
      setDeleteDialogOpen(false)
    } catch (err) {
      setDeleteDialogOpen(false)
      if (err instanceof ApiError) {
        setBanner({
          kind: 'error',
          title: err.title,
          description: err.description,
        })
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  async function handleApprove(values: ApprovalProvisionFormValues) {
    setBanner(null)
    try {
      const res = await approveMut.mutateAsync(values.email)
      const alreadyVerified = res.status === 201
      setBanner({
        kind: alreadyVerified ? 'info' : 'success',
        title: res.message.title,
        description: alreadyVerified
          ? 'Akun sudah berstatus terverifikasi sebelumnya.'
          : res.message.description,
      })
      showToast({
        variant: alreadyVerified ? 'info' : 'success',
        title: res.message.title,
        description: alreadyVerified
          ? 'Akun sudah terverifikasi sebelumnya.'
          : res.message.description,
      })
      approveForm.reset()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          approveForm.setError(k as keyof ApprovalProvisionFormValues, {
            message: msg,
          })
        }
        setBanner({
          kind: 'error',
          title: err.title,
          description: err.description,
        })
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  async function copyText(text: string, label: string) {
    await navigator.clipboard.writeText(text)
    showToast({
      variant: 'success',
      title: `${label} disalin`,
      description: text,
    })
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Manajemen Akun & Provisi"
        description="Buat, edit, hapus akun pengguna, serta persetujuan provisi oleh Direktur."
        backHref="/dashboard"
        backLabel="Kembali ke Dashboard"
        actions={
          <SegmentedTabs
            value={tab}
            onChange={(next) => {
              setTab(next)
              setBanner(null)
            }}
            items={[
              { id: 'list', label: 'Semua User' },
              { id: 'create', label: 'Buat User' },
              ...(canApproveAccount(role)
                ? [{ id: 'approve' as const, label: 'Verifikasi User' }]
                : []),
            ]}
          />
        }
      />

      <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11.5px] leading-[1.5] text-[#6E7E8A]">
        <strong className="mb-0.5 block text-[12px] font-bold text-ink-secondary">
          Direktori akun terderivasi
        </strong>
        Daftar akun pada panel kanan dirangkum otomatis dari profil sesi,
        keanggotaan departemen, serta operasi buat/edit akun selama sesi aktif.
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card padding="lg">
          {tab === 'list' && (() => {
            const softDeletedMap = new Map<string, Account>()
            for (const s of softDeletedFromCache) {
              softDeletedMap.set((s.email || s.id).toLowerCase(), s)
            }
            for (const s of softDeletedQuery.data ?? []) {
              softDeletedMap.set((s.email || s.id).toLowerCase(), s)
            }
            const mergedMap = new Map<string, Account>()
            if (currentAccount) {
              mergedMap.set(
                (currentAccount.email || currentAccount.id).toLowerCase(),
                currentAccount,
              )
            }
            for (const a of cachedAccounts) {
              mergedMap.set((a.email || a.id).toLowerCase(), a)
            }
            for (const a of allAccountsQuery.data ?? []) {
              const key = (a.email || a.id).toLowerCase()
              if (a.deleted_at) {
                softDeletedMap.set(key, a)
                mergedMap.delete(key)
              } else if (!softDeletedMap.has(key)) {
                mergedMap.set(key, a)
              }
            }
            const q = userSearch.trim().toLowerCase()
            const filterFn = (u: Account) => {
              if (
                userRoleFilter &&
                u.role?.toLowerCase() !== userRoleFilter.toLowerCase()
              ) {
                return false
              }
              if (!q) return true
              return (
                u.fullname.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.id.toLowerCase().includes(q)
              )
            }
            const filteredUsers = Array.from(mergedMap.values()).filter(filterFn)
            const softDeletedUsers = Array.from(softDeletedMap.values()).filter(
              filterFn,
            )

            const openDetailForUser = (u: Account, softDeleted = false) => {
              setDetailUser(u)
              setDetailIsSoftDeleted(softDeleted)
            }

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Semua User Aktif ({filteredUsers.length})</CardTitle>
                    <CardDescription className="mt-0.5">
                      Klik baris user untuk melihat detail, mengedit, atau melakukan soft delete.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void allAccountsQuery.refetch()}
                    isLoading={allAccountsQuery.isFetching}
                  >
                    Muat Ulang
                  </Button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <input
                    type="search"
                    aria-label="Cari user berdasarkan nama atau email"
                    placeholder="Cari nama, email, atau UUID..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="h-9 flex-1 rounded-[6px] border border-border-default bg-white px-3 text-[13px] outline-none focus:border-brand-teal"
                  />
                  <select
                    aria-label="Filter role user"
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="h-9 rounded-[6px] border border-border-default bg-white px-3 text-[13px]"
                  >
                    <option value="">Semua Role</option>
                    <option value="director">Direktur</option>
                    <option value="admin">Admin</option>
                    <option value="verificator">Verifikator</option>
                    <option value="lecturer">Dosen</option>
                  </select>
                </div>

                <div className="mt-4 overflow-x-auto rounded-[8px] border border-border-default">
                  <table className="w-full border-collapse text-left text-[12.5px]">
                    <thead>
                      <tr className="bg-table-head font-bold text-ink-primary">
                        <th className="px-3.5 py-2.5">Nama &amp; Email</th>
                        <th className="px-3.5 py-2.5">Role</th>
                        <th className="px-3.5 py-2.5">Status</th>
                        <th className="px-3.5 py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E9EFF4]">
                      {filteredUsers.map((u) => {
                        const editable = canEditOrDeleteAccountRow(role, u.role)
                        return (
                          <tr
                            key={u.id}
                            className="cursor-pointer hover:bg-surface-tinted/50"
                            onClick={() => openDetailForUser(u, false)}
                          >
                            <td className="px-3.5 py-2.5">
                              <div className="font-semibold text-ink-primary">
                                {u.fullname}
                              </div>
                              <div className="text-[11.5px] text-ink-muted">
                                {u.email}
                              </div>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold">
                                {formatRoleLabel(u.role)}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                  u.is_verified
                                    ? 'bg-success-soft text-success-text'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {u.is_verified ? 'Terverifikasi' : 'Belum Verifikasi'}
                              </span>
                            </td>
                            <td
                              className="px-3.5 py-2.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openDetailForUser(u, false)}
                                >
                                  Cek Detail
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-6 text-center text-[13px] text-ink-muted"
                          >
                            Tidak ada user aktif yang cocok dengan pencarian.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 border-t border-border-default pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>
                        Akun Terhapus / Nonaktif (Soft Delete) ({softDeletedUsers.length})
                      </CardTitle>
                      <CardDescription className="mt-0.5">
                        Akun yang telah di-soft delete dapat diaktifkan kembali atau dihapus permanen.
                      </CardDescription>
                    </div>
                  </div>

                  <div className="mt-3 overflow-x-auto rounded-[8px] border border-border-default">
                    <table className="w-full border-collapse text-left text-[12.5px]">
                      <thead>
                        <tr className="bg-table-head font-bold text-ink-primary">
                          <th className="px-3.5 py-2.5">Nama &amp; Email</th>
                          <th className="px-3.5 py-2.5">Role</th>
                          <th className="px-3.5 py-2.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E9EFF4]">
                        {softDeletedUsers.map((u) => (
                          <tr
                            key={u.id}
                            className="cursor-pointer bg-slate-50/70 hover:bg-slate-100/80"
                            onClick={() => openDetailForUser(u, true)}
                          >
                            <td className="px-3.5 py-2.5">
                              <div className="font-semibold text-ink-secondary">
                                {u.fullname}
                              </div>
                              <div className="text-[11.5px] text-ink-muted">
                                {u.email}
                              </div>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold">
                                {formatRoleLabel(u.role)}
                              </span>
                            </td>
                            <td
                              className="px-3.5 py-2.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openDetailForUser(u, true)}
                                >
                                  Cek Detail
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  isLoading={restoreMut.isPending}
                                  onClick={() => {
                                    void restoreMut
                                      .mutateAsync(u.email)
                                      .then(() => {
                                        showToast({
                                          variant: 'success',
                                          title: 'Akun diaktifkan kembali',
                                          description: `${u.email} kini aktif kembali.`,
                                        })
                                      })
                                  }}
                                >
                                  Aktifkan Kembali
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="danger-outline"
                                  onClick={() => {
                                    setDeleteTargetAccount(u)
                                    setDeleteEmailInput(u.email)
                                    setDeleteMode('permanent')
                                    setDeleteDialogOpen(true)
                                  }}
                                >
                                  Hapus Permanen
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {softDeletedUsers.length === 0 && (
                          <tr>
                            <td
                              colSpan={3}
                              className="px-4 py-5 text-center text-[12.5px] text-ink-muted"
                            >
                              Belum ada akun yang di-soft delete.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )
          })()}

          {tab === 'create' && (
            <>
              <CardTitle>Buat Akun Baru</CardTitle>
              <CardDescription className="mt-0.5">
                Akun baru berstatus belum terverifikasi hingga disetujui oleh
                Direktur.
              </CardDescription>

              <form
                onSubmit={createForm.handleSubmit((v) => void handleCreate(v))}
                className="mt-4 flex flex-col gap-3.5"
              >
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FormField
                    label="Nama Lengkap"
                    required
                    maxLength={255}
                    error={createForm.formState.errors.fullname?.message}
                    {...createForm.register('fullname')}
                  />
                  <FormField
                    label="Email Google"
                    type="email"
                    required
                    maxLength={255}
                    error={createForm.formState.errors.email?.message}
                    {...createForm.register('email')}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <SelectField
                    label="Peran"
                    required
                    error={createForm.formState.errors.role?.message}
                    options={[
                      { value: 'lecturer', label: 'Dosen (lecturer)' },
                      {
                        value: 'verificator',
                        label: 'Verifikator (verificator)',
                      },
                      { value: 'admin', label: 'Admin (admin)' },
                      { value: 'director', label: 'Direktur (director)' },
                    ]}
                    {...createForm.register('role')}
                  />
                  <SelectField
                    label="Jenis Kelamin"
                    required
                    error={createForm.formState.errors.sex?.message}
                    options={[
                      { value: 'male', label: 'Laki-laki (male)' },
                      { value: 'female', label: 'Perempuan (female)' },
                    ]}
                    {...createForm.register('sex')}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FormField
                    label="Nomor Telepon"
                    maxLength={15}
                    placeholder="Opsional (maks. 15)"
                    error={createForm.formState.errors.phone_no?.message}
                    {...createForm.register('phone_no')}
                  />
                  <FormField
                    label="Alamat"
                    maxLength={255}
                    placeholder="Opsional (maks. 255)"
                    error={createForm.formState.errors.address?.message}
                    {...createForm.register('address')}
                  />
                </div>

                {banner?.kind === 'error' && (
                  <DangerBanner title={banner.title}>
                    {banner.description}
                  </DangerBanner>
                )}
                {banner?.kind === 'success' && (
                  <SuccessBanner title={banner.title}>
                    {banner.description}
                    {lastCreatedEmail && (
                      <div className="mt-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            void copyText(lastCreatedEmail, 'Email akun')
                          }}
                        >
                          Salin Email untuk Direktur ({lastCreatedEmail})
                        </Button>
                      </div>
                    )}
                  </SuccessBanner>
                )}

                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={createMut.isPending}
                    loadingText="Membuat Akun..."
                  >
                    Buat Akun
                  </Button>
                </div>
              </form>

              <div className="mt-6 border-t border-border-default pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-ink-primary">
                      Buat Akun Massal (Bulk CSV)
                    </h3>
                    <p className="text-[12px] text-ink-muted">
                      Format CSV: <code>fullname,email,role,sex,phone_no,address</code> (role: lecturer/verificator/admin/director, sex: male/female).
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const tpl =
                        'fullname,email,role,sex,phone_no,address\nDr. Budi Santoso,budi@staff.uns.ac.id,lecturer,male,08123456789,Surakarta\n'
                      const blob = new Blob([tpl], {
                        type: 'text/csv;charset=utf-8;',
                      })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = 'template-bulk-akun-simutu.csv'
                      a.click()
                      URL.revokeObjectURL(url)
                    }}
                  >
                    Unduh Template CSV
                  </Button>
                </div>

                <div className="mt-3 space-y-2.5">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    aria-label="Unggah file CSV akun"
                    className="block text-[12px] text-ink-secondary file:mr-3 file:rounded-[6px] file:border file:border-border-default file:bg-surface-subtle file:px-3 file:py-1.5 file:text-[12px] file:font-semibold"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      void file.text().then((txt) => setBulkCreateCsv(txt))
                    }}
                  />
                  <textarea
                    rows={4}
                    className="w-full rounded-[6px] border border-border-default bg-white p-2.5 font-mono text-[12px]"
                    placeholder={
                      'fullname,email,role,sex,phone_no,address\nDr. Budi Santoso,budi@staff.uns.ac.id,lecturer,male,08123456789,Surakarta'
                    }
                    value={bulkCreateCsv}
                    onChange={(e) => setBulkCreateCsv(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    isLoading={bulkCreatePending}
                    loadingText="Memproses CSV..."
                    disabled={!bulkCreateCsv.trim()}
                    onClick={() => {
                      void (async () => {
                        setBulkCreatePending(true)
                        const lines = bulkCreateCsv
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean)
                        const results: Array<{
                          row: number
                          email: string
                          ok: boolean
                          message: string
                        }> = []
                        for (let i = 0; i < lines.length; i++) {
                          const line = lines[i]
                          if (
                            i === 0 &&
                            line.toLowerCase().includes('fullname') &&
                            line.toLowerCase().includes('email')
                          ) {
                            continue
                          }
                          const cols = line.split(',').map((c) => c.trim())
                          const [fullname, email, rRole, sex, phone_no, address] =
                            cols
                          const parsed = CreateAccountFormSchema.safeParse({
                            fullname: fullname || '',
                            email: email || '',
                            role: (rRole || 'lecturer').toLowerCase(),
                            sex: (sex || 'male').toLowerCase(),
                            phone_no: phone_no || '',
                            address: address || '',
                          })
                          if (!parsed.success) {
                            results.push({
                              row: i + 1,
                              email: email || '-',
                              ok: false,
                              message:
                                parsed.error.issues[0]?.message ??
                                'Format baris tidak valid',
                            })
                            continue
                          }
                          try {
                            await createMut.mutateAsync({
                              fullname: parsed.data.fullname,
                              email: parsed.data.email,
                              role: parsed.data.role,
                              sex: parsed.data.sex,
                              ...(parsed.data.phone_no
                                ? { phone_no: parsed.data.phone_no }
                                : {}),
                              ...(parsed.data.address
                                ? { address: parsed.data.address }
                                : {}),
                            })
                            results.push({
                              row: i + 1,
                              email: parsed.data.email,
                              ok: true,
                              message: 'Akun berhasil dibuat',
                            })
                          } catch (err) {
                            results.push({
                              row: i + 1,
                              email: parsed.data.email,
                              ok: false,
                              message:
                                err instanceof ApiError
                                  ? err.description || err.title
                                  : 'Gagal membuat akun',
                            })
                          }
                        }
                        setBulkCreateResults(results)
                        setBulkCreatePending(false)
                      })()
                    }}
                  >
                    Proses Bulk CSV Akun
                  </Button>

                  {bulkCreateResults && (
                    <div className="max-h-48 divide-y divide-border-default overflow-y-auto rounded-[6px] border border-border-default text-[12px]">
                      {bulkCreateResults.map((res) => (
                        <div
                          key={`${res.row}-${res.email}`}
                          className="flex items-center justify-between gap-2 px-3 py-1.5"
                        >
                          <span className="font-mono">
                            Baris {res.row} ({res.email})
                          </span>
                          <span
                            className={
                              res.ok ? 'text-emerald-700' : 'text-red-600'
                            }
                          >
                            {res.message}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'approve' && (
            <RoleGate min="director">
              <CardTitle>Persetujuan Provisi Akun (Direktur)</CardTitle>
              <CardDescription className="mt-0.5">
                Setujui akun baru agar status verifikasinya aktif.
              </CardDescription>

              <form
                onSubmit={approveForm.handleSubmit((v) =>
                  void handleApprove(v),
                )}
                className="mt-4 flex flex-col gap-3.5"
              >
                <FormField
                  label="Email Akun"
                  type="email"
                  required
                  maxLength={255}
                  placeholder="dosen@kampus.ac.id"
                  error={approveForm.formState.errors.email?.message}
                  {...approveForm.register('email')}
                />

                {banner?.kind === 'error' && (
                  <DangerBanner title={banner.title}>
                    {banner.description}
                  </DangerBanner>
                )}
                {banner?.kind === 'info' && (
                  <InfoBanner title={banner.title}>
                    {banner.description}
                  </InfoBanner>
                )}
                {banner?.kind === 'success' && (
                  <SuccessBanner title={banner.title}>
                    {banner.description}
                  </SuccessBanner>
                )}

                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={approveMut.isPending}
                    loadingText="Memverifikasi..."
                  >
                    Setujui Akun
                  </Button>
                </div>
              </form>

              <div className="mt-6 border-t border-border-default pt-5">
                <CardTitle>Bulk Approve (Maksimal 50 Email)</CardTitle>
                <CardDescription className="mt-0.5">
                  Masukkan daftar email (pisahkan dengan baris baru atau koma)
                  untuk diproses berurutan secara idempoten.
                </CardDescription>

                <div className="mt-3 flex flex-col gap-3">
                  <TextareaField
                    label="Daftar Email Akun"
                    placeholder={'dosen1@kampus.ac.id\ndosen2@kampus.ac.id'}
                    value={bulkEmailsInput}
                    onChange={(e) => setBulkEmailsInput(e.target.value)}
                    helperText="Maksimal 50 email per proses. Status 200 = baru disetujui, 201 = sudah terverifikasi, 404 = tidak ditemukan."
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-ink-muted">
                      Terdeteksi:{' '}
                      {parseBulkApproveEmails(bulkEmailsInput).length} email
                      unik
                    </span>
                    <Button
                      variant="deep"
                      isLoading={bulkApproveMut.isPending}
                      loadingText="Memproses Bulk Approve..."
                      disabled={
                        parseBulkApproveEmails(bulkEmailsInput).length === 0
                      }
                      onClick={async () => {
                        const emails = parseBulkApproveEmails(bulkEmailsInput)
                        if (emails.length > 50) {
                          showToast({
                            variant: 'error',
                            title: 'Melebihi batas 50 email',
                            description:
                              'Kurangi jumlah email menjadi maksimal 50 per proses.',
                          })
                          return
                        }
                        const res = await bulkApproveMut.mutateAsync(emails)
                        setBulkResults(res)
                        showToast({
                          variant: 'success',
                          title: 'Bulk approve selesai',
                          description: `${res.length} email selesai diproses.`,
                        })
                      }}
                    >
                      Jalankan Bulk Approve
                    </Button>
                  </div>

                  {bulkResults && bulkResults.length > 0 && (
                    <div className="overflow-x-auto rounded-[6px] border border-border-default">
                      <table className="w-full border-collapse text-left text-[12px]">
                        <thead>
                          <tr className="bg-table-head font-bold text-ink-primary">
                            <th className="px-3.5 py-2.5">Email</th>
                            <th className="px-3.5 py-2.5">Kode</th>
                            <th className="px-3.5 py-2.5">Hasil</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E9EFF4]">
                          {bulkResults.map((row) => (
                            <tr key={row.email}>
                              <td className="px-3 py-2 font-medium text-ink-primary">
                                {row.email}
                              </td>
                              <td className="px-3 py-2 font-mono">
                                {row.status}
                              </td>
                              <td className="px-3 py-2 text-ink-secondary">
                                {row.outcome === 'verified' && (
                                  <span className="mr-1.5 rounded bg-success-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-success-text">
                                    Diverifikasi
                                  </span>
                                )}
                                {row.outcome === 'already_verified' && (
                                  <span className="mr-1.5 rounded bg-surface-subtle px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-secondary">
                                    Sudah Terverifikasi
                                  </span>
                                )}
                                {row.outcome === 'not_found' && (
                                  <span className="mr-1.5 rounded bg-danger-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-danger-text">
                                    Tidak Ditemukan
                                  </span>
                                )}
                                {row.outcome === 'error' && (
                                  <span className="mr-1.5 rounded bg-danger-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-danger-text">
                                    Gagal
                                  </span>
                                )}
                                <span>{row.message}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </RoleGate>
          )}
        </Card>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardTitle>Cache Akun Sesi Ini ({cachedAccounts.length})</CardTitle>
            <CardDescription className="mt-0.5">
              Akun yang dibuat atau diubah selama sesi ini tersimpan di memori
              klien untuk dipilih ulang dengan cepat.
            </CardDescription>

            <div className="mt-3">
              {cachedAccounts.length === 0 ? (
                <EmptyState
                  title="Belum ada akun di cache"
                  description="Buat atau edit akun untuk melihatnya tersimpan di sini."
                />
              ) : (
                <ul className="flex flex-col gap-2">
                  {cachedAccounts.map((acc) => {
                    const editable = canEditOrDeleteAccountRow(role, acc.role)
                    return (
                      <li
                        key={acc.id}
                        className="rounded-[6px] border border-border-default bg-surface-tinted px-3 py-2.5 text-[12px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-ink-primary">
                            {acc.fullname}
                          </strong>
                          <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10.5px] font-semibold">
                            {formatRoleLabel(acc.role)}
                          </span>
                        </div>
                        <div className="truncate text-ink-muted">
                          {acc.email}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              void copyText(acc.id, 'UUID')
                            }}
                          >
                            Salin UUID
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              void copyText(acc.email, 'Email')
                            }}
                          >
                            Salin Email
                          </Button>
                          {editable && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setDetailUser(acc)
                                setDetailIsSoftDeleted(false)
                              }}
                            >
                              Cek Detail
                            </Button>
                          )}
                          {editable && (
                            <Button
                              size="sm"
                              variant="danger-outline"
                              onClick={() => {
                                setDeleteTargetAccount(acc)
                                setDeleteEmailInput(acc.email)
                                setDeleteMode('soft')
                                setDeleteDialogOpen(true)
                              }}
                            >
                              Hapus
                            </Button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </Card>
        </aside>
      </div>

      <UserDetailModal
        user={detailUser}
        isSoftDeleted={detailIsSoftDeleted}
        onClose={() => setDetailUser(null)}
        onUpdated={(updated) => {
          setDetailUser(updated)
          showToast({
            variant: 'success',
            title: 'Akun diperbarui',
            description: `Perubahan untuk ${updated.fullname} disimpan.`,
          })
        }}
        onRequestSoftDelete={(u) => {
          setDetailUser(null)
          setDeleteTargetAccount(u)
          setDeleteEmailInput(u.email)
          setDeleteMode('soft')
          setDeleteDialogOpen(true)
        }}
        onRequestPermanentDelete={(u) => {
          setDetailUser(null)
          setDeleteTargetAccount(u)
          setDeleteEmailInput(u.email)
          setDeleteMode('permanent')
          setDeleteDialogOpen(true)
        }}
        onRestored={(email) => {
          showToast({
            variant: 'success',
            title: 'Akun diaktifkan kembali',
            description: `${email} kini aktif kembali.`,
          })
        }}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title={
          deleteMode === 'permanent'
            ? 'Konfirmasi Hapus Permanen Akun'
            : 'Konfirmasi Soft Delete Akun'
        }
        description={
          deleteMode === 'permanent'
            ? `PERHATIAN: Penghapusan permanen akan menghapus akun "${deleteEmailInput}" dari database dan tidak dapat dibatalkan.`
            : `Soft delete akan menonaktifkan akun "${deleteEmailInput}" dan langsung mencabut sesi aktifnya.`
        }
        confirmLabel={
          deleteMode === 'permanent'
            ? 'Hapus Permanen Akun'
            : 'Soft Delete Akun'
        }
        confirmTextRequired={deleteEmailInput}
        confirmTextLabel={`Ketik email "${deleteEmailInput}" untuk melanjutkan`}
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}
