'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useCreateAccountMutation } from '@/features/accounts/use-accounts'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateAccountFormSchema,
  type CreateAccountFormValues,
} from '@/lib/api/schemas/account'

export interface CreateAccountModalProps {
  isOpen: boolean
  onClose: () => void
  onCreated?: (email: string) => void
}

export default function CreateAccountModal({
  isOpen,
  onClose,
  onCreated,
}: CreateAccountModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateAccountMutation()

  const form = useForm<CreateAccountFormValues>({
    resolver: zodResolver(CreateAccountFormSchema),
    defaultValues: {
      fullname: '',
      nip: '',
      email: '',
      role: 'lecturer',
      sex: 'male',
      phone_no: '',
      address: '',
    },
  })

  async function onSubmit(values: CreateAccountFormValues) {
    try {
      const res = await createMut.mutateAsync({
        fullname: values.fullname,
        email: values.email,
        role: values.role,
        sex: values.sex,
        ...(values.nip ? { nip: values.nip } : {}),
        ...(values.phone_no ? { phone_no: values.phone_no } : {}),
        ...(values.address ? { address: values.address } : {}),
      })
      showToast({
        variant: 'success',
        title: res.message.title || 'Akun berhasil dibuat',
        description: res.message.description,
      })
      onCreated?.(values.email)
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CreateAccountFormValues, { message: msg })
        }
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={createMut.isPending}
      onReset={() => form.reset()}
      title="Buat Akun Pengguna Baru"
      description="Akun yang dibuat Admin perlu persetujuan Direktur (approvalprovision), sedangkan akun buatan Direktur langsung aktif."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            label="Nama Lengkap"
            required
            placeholder="Contoh: Dr. Budi Santoso"
            error={form.formState.errors.fullname?.message}
            {...form.register('fullname')}
          />
          <FormField
            label="NIP (Opsional, 18 digit)"
            maxLength={18}
            placeholder="198801012015041001"
            error={form.formState.errors.nip?.message}
            {...form.register('nip')}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField
            label="Email Google"
            required
            type="email"
            placeholder="nama@staff.uns.ac.id"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <SelectField
            label="Peran (Role)"
            required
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
            required
            options={[
              { value: 'male', label: 'Laki-laki (male)' },
              { value: 'female', label: 'Perempuan (female)' },
            ]}
            error={form.formState.errors.sex?.message}
            {...form.register('sex')}
          />
          <FormField
            label="No. Telepon (Opsional)"
            maxLength={15}
            placeholder="081234567890"
            error={form.formState.errors.phone_no?.message}
            {...form.register('phone_no')}
          />
        </div>

        <FormField
          label="Alamat (Opsional)"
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
            disabled={createMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={createMut.isPending}
            loadingText="Membuat akun..."
          >
            Buat Akun
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
