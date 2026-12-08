'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { UserSearchSelect } from '@/components/shared/UserSearchSelect'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useAssignMemberMutation } from '@/features/departments/use-departments'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  AssignMemberFormSchema,
  type AssignMemberFormValues,
} from '@/lib/api/schemas/department'

export interface AssignMemberModalProps {
  isOpen: boolean
  departmentId: string
  onClose: () => void
}

export default function AssignMemberModal({
  isOpen,
  departmentId,
  onClose,
}: AssignMemberModalProps) {
  const { showToast } = useToast()
  const assignMemberMut = useAssignMemberMutation(departmentId)

  const form = useForm<AssignMemberFormValues>({
    resolver: zodResolver(AssignMemberFormSchema),
    defaultValues: { account_id: '', start_date: '' },
  })

  async function onSubmit(values: AssignMemberFormValues) {
    try {
      const res = await assignMemberMut.mutateAsync({
        account_id: values.account_id,
        ...(values.start_date ? { start_date: values.start_date } : {}),
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof AssignMemberFormValues, { message: msg })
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
      isSubmitting={assignMemberMut.isPending}
      onReset={() => form.reset()}
      title="Tambah Anggota Departemen"
      description="Cari pegawai berdasarkan Nama atau NIP; sistem mengirimkan UUID akun."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <Controller
          control={form.control}
          name="account_id"
          render={({ field }) => (
            <UserSearchSelect
              label="Pilih Pegawai (Nama / NIP / Email)"
              required
              placeholder="Cari nama atau NIP pegawai..."
              helperText="Menampilkan Nama/NIP di UI, menyimpan UUID akun."
              value={field.value}
              onChange={field.onChange}
              error={form.formState.errors.account_id?.message}
            />
          )}
        />

        <FormField
          label="Tanggal Mulai (Opsional)"
          type="date"
          {...form.register('start_date')}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={assignMemberMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={assignMemberMut.isPending}
            loadingText="Menugaskan..."
          >
            Tambah Anggota
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
