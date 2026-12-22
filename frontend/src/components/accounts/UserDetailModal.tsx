'use client'

import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { DangerBanner } from '@/components/ui/alert-banner'
import {
  useEditFromAdminMutation,
  useRestoreAccountMutation,
} from '@/features/accounts/use-accounts'
import {
  canChangeRole,
  canEditOrDeleteAccountRow,
  formatRoleLabel,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError } from '@/lib/api/errors'
import {
  EditFromAdminFormSchema,
  type EditFromAdminFormValues,
} from '@/lib/api/schemas/account'
import type { Account } from '@/lib/api/schemas/session'

interface UserDetailModalProps {
  user: Account | null
  isSoftDeleted?: boolean
  initialEditMode?: boolean
  onClose: () => void
  onUpdated?: (updated: Account) => void
  onRequestSoftDelete?: (user: Account) => void
  onRequestPermanentDelete?: (user: Account) => void
  onRestored?: (email: string) => void
}

export default function UserDetailModal({
  user,
  isSoftDeleted = false,
  initialEditMode = false,
  onClose,
  onUpdated,
  onRequestSoftDelete,
  onRequestPermanentDelete,
  onRestored,
}: UserDetailModalProps) {
  const { account: currentAccount, role: actorRole } = useSession()
  const editMut = useEditFromAdminMutation(currentAccount?.id)
  const restoreMut = useRestoreAccountMutation()

  const [isEditing, setIsEditing] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const form = useForm<EditFromAdminFormValues>({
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

  useEffect(() => {
    if (!user) return
    setIsEditing(Boolean(initialEditMode && !isSoftDeleted))
    setErrorMsg(null)
    form.reset({
      account_id: user.id,
      fullname: user.fullname ?? '',
      email: user.email ?? '',
      role:
        (user.role as 'director' | 'admin' | 'verificator' | 'lecturer') || '',
      sex: typeof user.sex === 'string' ? user.sex : '',
      phone_no: typeof user.phone_no === 'string' ? user.phone_no : '',
      address: typeof user.address === 'string' ? user.address : '',
    })
  }, [user, initialEditMode, isSoftDeleted, form])

  if (!user) return null

  const editable = canEditOrDeleteAccountRow(actorRole, user.role)
  const allowRoleChange = canChangeRole(actorRole)

  const handleSave = async (values: EditFromAdminFormValues) => {
    setErrorMsg(null)
    const nextFullname = (values.fullname ?? '').trim()
    const nextEmail = (values.email ?? '').trim()
    const nextRole = allowRoleChange ? (values.role ?? '').trim() : ''
    const nextSex = (values.sex ?? '').trim()
    const nextPhone = (values.phone_no ?? '').trim()
    const nextAddress = (values.address ?? '').trim()

    const origFullname = (user.fullname ?? '').trim()
    const origEmail = (user.email ?? '').trim()
    const origRole = (user.role ?? '').trim()
    const origSex = typeof user.sex === 'string' ? user.sex.trim() : ''
    const origPhone =
      typeof user.phone_no === 'string' ? user.phone_no.trim() : ''
    const origAddress =
      typeof user.address === 'string' ? user.address.trim() : ''

    const changedPayload: {
      account_id: string
      fullname?: string
      email?: string
      role?: string
      sex?: string
      phone_no?: string
      address?: string
    } = { account_id: user.id }

    if (nextFullname && nextFullname !== origFullname) {
      changedPayload.fullname = nextFullname
    }
    if (nextEmail && nextEmail !== origEmail) {
      changedPayload.email = nextEmail
    }
    if (allowRoleChange && nextRole && nextRole !== origRole) {
      changedPayload.role = nextRole
    }
    if (nextSex && nextSex !== origSex) {
      changedPayload.sex = nextSex
    }
    if (nextPhone !== origPhone) {
      changedPayload.phone_no = nextPhone
    }
    if (nextAddress !== origAddress) {
      changedPayload.address = nextAddress
    }

    const hasChanges = Object.keys(changedPayload).length > 1
    if (!hasChanges) {
      setIsEditing(false)
      return
    }

    try {
      const res = await editMut.mutateAsync(
        changedPayload as unknown as Parameters<typeof editMut.mutateAsync>[0],
      )
      const updated: Account = res.data[0] ?? {
        ...user,
        ...changedPayload,
      }
      setIsEditing(false)
      onUpdated?.(updated)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.description || err.title)
      } else {
        setErrorMsg('Gagal menyimpan perubahan akun.')
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail User ${user.fullname}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[10px] border border-[#DCE7EF] bg-white p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-[#E8EEF3] pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#1E252B]">
                {isEditing ? 'Edit Detail User' : 'Detail User'}
              </h2>
              <Badge variant="outline">{formatRoleLabel(user.role)}</Badge>
              {isSoftDeleted ? (
                <Badge variant="secondary">Soft Deleted</Badge>
              ) : (
                <Badge variant={user.is_verified ? 'default' : 'secondary'}>
                  {user.is_verified ? 'Terverifikasi' : 'Belum Verifikasi'}
                </Badge>
              )}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
              ID: {user.id}
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>

        {errorMsg && (
          <div className="mt-3">
            <DangerBanner title="Gagal">{errorMsg}</DangerBanner>
          </div>
        )}

        {!isEditing ? (
          <div className="mt-4 space-y-3 text-[13px]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">Nama Lengkap</div>
                <div className="mt-0.5 font-semibold text-[#1E252B]">
                  {user.fullname || '-'}
                </div>
              </div>
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">Email</div>
                <div className="mt-0.5 break-all font-semibold text-[#1E252B]">
                  {user.email || '-'}
                </div>
              </div>
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">Peran (Role)</div>
                <div className="mt-0.5 font-semibold text-[#1E252B]">
                  {formatRoleLabel(user.role)}
                </div>
              </div>
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">Jenis Kelamin</div>
                <div className="mt-0.5 font-semibold text-[#1E252B]">
                  {user.sex === 'male'
                    ? 'Laki-laki'
                    : user.sex === 'female'
                      ? 'Perempuan'
                      : user.sex || '-'}
                </div>
              </div>
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">No. Telepon</div>
                <div className="mt-0.5 font-semibold text-[#1E252B]">
                  {typeof user.phone_no === 'string' && user.phone_no
                    ? user.phone_no
                    : '-'}
                </div>
              </div>
              <div className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5">
                <div className="text-[11px] text-ink-muted">Alamat</div>
                <div className="mt-0.5 font-semibold text-[#1E252B]">
                  {typeof user.address === 'string' && user.address
                    ? user.address
                    : '-'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E8EEF3] pt-3">
              {!isSoftDeleted && editable && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit
                  </Button>
                  {user.id !== currentAccount?.id && (
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => onRequestSoftDelete?.(user)}
                    >
                      Delete (Soft Delete)
                    </Button>
                  )}
                </>
              )}
              {isSoftDeleted && editable && (
                <>
                  <Button
                    type="button"
                    variant="action"
                    isLoading={restoreMut.isPending}
                    onClick={() => {
                      void restoreMut
                        .mutateAsync({ id: user.id, email: user.email })
                        .then(() => {
                          onRestored?.(user.email)
                          onClose()
                        })
                    }}
                  >
                    Aktifkan Kembali (Recovery)
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => onRequestPermanentDelete?.(user)}
                  >
                    Hapus Permanen
                  </Button>
                </>
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={form.handleSubmit((v) => void handleSave(v))}
            className="mt-4 space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                label="Nama Lengkap"
                maxLength={255}
                error={form.formState.errors.fullname?.message}
                {...form.register('fullname')}
              />
              <FormField
                label="Email"
                type="email"
                maxLength={255}
                error={form.formState.errors.email?.message}
                {...form.register('email')}
              />
              <SelectField
                label="Peran (Role)"
                disabled={!allowRoleChange}
                options={[
                  { value: 'lecturer', label: 'Dosen' },
                  { value: 'verificator', label: 'Verifikator' },
                  { value: 'admin', label: 'Admin' },
                  ...(allowRoleChange
                    ? [{ value: 'director', label: 'Direktur' }]
                    : []),
                ]}
                error={form.formState.errors.role?.message}
                {...form.register('role')}
              />
              <SelectField
                label="Jenis Kelamin"
                options={[
                  { value: 'male', label: 'Laki-laki' },
                  { value: 'female', label: 'Perempuan' },
                ]}
                error={form.formState.errors.sex?.message}
                {...form.register('sex')}
              />
              <FormField
                label="No. Telepon"
                maxLength={15}
                error={form.formState.errors.phone_no?.message}
                {...form.register('phone_no')}
              />
              <FormField
                label="Alamat"
                maxLength={255}
                error={form.formState.errors.address?.message}
                {...form.register('address')}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E8EEF3] pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={editMut.isPending}
                onClick={() => setIsEditing(false)}
              >
                Batal
              </Button>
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
        )}
      </div>
    </div>
  )
}
