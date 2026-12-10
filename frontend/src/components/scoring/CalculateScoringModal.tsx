'use client'

import { useMemo } from 'react'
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
import { useSession } from '@/features/session/session-context'
import { useMyDepartmentScopeQuery } from '@/features/session/use-my-scope'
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
  const { role } = useSession()
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()

  const methods = useMemo(() => {
    const all = methodsQuery.data ?? []
    if (!isLecturer) return all
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    return all.filter(
      (m) =>
        (m.data_requirements_objective ?? m.dataRequirementsObjective ?? '') !==
          '' && allowed.has(m.data_requirements_objective ?? m.dataRequirementsObjective ?? ''),
    )
  }, [methodsQuery.data, isLecturer, scopeQuery.data])

  const submissions = useMemo(() => {
    const all = submissionsQuery.data ?? []
    if (!isLecturer) return all
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    return all.filter((s) => allowed.has(s.data_requirement_id))
  }, [submissionsQuery.data, isLecturer, scopeQuery.data])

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
