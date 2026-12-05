'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/form-field'
import {
  useCalculateScoringMutation,
  useScoringMethodsQuery,
} from '@/features/scoring/use-scoring'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CalculateScoringFormSchema,
  type CalculateScoringFormValues,
} from '@/lib/api/schemas/scoring'

export interface CalculateScoringModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function CalculateScoringModal({
  isOpen,
  onClose,
}: CalculateScoringModalProps) {
  const methodsQuery = useScoringMethodsQuery()
  const submissionsQuery = useSubmissionsQuery()
  const calculateMut = useCalculateScoringMutation()

  const methods = methodsQuery.data ?? []
  const submissions = submissionsQuery.data ?? []

  const form = useForm<CalculateScoringFormValues>({
    resolver: zodResolver(CalculateScoringFormSchema),
    defaultValues: {
      scoring_method_id: '',
      submission_id: '',
    },
  })

  async function onSubmit(values: CalculateScoringFormValues) {
    try {
      await calculateMut.mutateAsync(values)
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CalculateScoringFormValues, {
            message: msg,
          })
        }
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      isSubmitting={calculateMut.isPending}
      onReset={() => form.reset()}
      title="Hitung Skor Submission"
      description="Jalankan kalkulasi metode penilaian terhadap submission yang dipilih."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <SelectField
          label="Metode Scoring"
          required
          placeholder="— Pilih metode scoring —"
          options={methods.map((m) => ({
            value: m.id,
            label: m.name,
          }))}
          error={form.formState.errors.scoring_method_id?.message}
          {...form.register('scoring_method_id')}
        />

        <SelectField
          label="Submission"
          required
          placeholder="— Pilih submission —"
          options={submissions.map((s) => ({
            value: s.id,
            label: `${s.id.slice(0, 8)} — ${s.status}`,
          }))}
          error={form.formState.errors.submission_id?.message}
          {...form.register('submission_id')}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={calculateMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={calculateMut.isPending}
            loadingText="Menghitung..."
          >
            Mulai Kalkulasi
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
