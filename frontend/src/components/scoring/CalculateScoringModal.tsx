'use client'

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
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
import {
  evaluateCrossRequirementMethod,
  extractCrossRefsFromFormula,
  findSamePeriodSubmission,
  getMethodCrossLinks,
} from '@/lib/scoring/cross-requirement'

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
  const queryClient = useQueryClient()
  const methodsQuery = useScoringMethodsQuery()
  const submissionsQuery = useSubmissionsQuery()
  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const calculateMut = useCalculateScoringMutation()
  const { role } = useSession()
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [crossPending, setCrossPending] = useState(false)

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
  const selectedSubmissionId = form.watch('submission_id')
  const selectedMethod = useMemo(
    () => methods.find((m) => m.id === selectedMethodId) ?? null,
    [methods, selectedMethodId],
  )
  const selectedSubmission = useMemo(
    () => submissions.find((s) => s.id === selectedSubmissionId) ?? null,
    [submissions, selectedSubmissionId],
  )

  const filteredSubmissions = useMemo(() => {
    const reqId = selectedMethod?.data_requirements_objective
    if (!reqId) return submissions
    return submissions.filter((s) => s.data_requirement_id === reqId)
  }, [submissions, selectedMethod])

  const crossDetection = useMemo(() => {
    if (!selectedMethod) {
      return { hasCrossRefs: false, refs: [], unresolvedAliases: [] }
    }
    const savedLinks = {
      ...getMethodCrossLinks(selectedMethod.id),
      ...getMethodCrossLinks(
        `${selectedMethod.data_requirements_objective || selectedMethod.dataRequirementsObjective || ''}::${selectedMethod.name}`,
      ),
    }
    return extractCrossRefsFromFormula(
      selectedMethod.formula,
      reqsQuery.data ?? [],
      savedLinks,
    )
  }, [selectedMethod, reqsQuery.data])

  const crossMatchStatus = useMemo(() => {
    if (!crossDetection.hasCrossRefs || !selectedSubmission) return null
    const allSubs = submissionsQuery.data ?? []
    const progId =
      selectedSubmission.program_study_id ||
      selectedSubmission.program_id ||
      null
    const items = crossDetection.refs.map((ref) => {
      const matched = findSamePeriodSubmission(
        allSubs,
        ref.requirementId,
        selectedSubmission.period_id,
        progId,
      )
      return {
        ...ref,
        matchedSubmission: matched,
      }
    })
    return {
      periodId: selectedSubmission.period_id,
      periodLabel:
        periodMap.get(selectedSubmission.period_id) ??
        selectedSubmission.period_id,
      items,
      missing: items.filter((i) => !i.matchedSubmission),
    }
  }, [crossDetection, selectedSubmission, submissionsQuery.data, periodMap])

  async function onSubmit(values: CalculateScoringFormValues) {
    setSubmitError(null)
    if (selectedMethod && crossDetection.hasCrossRefs) {
      const primarySub = submissions.find((s) => s.id === values.submission_id)
      if (!primarySub) {
        setSubmitError('Submission utama tidak ditemukan.')
        return
      }
      setCrossPending(true)
      try {
        const result = await evaluateCrossRequirementMethod({
          method: selectedMethod,
          primarySubmission: primarySub,
          allSubmissions: submissionsQuery.data ?? [],
          allRequirements: reqsQuery.data ?? [],
          periodLabel: periodMap.get(primarySub.period_id),
        })
        if (!result.ok) {
          setSubmitError(result.error || 'Kalkulasi lintas kebutuhan gagal.')
          showToast({
            variant: 'error',
            title: 'Kalkulasi lintas kebutuhan gagal',
            description: result.error || 'Kalkulasi lintas kebutuhan gagal.',
          })
          return
        }
        void queryClient.invalidateQueries({ queryKey: ['scoring', 'results'] })
        showToast({
          variant: 'success',
          title: `Skor lintas kebutuhan: ${result.value}`,
          description: result.description,
        })
        onClose()
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Gagal menghitung rumus lintas kebutuhan.'
        setSubmitError(message)
        showToast({
          variant: 'error',
          title: 'Kalkulasi lintas kebutuhan gagal',
          description: message,
        })
      } finally {
        setCrossPending(false)
      }
      return
    }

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
      isSubmitting={calculateMut.isPending || crossPending}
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

        {crossDetection.hasCrossRefs && (
          <div className="space-y-2">
            <div className="rounded-[7px] border border-[#C4B5FD] bg-[#F5F3FF] px-3 py-2.5 text-[11.5px] text-[#5B21B6]">
              <div className="font-bold">
                Rumus Lintas Kebutuhan Data (Berlaku untuk Semua Periode)
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6D28D9]">
                Pengolahan otomatis mencocokkan file dari{' '}
                <strong>
                  {crossDetection.refs.map((r) => r.requirementName).join(', ')}
                </strong>{' '}
                pada <strong>periode yang sama</strong> dengan submission utama.
              </p>
            </div>

            {crossMatchStatus && crossMatchStatus.missing.length > 0 && (
              <div className="rounded-[7px] border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11.5px] text-amber-900">
                <div className="font-bold">
                  ⚠ File Belum Lengkap untuk Periode {crossMatchStatus.periodLabel}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-amber-800">
                  Pengolahan membutuhkan file pada periode yang sama. Segera
                  unggah kebutuhan data berikut terlebih dahulu:
                </p>
                <ul className="mt-1.5 space-y-1">
                  {crossMatchStatus.missing.map((m) => (
                    <li
                      key={m.requirementId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/80 px-2 py-1 text-[11px]"
                    >
                      <span className="font-semibold text-amber-950">
                        {m.requirementName}
                      </span>
                      <Link
                        to={`/submissions/new?requirement_id=${encodeURIComponent(m.requirementId)}&period_id=${encodeURIComponent(crossMatchStatus.periodId)}`}
                        onClick={onClose}
                        className="font-bold text-brand-deep underline hover:text-brand-teal"
                      >
                        Unggah Sekarang &rarr;
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {crossMatchStatus && crossMatchStatus.missing.length === 0 && (
              <div className="rounded-[7px] border border-[#B7E4C7] bg-[#ECFDF3] px-3 py-2 text-[11px] font-semibold text-[#157F4A]">
                ✓ Semua file pasangan pada periode{' '}
                {crossMatchStatus.periodLabel} sudah tersedia dan siap diolah.
              </div>
            )}
          </div>
        )}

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
            isLoading={calculateMut.isPending || crossPending}
            loadingText="Menghitung..."
          >
            Mulai Kalkulasi
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
