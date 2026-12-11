'use client'

import { Suspense, lazy, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RoleGate } from '@/components/shared/RoleGate'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import {
  UserSearchSelect,
  type UserOption,
} from '@/components/shared/UserSearchSelect'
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
  useApproveProvisionMutation,
  useDeleteFromAdminMutation,
  useEditFromAdminMutation,
} from '@/features/accounts/use-accounts'
import {
  canApproveAccount,
  canChangeRole,
  canManageAccounts,
  formatRoleLabel,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  ApprovalProvisionFormSchema,
  EditFromAdminFormSchema,
  type ApprovalProvisionFormValues,
  type EditFromAdminFormValues,
} from '@/lib/api/schemas/account'

const LazyCreateAccountModal = lazy(
  () => import('@/components/accounts/CreateAccountModal'),
)
const LazyBulkCreateAccountsModal = lazy(
  () => import('@/components/accounts/BulkCreateAccountsModal'),
)

type TabId = 'edit' | 'delete' | 'approve'

export default function AccountsPage() {
  const { account: currentAccount, role } = useSession()
  const { showToast } = useToast()

  const [tab, setTab] = useState<TabId>('edit')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [bulkCreateModalOpen, setBulkCreateModalOpen] = useState(false)
  const [banner, setBanner] = useState<{
    kind: 'success' | 'info' | 'error'
    title: string
    description: string
  } | null>(null)
  const [lastCreatedEmail, setLastCreatedEmail] = useState<string | null>(null)

  const [selectedUsers, setSelectedUsers] = useState<UserOption[]>([])
  const [editSelectedUuid, setEditSelectedUuid] = useState('')
  const [deleteSelectedUuid, setDeleteSelectedUuid] = useState('')
  const [approveSelectedUuid, setApproveSelectedUuid] = useState('')

  const [deleteEmailInput, setDeleteEmailInput] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [bulkEmailsInput, setBulkEmailsInput] = useState('')
  const [bulkResults, setBulkResults] = useState<BulkApproveRowResult[] | null>(
    null,
  )

  const editMut = useEditFromAdminMutation(currentAccount?.id)
  const deleteMut = useDeleteFromAdminMutation()
  const approveMut = useApproveProvisionMutation()
  const bulkApproveMut = useBulkApproveMutation()

  const editForm = useForm<EditFromAdminFormValues>({
    resolver: zodResolver(EditFromAdminFormSchema),
    defaultValues: {
      account_id: '',
      fullname: '',
      nip: '',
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

  function handleSelectEditUser(uuid: string) {
    setEditSelectedUuid(uuid)
    editForm.setValue('account_id', uuid)
    const user = selectedUsers.find((u) => u.uuid === uuid)
    if (user) {
      editForm.setValue('fullname', user.fullname)
      editForm.setValue('nip', user.nip ?? '')
      editForm.setValue('email', user.email ?? '')
      if (canChangeRole(role) && user.role) {
        editForm.setValue(
          'role',
          user.role as 'director' | 'admin' | 'verificator' | 'lecturer',
        )
      }
    }
  }

  function handleSelectDeleteUser(uuid: string) {
    setDeleteSelectedUuid(uuid)
    const user = selectedUsers.find((u) => u.uuid === uuid)
    if (user?.email) {
      setDeleteEmailInput(user.email)
    }
  }

  function handleSelectApproveUser(uuid: string) {
    setApproveSelectedUuid(uuid)
    const user = selectedUsers.find((u) => u.uuid === uuid)
    if (user?.email) {
      approveForm.setValue('email', user.email)
    }
  }

  async function handleEdit(values: EditFromAdminFormValues) {
    setBanner(null)
    try {
      const payload = {
        account_id: values.account_id,
        ...(values.fullname ? { fullname: values.fullname } : {}),
        ...(values.nip ? { nip: values.nip } : {}),
        ...(values.email ? { email: values.email } : {}),
        ...(canChangeRole(role) && values.role ? { role: values.role } : {}),
        ...(values.sex ? { sex: values.sex } : {}),
        ...(values.phone_no ? { phone_no: values.phone_no } : {}),
        ...(values.address ? { address: values.address } : {}),
      }
      const res = await editMut.mutateAsync(payload)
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
      setDeleteSelectedUuid('')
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
          ? 'Akun sudah terverifikasi sebelumnya (status 201).'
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
      setApproveSelectedUuid('')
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
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setBulkCreateModalOpen(true)}
            >
              Impor CSV
            </Button>
            <PageHeaderAction
              label="Buat Akun"
              variant="action"
              onClick={() => setCreateModalOpen(true)}
            />
          </div>
        }
      />

      <SegmentedTabs
        value={tab}
        onChange={(next) => {
          setTab(next)
          setBanner(null)
        }}
        items={[
          { id: 'edit', label: 'Edit Akun' },
          { id: 'delete', label: 'Hapus Akun' },
          ...(canApproveAccount(role)
            ? [{ id: 'approve' as const, label: 'Approve (Direktur)' }]
            : []),
        ]}
      />

      {lastCreatedEmail && (
        <InfoBanner title="Akun baru berhasil dibuat">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Email <strong>{lastCreatedEmail}</strong> telah didaftarkan.
              {!canApproveAccount(role) &&
                ' Bagikan email ini ke Direktur untuk approval provisi.'}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void copyText(lastCreatedEmail, 'Email')}
            >
              Salin Email
            </Button>
          </div>
        </InfoBanner>
      )}

      {banner &&
        (banner.kind === 'success' ? (
          <SuccessBanner title={banner.title}>{banner.description}</SuccessBanner>
        ) : banner.kind === 'info' ? (
          <InfoBanner title={banner.title}>{banner.description}</InfoBanner>
        ) : (
          <DangerBanner title={banner.title}>{banner.description}</DangerBanner>
        ))}

      <Card padding="lg">
        {tab === 'edit' && (
          <form
            onSubmit={editForm.handleSubmit((v) => void handleEdit(v))}
            className="flex flex-col gap-4"
          >
            <div>
              <CardTitle>Edit Akun (Admin / Direktur)</CardTitle>
              <CardDescription className="mt-0.5">
                Cari pegawai berdasarkan Nama / NIP untuk mengisi Account ID
                (UUID). Hanya Direktur yang dapat mengubah field role.
              </CardDescription>
            </div>

            <UserSearchSelect
              label="Cari Pengguna (Nama atau NIP)"
              placeholder="Ketik nama atau NIP untuk mengisi form..."
              value={editSelectedUuid}
              onResolvedUsers={setSelectedUsers}
              onChange={handleSelectEditUser}
            />

            <FormField
              label="Account ID (UUID)"
              required
              placeholder="Terisi otomatis dari pencarian atau tempel UUID"
              className="font-mono text-[12px]"
              error={editForm.formState.errors.account_id?.message}
              {...editForm.register('account_id')}
            />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField
                label="Nama Lengkap"
                placeholder="Kosongkan jika tidak diubah"
                error={editForm.formState.errors.fullname?.message}
                {...editForm.register('fullname')}
              />
              <FormField
                label="NIP (Opsional, 18 digit)"
                maxLength={18}
                placeholder="Kosongkan jika tidak diubah"
                error={editForm.formState.errors.nip?.message}
                {...editForm.register('nip')}
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField
                label="Email"
                type="email"
                placeholder="Kosongkan jika tidak diubah"
                error={editForm.formState.errors.email?.message}
                {...editForm.register('email')}
              />
              {canChangeRole(role) ? (
                <SelectField
                  label="Peran (Khusus Direktur)"
                  placeholder="— Tidak diubah —"
                  options={[
                    { value: 'lecturer', label: 'Dosen (Lecturer)' },
                    { value: 'verificator', label: 'Verifikator' },
                    { value: 'admin', label: 'Admin' },
                    { value: 'director', label: 'Direktur' },
                  ]}
                  error={editForm.formState.errors.role?.message}
                  {...editForm.register('role')}
                />
              ) : (
                <FormField
                  label="Jenis Kelamin (maks. 6 karakter)"
                  maxLength={6}
                  placeholder="male / female"
                  error={editForm.formState.errors.sex?.message}
                  {...editForm.register('sex')}
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField
                label="No. Telepon"
                maxLength={15}
                {...editForm.register('phone_no')}
              />
              <FormField
                label="Alamat"
                maxLength={255}
                {...editForm.register('address')}
              />
            </div>

            <div>
              <Button
                type="submit"
                variant="action"
                isLoading={editMut.isPending}
                loadingText="Menyimpan..."
              >
                Simpan Perubahan Akun
              </Button>
            </div>
          </form>
        )}

        {tab === 'delete' && (
          <div className="flex flex-col gap-4">
            <div>
              <CardTitle>Hapus Akun dari Admin / Direktur</CardTitle>
              <CardDescription className="mt-0.5">
                Cari pengguna berdasarkan Nama / NIP atau masukkan email akun
                yang akan di-soft-delete.
              </CardDescription>
            </div>

            <UserSearchSelect
              label="Cari Pengguna (Nama atau NIP)"
              placeholder="Ketik nama atau NIP..."
              value={deleteSelectedUuid}
              onResolvedUsers={setSelectedUsers}
              onChange={handleSelectDeleteUser}
            />

            <FormField
              label="Email Akun yang Akan Dihapus"
              required
              type="email"
              placeholder="user@staff.uns.ac.id"
              value={deleteEmailInput}
              onChange={(e) => setDeleteEmailInput(e.target.value)}
            />

            <div>
              <Button
                variant="danger"
                disabled={!deleteEmailInput.trim()}
                onClick={() => setDeleteDialogOpen(true)}
              >
                Hapus Akun
              </Button>
            </div>
          </div>
        )}

        {tab === 'approve' && (
          <RoleGate
            min="director"
            fallback={
              <DangerBanner title="Akses khusus Direktur">
                Hanya Direktur yang dapat menyetujui provisi akun.
              </DangerBanner>
            }
          >
            <div className="flex flex-col gap-6">
              <form
                onSubmit={approveForm.handleSubmit((v) => void handleApprove(v))}
                className="flex flex-col gap-4"
              >
                <div>
                  <CardTitle>Persetujuan Provisi Akun (Satuan)</CardTitle>
                  <CardDescription className="mt-0.5">
                    Cari pengguna berdasarkan Nama / NIP atau masukkan email
                    akun untuk mengaktifkan status verifikasi.
                  </CardDescription>
                </div>

                <UserSearchSelect
                  label="Cari Pengguna (Nama atau NIP)"
                  placeholder="Ketik nama atau NIP..."
                  value={approveSelectedUuid}
                  onResolvedUsers={setSelectedUsers}
                  onChange={handleSelectApproveUser}
                />

                <FormField
                  label="Email Akun"
                  required
                  type="email"
                  placeholder="dosen@staff.uns.ac.id"
                  error={approveForm.formState.errors.email?.message}
                  {...approveForm.register('email')}
                />

                <div>
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={approveMut.isPending}
                    loadingText="Menyetujui..."
                  >
                    Approve Provisi Akun
                  </Button>
                </div>
              </form>

              <div className="border-t border-border-default pt-5">
                <CardTitle>Persetujuan Provisi Massal (Bulk Approve)</CardTitle>
                <CardDescription className="mt-0.5">
                  Tempel daftar email (pisahkan dengan baris baru, koma, atau
                  spasi) hingga 50 email sekaligus.
                </CardDescription>

                <div className="mt-3 flex flex-col gap-3">
                  <TextareaField
                    label="Daftar Email"
                    rows={4}
                    placeholder={'dosen1@staff.uns.ac.id\ndosen2@staff.uns.ac.id'}
                    value={bulkEmailsInput}
                    onChange={(e) => setBulkEmailsInput(e.target.value)}
                  />
                  <div>
                    <Button
                      variant="action"
                      isLoading={bulkApproveMut.isPending}
                      loadingText="Memproses..."
                      disabled={
                        parseBulkApproveEmails(bulkEmailsInput).length === 0
                      }
                      onClick={() => {
                        const emails = parseBulkApproveEmails(
                          bulkEmailsInput,
                        ).slice(0, 50)
                        void bulkApproveMut
                          .mutateAsync(emails)
                          .then((res) => setBulkResults(res))
                      }}
                    >
                      Jalankan Bulk Approve (
                      {Math.min(
                        50,
                        parseBulkApproveEmails(bulkEmailsInput).length,
                      )}{' '}
                      Email)
                    </Button>
                  </div>

                  {bulkResults && bulkResults.length > 0 && (
                    <div className="rounded-[8px] border border-border-default bg-surface-subtle p-3 text-[12px]">
                      {bulkResults.map((r) => (
                        <div
                          key={r.email}
                          className="flex items-center justify-between gap-2 border-b border-border-default py-1.5 last:border-b-0"
                        >
                          <span className="font-mono">{r.email}</span>
                          <span className="text-ink-muted">{r.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </RoleGate>
        )}
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Konfirmasi Hapus Akun"
        description={`Akun dengan email "${deleteEmailInput}" akan di-soft-delete dan seluruh sesinya dicabut.`}
        confirmLabel="Ya, Hapus Akun"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {createModalOpen && (
        <Suspense fallback={null}>
          <LazyCreateAccountModal
            isOpen={createModalOpen}
            onClose={() => setCreateModalOpen(false)}
            onCreated={(email) => setLastCreatedEmail(email)}
          />
        </Suspense>
      )}

      {bulkCreateModalOpen && (
        <Suspense fallback={null}>
          <LazyBulkCreateAccountsModal
            isOpen={bulkCreateModalOpen}
            onClose={() => setBulkCreateModalOpen(false)}
            onCompleted={(emails) => {
              if (emails.length > 0) {
                setLastCreatedEmail(emails[emails.length - 1])
              }
            }}
          />
        </Suspense>
      )}
    </>
  )
}
