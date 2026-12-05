'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCategoriesQuery,
  useCreateRequirementMutation,
  useEditRequirementMutation,
  useFrequenciesQuery,
} from '@/features/documents/use-documents'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  RequirementFormSchema,
  type DataRequirement,
  type RequirementFormValues,
} from '@/lib/api/schemas/document'

export interface RequirementFormModalProps {
  isOpen: boolean
  editing: DataRequirement | null
  onClose: () => void
}

export default function RequirementFormModal({
  isOpen,
  editing,
  onClose,
}: RequirementFormModalProps) {
  const { showToast } = useToast()
  const categoriesQuery = useCategoriesQuery()
  const frequenciesQuery = useFrequenciesQuery()
  const createMut = useCreateRequirementMutation()
  const editMut = useEditRequirementMutation()

  const categories = categoriesQuery.data ?? []
  const frequencies = frequenciesQuery.data ?? []
  const isSubmitting = createMut.isPending || editMut.isPending

  const form = useForm<RequirementFormValues>({
    resolver: zodResolver(RequirementFormSchema),
    defaultValues: {
      category_id: '',
      frequency_code: '',
      name: '',
    },
  })

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      form.reset({
        category_id: editing.dataCategoryId,
        frequency_code: editing.frequencyCode,
        name: editing.name,
      })
    } else {
      form.reset({
        category_id: categories[0]?.id ?? '',
        frequency_code: frequencies[0]?.code ?? '',
        name: '',
      })
    }
  }, [isOpen, editing, form, categories, frequencies])

  async function onSubmit(values: RequirementFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            requirement_id: editing.id,
            category_id: values.category_id,
            frequency_code: values.frequency_code,
            name: values.name,
          })
        : await createMut.mutateAsync(values)

      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof RequirementFormValues, { message: msg })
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
      title={editing ? 'Edit Kebutuhan Data' : 'Tambah Kebutuhan Data'}
      description={
        editing
          ? `Mengubah kebutuhan: ${editing.name}`
          : 'Definisikan kebutuhan dokumen mutu beserta kategori dan frekuensinya.'
      }
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <SelectField
          label="Kategori Data"
          required
          placeholder="— Pilih kategori —"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          error={form.formState.errors.category_id?.message}
          {...form.register('category_id')}
        />

        <SelectField
          label="Frekuensi Pelaporan"
          required
          placeholder="— Pilih frekuensi —"
          options={frequencies.map((f) => ({
            value: f.code,
            label: `${f.label} (${f.code})`,
          }))}
          error={form.formState.errors.frequency_code?.message}
          {...form.register('frequency_code')}
        />

        <FormField
          label="Nama Kebutuhan Data"
          required
          maxLength={255}
          placeholder="Contoh: RPS Mata Kuliah Wajib"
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
            {editing ? 'Simpan perubahan' : 'Simpan kebutuhan'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
