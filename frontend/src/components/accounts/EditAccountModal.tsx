'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useSession } from '@/features/session/session-context'
import { canChangeRole } from '@/features/session/rbac'
import { useEditFromAdminMutation } from '@/features/accounts/use-accounts'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  EditFromAdminFormSchema,
  type EditFromAdminFormValues,
} from '@/lib/api/schemas/account'
import type { Account } from '@/lib/api/schemas/session'

export interface EditAccountModalProps {
  isOpen: boolean
  account: Account | null
  onClose: () => void
}

export default function EditAccountModal({
  isOpen,
  account,
  onClose,
}: EditAccountModalProps) {
  const { showToast } = useToast()
  const { role } = useSession()
  const editMut = useEditFromAdminMutation()
  const canEditRole = canChangeRole(role)

  const form = useForm<EditFromAdminFormValues>({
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

  useEffect(() => {
    if (isOpen && account) {
      const roleValue = (account.role as '' | 'director' | 'admin' | 'verificator' | 'lecturer') || ''
      
      form.reset({
        account_id: account.id,
        fullname: account.fullname,
        nip: account.nip ?? '',
        email: account.email,
        role: roleValue,
        sex: account.sex ?? 'male',
        phone_no: (account.phoneNo ?? account.phone_no) ?? '',
        address: account.address ?? '',
      })
    } else if (!isOpen) {
      // Reset form when modal closes
      form.reset()
    }
  }, [isOpen, account, form])

  async function onSubmit(values: EditFromAdminFormValues) {
    if (!account) return
    try {
      const payload: Record<string, unknown> = {
        account_id: values.account_id,
      }
      
      // Always send these fields if they have non-empty values
      if (values.fullname?.trim()) payload.fullname = values.fullname
      if (values.email?.trim()) payload.email = values.email
      if (values.sex?.trim()) payload.sex = values.sex
      if (values.nip?.trim()) payload.nip = values.nip
      if (values.phone_no?.trim()) payload.phone_no = values.phone_no
      if (values.address?.trim()) payload.address = values.address
      
      // Only directors can change role
      if (canEditRole && values.role) {
        payload.role = values.role
      }

      const res = await editMut.mutateAsync(
        payload as unknown as Parameters<typeof editMut.mutateAsync>[0],
      )
      showToast({
        variant: 'success',
        title: res.message.title || 'Akun berhasil diperbarui',
        description: res.message.description,
      })
      form.reset()
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof EditFromAdminFormValues, { message: msg })
        }
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  if (!account) return null

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={editMut.isPending}
      title={`Edit Akun: ${account.fullname}`}
      description="Ubah informasi akun pengguna. Hanya Direktur yang dapat mengubah role."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        {canEditRole && (
          <div className="rounded-[6px] border border-brand-action/20 bg-brand-action/5 px-3 py-2 text-[12px] text-brand-deep">
            <strong>Mode Direktur:</strong> Anda dapat mengubah role akun ini.
          </div>
        )}
        
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            label="Nama Lengkap"
            placeholder="Dr. Budi Santoso"
            error={form.formState.errors.fullname?.message}
            {...form.register('fullname')}
          />
          <FormField
            label="NIP (18 digit)"
            maxLength={18}
            placeholder="198801012015041001"
            error={form.formState.errors.nip?.message}
            {...form.register('nip')}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            label="Email Google"
            type="email"
            placeholder="nama@staff.uns.ac.id"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <SelectField
            label="Peran (Role)"
            disabled={!canEditRole}
            options={[
              { value: 'lecturer', label: 'Dosen (Lecturer)' },
              { value: 'verificator', label: 'Verifikator' },
              { value: 'admin', label: 'Admin' },
              { value: 'director', label: 'Direktur' },
            ]}
            error={form.formState.errors.role?.message}
            {...form.register('role')}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <SelectField
            label="Jenis Kelamin"
            options={[
              { value: 'male', label: 'Laki-laki (male)' },
              { value: 'female', label: 'Perempuan (female)' },
            ]}
            error={form.formState.errors.sex?.message}
            {...form.register('sex')}
          />
          <FormField
            label="No. Telepon"
            maxLength={15}
            placeholder="081234567890"
            error={form.formState.errors.phone_no?.message}
            {...form.register('phone_no')}
          />
        </div>

        <FormField
          label="Alamat"
          maxLength={255}
          placeholder="Jl. Ir. Sutami No. 36A"
          error={form.formState.errors.address?.message}
          {...form.register('address')}
        />

        <div className="mt-2 flex justify-end gap-2 border-t border-border-default pt-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={editMut.isPending}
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
    </ActionModal>
  )
}
