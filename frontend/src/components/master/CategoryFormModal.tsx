'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCreateCategoryMutation,
  useEditCategoryMutation,
} from '@/features/documents/use-documents'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateCategoryFormSchema,
  EditCategoryFormSchema,
  type Category,
} from '@/lib/api/schemas/document'

interface CategoryFormValues {
  name: string
}

export interface CategoryFormModalProps {
  isOpen: boolean
  editing: Category | null
  onClose: () => void
}

export default function CategoryFormModal({
  isOpen,
  editing,
  onClose,
}: CategoryFormModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateCategoryMutation()
  const editMut = useEditCategoryMutation()
  const isSubmitting = createMut.isPending || editMut.isPending

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(
      editing ? EditCategoryFormSchema : CreateCategoryFormSchema,
    ),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (!isOpen) return
    form.reset({ name: editing ? editing.name : '' })
  }, [isOpen, editing, form])

  async function onSubmit(values: CategoryFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            category_id: editing.id,
            name: values.name,
          })
        : await createMut.mutateAsync(values.name)

      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CategoryFormValues, { message: msg })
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
      title={editing ? 'Edit Kategori Data' : 'Tambah Kategori Data'}
      description={
        editing
          ? `Mengubah kategori: ${editing.name}`
          : 'Buat kategori pengelompokan kebutuhan data mutu baru.'
      }
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <FormField
          label="Nama Kategori"
          required
          maxLength={115}
          placeholder="Contoh: Kurikulum & Pembelajaran"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />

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
            {editing ? 'Simpan perubahan' : 'Simpan kategori'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
