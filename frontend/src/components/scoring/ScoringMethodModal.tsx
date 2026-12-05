'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import {
  FormField,
  SelectField,
  TextareaField,
} from '@/components/ui/form-field'
import { useRequirementsQuery } from '@/features/documents/use-documents'
import {
  useCreateScoringMethodMutation,
  useEditScoringMethodMutation,
} from '@/features/scoring/use-scoring'
import { emptyStringToNull } from '@/lib/adapters/payload'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  ScoringMethodFormSchema,
  type ScoringMethod,
  type ScoringMethodFormInput,
  type ScoringMethodFormValues,
} from '@/lib/api/schemas/scoring'

export interface ScoringMethodModalProps {
  isOpen: boolean
  editing: ScoringMethod | null
  onClose: () => void
}

export default function ScoringMethodModal({
  isOpen,
  editing,
  onClose,
}: ScoringMethodModalProps) {
  const reqsQuery = useRequirementsQuery()
  const createMut = useCreateScoringMethodMutation()
  const editMut = useEditScoringMethodMutation()

  const requirements = reqsQuery.data ?? []
  const isSubmitting = createMut.isPending || editMut.isPending

  const form = useForm<
    ScoringMethodFormInput,
    unknown,
    ScoringMethodFormValues
  >({
    resolver: zodResolver(ScoringMethodFormSchema),
    defaultValues: {
      data_requirements_objective: '',
      name: '',
      formula: '',
      success_rate: '',
      description: '',
    },
  })

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      form.reset({
        data_requirements_objective:
          editing.data_requirements_objective ||
          editing.dataRequirementsObjective ||
          '',
        name: editing.name,
        formula: editing.formula,
        success_rate:
          editing.success_rate ?? editing.successRate ?? '',
        description: editing.description ?? '',
      })
    } else {
      form.reset({
        data_requirements_objective: requirements[0]?.id ?? '',
        name: '',
        formula: '',
        success_rate: '',
        description: '',
      })
    }
  }, [isOpen, editing, form, requirements])

  async function onSubmit(values: ScoringMethodFormValues) {
    try {
      const normalizedSuccessRate =
        values.success_rate === '' || values.success_rate === undefined
          ? null
          : Number(values.success_rate)

      if (editing) {
        const payload = emptyStringToNull(
          {
            scoring_method_id: editing.id,
            name: values.name,
            formula: values.formula,
            success_rate: normalizedSuccessRate,
            description: values.description ?? '',
          },
          ['description'],
        )
        await editMut.mutateAsync(payload)
      } else {
        const payload = emptyStringToNull(
          {
            data_requirements_objective: values.data_requirements_objective,
            name: values.name,
            formula: values.formula,
            success_rate: normalizedSuccessRate,
            description: values.description ?? '',
          },
          ['description'],
        )
        await createMut.mutateAsync(payload)
      }
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof ScoringMethodFormInput, { message: msg })
        }
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      isSubmitting={isSubmitting}
      onReset={() => form.reset()}
      title={editing ? 'Edit Metode Scoring' : 'Tambah Metode Scoring'}
      description="Definisikan rumus penilaian dan ambang keberhasilan untuk kebutuhan data."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <SelectField
          label="Kebutuhan Data Target"
          required
          disabled={Boolean(editing)}
          placeholder="— Pilih kebutuhan data —"
          options={requirements.map((r) => ({
            value: r.id,
            label: `${r.name} (${r.frequencyCode})`,
          }))}
          error={form.formState.errors.data_requirements_objective?.message}
          {...form.register('data_requirements_objective')}
        />

        <FormField
          label="Nama Metode"
          required
          placeholder="Contoh: Rasio Kelulusan Tepat Waktu"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />

        <TextareaField
          label="Formula"
          required
          rows={3}
          placeholder="Contoh: (lulus_tepat_waktu / total_mahasiswa) * 100"
          error={form.formState.errors.formula?.message}
          {...form.register('formula')}
        />

        <FormField
          label="Target Success Rate (Opsional)"
          type="number"
          step="0.01"
          placeholder="Contoh: 80"
          error={form.formState.errors.success_rate?.message}
          {...form.register('success_rate')}
        />

        <TextareaField
          label="Deskripsi (Opsional)"
          rows={2}
          placeholder="Keterangan singkat metode penilaian..."
          error={form.formState.errors.description?.message}
          {...form.register('description')}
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
            {editing ? 'Simpan Perubahan' : 'Buat Metode'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
