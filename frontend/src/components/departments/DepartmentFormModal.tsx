'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCreateDepartmentMutation,
  useEditDepartmentMutation,
} from '@/features/departments/use-departments'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateDepartmentFormSchema,
  type CreateDepartmentFormValues,
  type Department,
} from '@/lib/api/schemas/department'

export interface DepartmentFormModalProps {
  isOpen: boolean
  editing: Department | null
  onClose: () => void
}

export default function DepartmentFormModal({
  isOpen,
  editing,
  onClose,
}: DepartmentFormModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateDepartmentMutation()
  const editMut = useEditDepartmentMutation()
  const isSubmitting = createMut.isPending || editMut.isPending

  const form = useForm<CreateDepartmentFormValues>({
    resolver: zodResolver(CreateDepartmentFormSchema),
    defaultValues: { name: '', description: '' },
  })

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      form.reset({
        name: editing.name,
        description: editing.description ?? '',
      })
    } else {
      form.reset({ name: '', description: '' })
    }
  }, [isOpen, editing, form])

  async function onSubmit(values: CreateDepartmentFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            department_id: editing.id,
            name: values.name,
            description: values.description ? values.description : null,
          })
        : await createMut.mutateAsync({
            name: values.name,
            ...(values.description ? { description: values.description } : {}),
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
          form.setError(k as keyof CreateDepartmentFormValues, { message: msg })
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
      isSubmitting={isSubmitting}
      onReset={() => form.reset()}
      title={editing ? 'Edit Departemen' : 'Tambah Departemen'}
      description={
        editing
          ? `Mengubah: ${editing.name}`
          : 'Buat unit atau departemen baru untuk program studi.'
      }
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <FormField
          label="Nama Departemen"
          required
          maxLength={115}
          placeholder="Contoh: Koordinator Akademik"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />
        <TextareaField
          label="Deskripsi (opsional)"
          maxLength={255}
          placeholder="Jelaskan peran atau tanggung jawab departemen"
          error={form.formState.errors.description?.message}
          {...form.register('description')}
        />

        <div className="text-[11px] leading-[1.4] text-ink-subtle">
          Pemetaan anggota dan PIC kebutuhan data diatur melalui tombol{' '}
          <strong>Atur PIC &amp; Anggota</strong> setelah disimpan.
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={isSubmitting}
            loadingText="Menyimpan..."
          >
            {editing ? 'Simpan perubahan' : 'Simpan departemen'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
