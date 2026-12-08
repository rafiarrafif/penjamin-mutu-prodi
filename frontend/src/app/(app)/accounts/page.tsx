'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { AdminRequestsPanel } from '@/components/accounts/AdminRequestsPanel'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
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
import { useSessionAccountCache } from '@/features/accounts/account-cache'
import {
  useApproveProvisionMutation,
  useCreateAccountMutation,
  useDeleteFromAdminMutation,
  useEditFromAdminMutation,
} from '@/features/accounts/use-accounts'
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
  EditFromAdminFormSchema,
  type ApprovalProvisionFormValues,
  type CreateAccountFormValues,
  type EditFromAdminFormValues,
} from '@/lib/api/schemas/account'

type TabId = 'create' | 'edit' | 'delete' | 'approve'

export default function AccountsPage() {
  const { account: currentAccount, role } = useSession()
  const { showToast } = useToast()
  const cachedAccounts = useSessionAccountCache()

  const [tab, setTab] = useState<TabId>('create')
  const [banner, setBanner] = useState<{
    kind: 'success' | 'info' | 'error'
    title: string
    description: string
  } | null>(null)
  const [lastCreatedEmail, setLastCreatedEmail] = useState<string | null>(null)

  const [deleteEmailInput, setDeleteEmailInput] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [bulkEmailsInput, setBulkEmailsInput] = useState('')
  const [bulkResults, setBulkResults] = useState<BulkApproveRowResult[] | null>(
    null,
  )

  const createMut = useCreateAccountMutation()
  const editMut = useEditFromAdminMutation(currentAccount?.id)
  const deleteMut = useDeleteFromAdminMutation()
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

  const editForm = useForm<EditFromAdminFormValues>({
    resolver: zodResolver(EditFromAdminFormSchema),
    defaultValues: {
      account_id: '',
      fullname: '',
      email: '',
      role: '',
      sex: '',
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

  async function handleEdit(values: EditFromAdminFormValues) {
    setBanner(null)
    try {
      const res = await editMut.mutateAsync({
        account_id: values.account_id,
        ...(values.fullname ? { fullname: values.fullname } : {}),
        ...(values.email ? { email: values.email } : {}),
        ...(isDirector && values.role ? { role: values.role } : {}),
        ...(values.sex ? { sex: values.sex } : {}),
        ...(values.phone_no ? { phone_no: values.phone_no } : {}),
        ...(values.address ? { address: values.address } : {}),
      })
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
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          editForm.setError(k as keyof EditFromAdminFormValues, {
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

  async function handleConfirmDelete() {
    setBanner(null)
    try {
      const res = await deleteMut.mutateAsync(deleteEmailInput.trim())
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
              { id: 'create', label: 'Buat Akun' },
              { id: 'edit', label: 'Edit Akun' },
              { id: 'delete', label: 'Hapus Akun' },
              ...(canApproveAccount(role)
                ? [{ id: 'approve' as const, label: 'Approve (Direktur)' }]
                : []),
            ]}
          />
        }
      />

      <AdminRequestsPanel />

      <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11.5px] leading-[1.5] text-[#6E7E8A]">
        <strong className="mb-0.5 block text-[12px] font-bold text-ink-secondary">
          Direktori akun terderivasi
        </strong>
        Daftar akun pada panel kanan dirangkum otomatis dari profil sesi,
        keanggotaan departemen, serta operasi buat/edit akun selama sesi aktif.
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card padding="lg">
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
            </>
          )}

          {tab === 'edit' && (
            <>
              <CardTitle>Edit Akun dari Admin</CardTitle>
              <CardDescription className="mt-0.5">
                Tempelkan <code className="font-mono">account_id</code>. Mengubah
                role hanya tersedia untuk Direktur; akun Direktur tidak dapat
                diedit.
              </CardDescription>

              <form
                onSubmit={editForm.handleSubmit((v) => void handleEdit(v))}
                className="mt-4 flex flex-col gap-3.5"
              >
                <FormField
                  label="Account ID (UUID)"
                  required
                  placeholder="Tempel UUID akun target"
                  className="font-mono text-[12px]"
                  error={editForm.formState.errors.account_id?.message}
                  {...editForm.register('account_id')}
                />

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FormField
                    label="Nama Lengkap Baru"
                    maxLength={255}
                    placeholder="Opsional"
                    error={editForm.formState.errors.fullname?.message}
                    {...editForm.register('fullname')}
                  />
                  <FormField
                    label="Email Baru"
                    type="email"
                    maxLength={255}
                    placeholder="Opsional"
                    error={editForm.formState.errors.email?.message}
                    {...editForm.register('email')}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <SelectField
                    label="Peran Baru"
                    disabled={!isDirector}
                    helperText={
                      isDirector
                        ? 'Khusus Direktur.'
                        : 'Nonaktif untuk non-Direktur.'
                    }
                    options={[
                      { value: '', label: '— Tidak diubah —' },
                      { value: 'lecturer', label: 'Dosen (lecturer)' },
                      {
                        value: 'verificator',
                        label: 'Verifikator (verificator)',
                      },
                      { value: 'admin', label: 'Admin (admin)' },
                      { value: 'director', label: 'Direktur (director)' },
                    ]}
                    {...editForm.register('role')}
                  />
                  <SelectField
                    label="Jenis Kelamin Baru"
                    options={[
                      { value: '', label: '— Tidak diubah —' },
                      { value: 'male', label: 'Laki-laki (male)' },
                      { value: 'female', label: 'Perempuan (female)' },
                    ]}
                    {...editForm.register('sex')}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FormField
                    label="Nomor Telepon Baru"
                    maxLength={15}
                    placeholder="Opsional"
                    {...editForm.register('phone_no')}
                  />
                  <FormField
                    label="Alamat Baru"
                    maxLength={255}
                    placeholder="Opsional"
                    {...editForm.register('address')}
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
                  </SuccessBanner>
                )}

                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={editMut.isPending}
                    loadingText="Menyimpan..."
                  >
                    Simpan Perubahan
                  </Button>
                </div>
              </form>
            </>
          )}

          {tab === 'delete' && (
            <>
              <CardTitle>Hapus Akun (Soft Delete)</CardTitle>
              <CardDescription className="mt-0.5">
                Menghapus akun akan mencabut sesi aktif akun tersebut. Akun
                Direktur tidak dapat dihapus.
              </CardDescription>

              <div className="mt-4 flex flex-col gap-3.5">
                <FormField
                  label="Email Akun Target"
                  type="email"
                  required
                  value={deleteEmailInput}
                  onChange={(e) => setDeleteEmailInput(e.target.value)}
                  placeholder="user@kampus.ac.id"
                />

                {banner?.kind === 'error' && (
                  <DangerBanner title={banner.title}>
                    {banner.description}
                  </DangerBanner>
                )}
                {banner?.kind === 'success' && (
                  <SuccessBanner title={banner.title}>
                    {banner.description}
                  </SuccessBanner>
                )}

                <div>
                  <Button
                    variant="danger"
                    disabled={!deleteEmailInput.trim()}
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    Lanjutkan ke Konfirmasi Hapus
                  </Button>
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
                                editForm.setValue('account_id', acc.id)
                                setTab('edit')
                              }}
                            >
                              Edit
                            </Button>
                          )}
                          {editable && (
                            <Button
                              size="sm"
                              variant="danger-outline"
                              onClick={() => {
                                setDeleteEmailInput(acc.email)
                                setTab('delete')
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

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Konfirmasi Penghapusan Akun"
        description={`Penghapusan ini bersifat soft-delete dan langsung mencabut sesi aktif "${deleteEmailInput}".`}
        confirmLabel="Hapus Akun Permanen (Soft Delete)"
        confirmTextRequired={deleteEmailInput}
        confirmTextLabel={`Ketik email "${deleteEmailInput}" untuk melanjutkan`}
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}
