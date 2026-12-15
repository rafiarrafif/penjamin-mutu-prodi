'use client'

import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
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

const SUBMISSION_STATUS_LABEL: Record<string, string> = {
  hold: 'Menunggu',
  accept: 'Diterima',
  reject: 'Ditolak',
  revision: 'Revisi',
}

export default function CalculateScoringModal({
  isOpen,
  onClose,
}: CalculateScoringModalProps) {
  const { showToast } = useToast()
  const methodsQuery = useScoringMethodsQuery()
  const submissionsQuery = useSubmissionsQuery()
  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const calculateMut = useCalculateScoringMutation()
  const { role } = useSession()
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const reqMap = useMemo(
    () => new Map((reqsQuery.data ?? []).map((r) => [r.id, r.name])),
    [reqsQuery.data],
  )
  const periodMap = useMemo(
    () =>
      new Map(
        (periodsQuery.data ?? []).map((p) => [p.id, `${p.label} (${p.year})`]),
      ),
    [periodsQuery.data],
  )

  const methods = useMemo(() => {
    const all = methodsQuery.data ?? []
    if (!isLecturer) return all
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    return all.filter(
      (m) => {
        const reqId = m.data_requirements_objective ?? ''
        return reqId !== '' && allowed.has(reqId)
      },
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

  const selectedMethodId = form.watch('scoring_method_id')
  const selectedMethod = useMemo(
    () => methods.find((m) => m.id === selectedMethodId) ?? null,
    [methods, selectedMethodId],
  )

  const filteredSubmissions = useMemo(() => {
    const reqId = selectedMethod?.data_requirements_objective
    if (!reqId) return submissions
    return submissions.filter((s) => s.data_requirement_id === reqId)
  }, [submissions, selectedMethod])

  async function onSubmit(values: CalculateScoringFormValues) {
    setSubmitError(null)
    try {
      const res = await calculateMut.mutateAsync(values)
      showToast({
        variant: 'success',
        title: res.message.title || 'Kalkulasi scoring dimulai',
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CalculateScoringFormValues, {
            message: msg,
          })
        }
        setSubmitError(err.description || err.title)
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      } else {
        const message =
          err instanceof Error ? err.message : 'Gagal memulai kalkulasi scoring.'
        setSubmitError(message)
        showToast({
          variant: 'error',
          title: 'Gagal memulai kalkulasi',
          description: message,
        })
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      isSubmitting={calculateMut.isPending}
      onReset={() => {
        form.reset()
        setSubmitError(null)
      }}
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
            label: m.objective_requirement_name
              ? `${m.name} (${m.objective_requirement_name})`
              : m.name,
          }))}
          error={form.formState.errors.scoring_method_id?.message}
          {...form.register('scoring_method_id', {
            onChange: () => {
              form.setValue('submission_id', '')
            },
          })}
        />

        <SelectField
          label="Submission"
          required
          placeholder={
            selectedMethod && filteredSubmissions.length === 0
              ? '— Belum ada submission untuk kebutuhan data ini —'
              : '— Pilih submission —'
          }
          options={filteredSubmissions.map((s) => {
            const fileName = s.entry?.file_name || `File #${s.id.slice(0, 8)}`
            const reqName = reqMap.get(s.data_requirement_id)
            const periodLabel = periodMap.get(s.period_id)
            const context = [reqName, periodLabel].filter(Boolean).join(' · ')
            const statusLabel = SUBMISSION_STATUS_LABEL[s.status] ?? s.status
            return {
              value: s.id,
              label: context
                ? `${fileName} — ${context} [${statusLabel}]`
                : `${fileName} [${statusLabel}]`,
            }
          })}
          error={form.formState.errors.submission_id?.message}
          {...form.register('submission_id')}
        />

        {submitError && (
          <DangerBanner title="Gagal memulai kalkulasi">
            {submitError}
          </DangerBanner>
        )}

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
