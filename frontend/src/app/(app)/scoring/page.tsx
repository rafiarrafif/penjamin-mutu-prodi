'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/shared/BulkImportModal'
import { exportCsvRows } from '@/lib/api/download'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/form-field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { useProgramsQuery } from '@/features/programs/use-programs'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import {
  useAbortScoringMutation,
  useCalculateScoringMutation,
  useCreateScoringMethodMutation,
  useDeleteScoringMethodMutation,
  useDeleteScoringResultMutation,
  useScoringFailureLogsQuery,
  useScoringMethodsQuery,
  useScoringResultsQuery,
  useScoringResultsV2Query,
} from '@/features/scoring/use-scoring'
import {
  canCrudMasterData,
  canInputManualScore,
  formatRoleLabel,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError } from '@/lib/api/errors'
import {
  formatFriendlyError,
  formatFriendlyScoringStatus,
} from '@/lib/api/friendly-errors'
import type { ScoringMethod, ScoringResult } from '@/lib/api/schemas/scoring'
import { AMI_18_INDICATORS } from '@/lib/scoring/ami-indicators'
import {
  formatScoringTarget,
  getSavedTargetUnit,
  saveTargetUnit,
} from '@/lib/scoring/target-unit'

const LazyScoringMethodModal = lazy(
  () => import('@/components/scoring/ScoringMethodModal'),
)
const LazyCalculateScoringModal = lazy(
  () => import('@/components/scoring/CalculateScoringModal'),
)
const LazyManualScoringModal = lazy(
  () => import('@/components/scoring/ManualScoringModal'),
)
const LazyScoringThreadPanel = lazy(
  () => import('@/components/scoring/ScoringThreadPanel'),
)
const LazyScoringResultDetailModal = lazy(
  () => import('@/components/scoring/ScoringResultDetailModal'),
)
const LazyMiniworldViewScoringPanel = lazy(
  () => import('@/components/scoring/MiniworldViewScoringPanel'),
)

type ScoringTab = 'methods' | 'results' | 'miniworld'

export default function ScoringPage() {
  const { role } = useSession()
  const { showToast } = useToast()
  const canManage = canCrudMasterData(role)
  const canManual = canInputManualScore(role)
  const [searchParams, setSearchParams] = useSearchParams()
  const filterProgramId = searchParams.get('program_id') ?? ''
  const filterSubmissionId = searchParams.get('submission_id') ?? ''
  const urlTab = searchParams.get('tab')
  const [retryingFailed, setRetryingFailed] = useState(false)

  const setFilterProgramId = (val: string) => {
    const next = new URLSearchParams(searchParams)
    if (val) next.set('program_id', val)
    else next.delete('program_id')
    setSearchParams(next, { replace: true })
  }

  const setFilterSubmissionId = (val: string) => {
    const next = new URLSearchParams(searchParams)
    if (val) next.set('submission_id', val)
    else next.delete('submission_id')
    setSearchParams(next, { replace: true })
  }

  const clearSubmissionFilter = () => {
    setFilterSubmissionId('')
  }

  const [tab, setTab] = useState<ScoringTab>(
    urlTab === 'miniworld'
      ? 'miniworld'
      : urlTab === 'results' || Boolean(filterSubmissionId)
        ? 'results'
        : 'methods',
  )
  const [filterReqId, setFilterReqId] = useState('')
  const [filterResultStatus, setFilterResultStatus] = useState('')
  const [filterTargetStatus, setFilterTargetStatus] = useState<
    '' | 'met' | 'unmet' | 'no_target'
  >('')
  const [filterResultMethodId, setFilterResultMethodId] = useState('')
  const [filterResultPeriodId, setFilterResultPeriodId] = useState('')
  const [methodModalOpen, setMethodModalOpen] = useState(false)
  const [bulkMethodsOpen, setBulkMethodsOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<ScoringMethod | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ScoringMethod | null>(null)
  const [deleteResultTarget, setDeleteResultTarget] =
    useState<ScoringResult | null>(null)
  const [calcModalOpen, setCalcModalOpen] = useState(false)
  const [manualTarget, setManualTarget] = useState<ScoringResult | null>(null)
  const [detailTarget, setDetailTarget] = useState<ScoringResult | null>(null)
  const [threadResultId, setThreadResultId] = useState<string | null>(null)

  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const programsQuery = useProgramsQuery()
  const submissionsQuery = useSubmissionsQuery()
  const methodsQuery = useScoringMethodsQuery(filterReqId || undefined)
  const resultsQuery = useScoringResultsQuery()
  const v2ResultsQuery = useScoringResultsV2Query({
    ...(filterProgramId ? { program_id: filterProgramId } : {}),
  })
  const failureLogsQuery = useScoringFailureLogsQuery(tab === 'results')

  const programs = useMemo(() => programsQuery.data ?? [], [programsQuery.data])
  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.id, p])),
    [programs],
  )
  const submissionMap = useMemo(
    () => new Map((submissionsQuery.data ?? []).map((s) => [s.id, s])),
    [submissionsQuery.data],
  )
  const methodMap = useMemo(
    () => new Map((methodsQuery.data ?? []).map((m) => [m.id, m])),
    [methodsQuery.data],
  )

  function getTargetEvaluation(r: ScoringResult): {
    status: 'met' | 'unmet' | 'no_target' | 'pending'
    targetLabel: string | null
  } {
    const st = String(r.status || '').toLowerCase()
    if (st === 'failed' || st === 'loading') {
      return { status: 'pending', targetLabel: null }
    }
    const mId = r.scoring_method_id || r.scoringMethodId || ''
    const method = methodMap.get(mId)
    const rawTarget = method?.success_rate ?? method?.successRate
    if (
      rawTarget === null ||
      rawTarget === undefined ||
      Number.isNaN(Number(rawTarget))
    ) {
      return { status: 'no_target', targetLabel: null }
    }
    const targetNum = Number(rawTarget)
    const reqId =
      method?.data_requirements_objective ||
      method?.dataRequirementsObjective ||
      ''
    const unit =
      method?.target_unit ??
      getSavedTargetUnit(method?.id, `${reqId}::${method?.name ?? ''}`)
    const targetLabel = formatScoringTarget(targetNum, unit)

    const rawScore = r.final_score ?? r.score ?? r.result
    const cleanedScore =
      typeof rawScore === 'number'
        ? rawScore
        : typeof rawScore === 'string'
          ? Number(rawScore.replace(/[^\d.-]/g, ''))
          : Number.NaN

    if (!Number.isFinite(cleanedScore)) {
      return { status: 'no_target', targetLabel }
    }
    return {
      status: cleanedScore >= targetNum ? 'met' : 'unmet',
      targetLabel,
    }
  }

  const mergedResults = useMemo(() => {
    const base = resultsQuery.data ?? []
    const v2 = v2ResultsQuery.data ?? []
    const byId = new Map<string, ScoringResult>()
    const enrich = (r: ScoringResult): ScoringResult => {
      const subId = r.submission_id || r.submissionId || ''
      const sub = subId ? submissionMap.get(subId) : undefined
      if (!sub) return r
      return {
        ...r,
        program_study_id:
          r.program_study_id ?? r.program_id ?? sub.program_study_id ?? null,
        program_id:
          r.program_id ?? r.program_study_id ?? sub.program_id ?? null,
        program_code: r.program_code ?? sub.program_code ?? null,
        program_name: r.program_name ?? sub.program_name ?? null,
      }
    }
    for (const raw of base) {
      const r = enrich(raw)
      if (filterProgramId && r.program_id && r.program_id !== filterProgramId) {
        continue
      }
      const key =
        r.id ||
        `${r.scoring_method_id || r.scoringMethodId}-${r.submission_id || r.submissionId}`
      byId.set(key, r)
    }
    for (const raw of v2) {
      const r = enrich(raw)
      const key =
        r.id ||
        `${r.scoring_method_id || r.scoringMethodId}-${r.submission_id || r.submissionId}`
      byId.set(key, r)
    }
    const all = Array.from(byId.values())
    return all.filter((r) => {
      if (
        filterSubmissionId &&
        (r.submission_id || r.submissionId || '') !== filterSubmissionId
      ) {
        return false
      }
      if (filterResultStatus) {
        const st = String(r.status || '').toLowerCase()
        if (filterResultStatus === 'finished') {
          if (st === 'failed' || st === 'loading') return false
        } else if (st !== filterResultStatus) {
          return false
        }
      }
      if (
        filterResultMethodId &&
        (r.scoring_method_id || r.scoringMethodId || '') !== filterResultMethodId
      ) {
        return false
      }
      if (filterResultPeriodId) {
        const subId = r.submission_id || r.submissionId || ''
        const pId = r.period_id || (subId ? submissionMap.get(subId)?.period_id : '')
        if (pId !== filterResultPeriodId) return false
      }
      if (filterTargetStatus) {
        const ev = getTargetEvaluation(r)
        if (ev.status !== filterTargetStatus) return false
      }
      return true
    })
  }, [
    resultsQuery.data,
    v2ResultsQuery.data,
    submissionMap,
    methodMap,
    filterProgramId,
    filterSubmissionId,
    filterResultStatus,
    filterTargetStatus,
    filterResultMethodId,
    filterResultPeriodId,
  ])

  const lv2Aggregate = useMemo(() => {
    const byMethod = new Map<string, { sum: number; count: number }>()
    for (const r of mergedResults) {
      const mId = r.scoring_method_id || r.scoringMethodId || ''
      const val = r.final_score ?? r.score
      if (!mId || typeof val !== 'number') continue
      const entry = byMethod.get(mId) ?? { sum: 0, count: 0 }
      entry.sum += val
      entry.count += 1
      byMethod.set(mId, entry)
    }
    return Array.from(byMethod.entries()).map(([methodId, { sum, count }]) => ({
      methodId,
      avg: count > 0 ? sum / count : 0,
      count,
    }))
  }, [mergedResults])

  const createMethodMut = useCreateScoringMethodMutation()
  const deleteMut = useDeleteScoringMethodMutation()
  const deleteResultMut = useDeleteScoringResultMutation()
  const abortMut = useAbortScoringMutation()
  const calculateMut = useCalculateScoringMutation()
  const failureLogMap = failureLogsQuery.data ?? {}

  const resultStats = useMemo(() => {
    let finished = 0
    let failed = 0
    let loading = 0
    for (const r of mergedResults) {
      const s = String(r.status || '').toLowerCase()
      if (s === 'failed') failed++
      else if (s === 'loading') loading++
      else finished++
    }
    return { total: mergedResults.length, finished, failed, loading }
  }, [mergedResults])

  const requirements = reqsQuery.data ?? []
  const reqNameMap = useMemo(
    () => new Map(requirements.map((r) => [r.id, r.name])),
    [requirements],
  )
  const methodNameMap = useMemo(
    () => new Map((methodsQuery.data ?? []).map((m) => [m.id, m.name])),
    [methodsQuery.data],
  )

  const methodColumns: DataTableColumn<ScoringMethod>[] = [
    {
      key: 'name',
      header: 'Nama Metode',
      render: (m) => (
        <div>
          <div className="font-bold text-ink-primary">{m.name}</div>
          {m.description && (
            <div className="mt-0.5 text-[11px] text-ink-muted">
              {m.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'objective',
      header: 'Kebutuhan Data',
      render: (m) => {
        const reqId =
          m.data_requirements_objective || m.dataRequirementsObjective || ''
        return (
          <span className="text-[12px] text-ink-secondary">
            {reqNameMap.get(reqId) ?? reqId}
          </span>
        )
      },
    },
    {
      key: 'formula',
      header: 'Formula',
      render: (m) => (
        <code className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
          {m.formula}
        </code>
      ),
    },
    {
      key: 'success_rate',
      header: 'Target',
      render: (m) => {
        const rate = m.success_rate ?? m.successRate
        const reqId =
          m.data_requirements_objective || m.dataRequirementsObjective || ''
        const unit =
          m.target_unit ?? getSavedTargetUnit(m.id, `${reqId}::${m.name}`)
        return (
          <span className="tabular-nums text-[12px] text-ink-secondary">
            {formatScoringTarget(rate, unit)}
          </span>
        )
      },
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Aksi',
            align: 'right' as const,
            render: (m: ScoringMethod) => (
              <div className="inline-flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingMethod(m)
                    setMethodModalOpen(true)
                  }}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger-outline"
                  onClick={() => setDeleteTarget(m)}
                >
                  Hapus
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ]

  const resultColumns: DataTableColumn<ScoringResult>[] = [
    {
      key: 'method',
      header: 'Metode Scoring',
      render: (r) => {
        const id = r.scoring_method_id || r.scoringMethodId || ''
        return (
          <span className="font-semibold text-ink-primary">
            {methodNameMap.get(id) ?? id}
          </span>
        )
      },
    },
    {
      key: 'submission',
      header: 'Dokumen & Pengajuan',
      render: (r) => {
        const subId = r.submission_id || r.submissionId || ''
        const sub = subId ? submissionMap.get(subId) : undefined
        const reqTitle = sub
          ? reqNameMap.get(sub.data_requirement_id) ?? sub.data_requirement_id
          : null
        const fileName = sub?.entry?.file_name
        if (!subId) return <span className="text-[12px] text-ink-muted">—</span>
        return (
          <div className="flex flex-col gap-0.5">
            <Link
              to={`/submissions/${subId}`}
              className="text-[12px] font-semibold text-brand-deep hover:underline"
            >
              {reqTitle || `Dokumen #${subId.slice(0, 8)}`}
            </Link>
            <span className="text-[11px] text-ink-muted">
              {fileName || `ID: ${subId.slice(0, 8)}…`}
            </span>
          </div>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        const status = String(r.status || '').toLowerCase()
        const pillClass =
          status === 'failed'
            ? 'border border-danger-border bg-danger-soft text-danger-text'
            : status === 'loading'
              ? 'border border-amber-300 bg-amber-50 text-amber-800'
              : 'bg-surface-tinted text-brand-teal'
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pillClass}`}
          >
            {formatFriendlyScoringStatus(r.status)}
          </span>
        )
      },
    },
    {
      key: 'target_status',
      header: 'Capaian Target',
      render: (r) => {
        const ev = getTargetEvaluation(r)
        if (ev.status === 'pending') {
          return <span className="text-[11.5px] text-ink-muted">—</span>
        }
        if (ev.status === 'met') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex w-fit items-center rounded-full border border-[#B7E4C7] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#157F4A]">
                ✓ Memenuhi Target
              </span>
              {ev.targetLabel && (
                <span className="text-[10.5px] text-ink-muted">
                  Target: ≥ {ev.targetLabel}
                </span>
              )}
            </div>
          )
        }
        if (ev.status === 'unmet') {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex w-fit items-center rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold text-danger-text">
                ✕ Belum Memenuhi
              </span>
              {ev.targetLabel && (
                <span className="text-[10.5px] text-ink-muted">
                  Target: ≥ {ev.targetLabel}
                </span>
              )}
            </div>
          )
        }
        return (
          <span className="inline-flex w-fit items-center rounded-full border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-medium text-ink-muted">
            Tanpa Target
          </span>
        )
      },
    },
    {
      key: 'score',
      header: 'Hasil / Skor',
      render: (r) => {
        const finalVal = r.final_score ?? r.score
        const autoVal = r.auto_score
        const methodId = r.scoring_method_id || r.scoringMethodId || ''
        const subId = r.submission_id || r.submissionId || ''
        const logKey = `${subId}:${methodId}`
        const failureReason =
          r.status === 'failed'
            ? r.error_message ||
              failureLogMap[logKey] ||
              'Kalkulasi gagal: pastikan file submission berformat CSV valid, template kolom requirement sudah terisi, dan nama kolom cocok dengan formula.'
            : null
        return (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span className="font-bold tabular-nums text-ink-primary">
                {finalVal !== null && finalVal !== undefined
                  ? finalVal
                  : r.result !== undefined && r.result !== null
                    ? String(r.result)
                    : '—'}
              </span>
              {r.source && (
                <Badge variant="outline" className="text-[10px]">
                  {r.source}
                </Badge>
              )}
              {r.is_provisional && (
                <Badge variant="secondary" className="text-[10px]">
                  Provisional
                </Badge>
              )}
            </div>
            {failureReason && (
              <div className="max-w-md space-y-0.5 text-[11px] leading-snug text-danger-text">
                <div>{formatFriendlyError(failureReason)}</div>
              </div>
            )}
            {autoVal !== null &&
              autoVal !== undefined &&
              autoVal !== finalVal && (
                <span className="text-[11px] text-ink-muted">
                  Skor Otomatis: {autoVal}
                </span>
              )}
            {(r.description || r.manual_reason) && (
              <span className="text-[11px] text-[#3A4752]">
                {r.description || r.manual_reason}
              </span>
            )}
            {(r.program_study_id || r.program_id) && (
              <span className="font-mono text-[10.5px] text-brand-teal">
                {r.program_code ||
                  programMap.get(r.program_study_id || r.program_id || '')
                    ?.code ||
                  r.program_study_id ||
                  r.program_id}
              </span>
            )}
          </div>
        )
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (r) => {
        const methodId = r.scoring_method_id || r.scoringMethodId || ''
        const subId = r.submission_id || r.submissionId || ''
        const rowId = r.id || `${methodId}-${subId}`
        return (
          <div className="inline-flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDetailTarget(r)}
            >
              Detail &amp; Aksi
            </Button>
            {r.status === 'failed' && methodId && subId ? (
              <Button
                size="sm"
                variant="outline"
                isLoading={calculateMut.isPending}
                onClick={() =>
                  void calculateMut.mutateAsync({
                    scoring_method_id: methodId,
                    submission_id: subId,
                  })
                }
              >
                Hitung Ulang
              </Button>
            ) : r.status === 'loading' && methodId && subId ? (
              <Button
                size="sm"
                variant="danger-outline"
                isLoading={abortMut.isPending}
                onClick={() =>
                  void abortMut.mutateAsync({
                    scoring_method_id: methodId,
                    submission_id: subId,
                  })
                }
              >
                Batalkan
              </Button>
            ) : canManual ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setManualTarget(r)}
              >
                Skor Manual
              </Button>
            ) : null}
          </div>
        )
      },
    },
  ]

  const activeError = tab === 'methods' ? methodsQuery.error : resultsQuery.error

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Scoring & Penilaian Mutu"
        description="Kelola formula metode penilaian dan pantau hasil kalkulasi skor submission."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {mergedResults.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  const rows = mergedResults.map((r) => {
                    const mId = r.scoring_method_id || r.scoringMethodId || ''
                    const subId = r.submission_id || r.submissionId || ''
                    const sub = subId ? submissionMap.get(subId) : undefined
                    const reqName = sub
                      ? reqNameMap.get(sub.data_requirement_id) ?? ''
                      : ''
                    const progId = r.program_study_id || r.program_id || ''
                    const progCode =
                      r.program_code || programMap.get(progId)?.code || '—'
                    const finalVal =
                      r.final_score ?? r.score ?? r.result ?? ''
                    return [
                      'Lv1 (Prodi)',
                      progCode,
                      methodNameMap.get(mId) ?? mId,
                      reqName,
                      formatFriendlyScoringStatus(r.status),
                      String(finalVal),
                      r.source ?? 'AUTO',
                      r.description || r.manual_reason || '',
                    ]
                  })
                  const lv2Rows = lv2Aggregate.map((agg) => [
                    'Lv2 (Rata-rata Fakultas)',
                    'SEMUA PRODI',
                    methodNameMap.get(agg.methodId) ?? agg.methodId,
                    `Rata-rata dari ${agg.count} prodi`,
                    'Selesai',
                    agg.avg.toFixed(2),
                    'AGREGAT',
                    '',
                  ])
                  exportCsvRows(
                    `rekap-ami-simutu-${new Date().toISOString().slice(0, 10)}.csv`,
                    [
                      'Tingkat',
                      'Program Studi',
                      'Metode / Indikator',
                      'Kebutuhan Data',
                      'Status',
                      'Skor Akhir',
                      'Sumber',
                      'Keterangan',
                    ],
                    [...rows, ...lv2Rows],
                  )
                }}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Ekspor Rekap AMI
              </Button>
            )}
            {canManage && (
              <Button
                variant="outline"
                onClick={() => setBulkMethodsOpen(true)}
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Impor Bulk Metode
              </Button>
            )}
            {tab === 'results' ? (
              <PageHeaderAction
                label="Hitung Skor"
                onClick={() => setCalcModalOpen(true)}
              />
            ) : (
              canManage && (
                <PageHeaderAction
                  label="Buat Metode"
                  onClick={() => {
                    setEditingMethod(null)
                    setMethodModalOpen(true)
                  }}
                />
              )
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Metode Skoring Aktif
          </div>
          <div className="mt-1 text-[22px] font-extrabold tabular-nums text-ink-primary">
            {methodsQuery.data?.length ?? 0}
          </div>
        </div>
        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Total Hasil Kalkulasi
          </div>
          <div className="mt-1 text-[22px] font-extrabold tabular-nums text-ink-primary">
            {resultStats.total}
          </div>
        </div>
        <div className="rounded-[8px] border border-[#C4E6D3] bg-[#F2FBF6] px-4 py-3">
          <div className="text-[11px] font-semibold text-[#157F4A]">
            Berhasil / Selesai
          </div>
          <div className="mt-1 text-[22px] font-extrabold tabular-nums text-[#157F4A]">
            {resultStats.finished}
          </div>
        </div>
        <div className="rounded-[8px] border border-[#F3C6C6] bg-[#FFF5F5] px-4 py-3">
          <div className="text-[11px] font-semibold text-danger-text">
            Gagal / Perlu Perhatian
          </div>
          <div className="mt-1 text-[22px] font-extrabold tabular-nums text-danger-text">
            {resultStats.failed}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs<ScoringTab>
          value={tab}
          onChange={setTab}
          items={[
            {
              id: 'methods',
              label: `Metode Scoring (${methodsQuery.data?.length ?? 0})`,
            },
            {
              id: 'results',
              label: `Hasil Kalkulasi (${mergedResults.length})`,
            },
            {
              id: 'miniworld',
              label: 'Miniworld & View Skoring',
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'methods' && (
            <div className="w-full sm:w-72">
              <SelectField
                label="Filter Kebutuhan Data"
                placeholder="Semua Kebutuhan Data"
                value={filterReqId}
                onChange={(e) => setFilterReqId(e.target.value)}
                options={requirements.map((r) => ({
                  value: r.id,
                  label: r.name,
                }))}
              />
            </div>
          )}
          <RefreshButton
            label={tab === 'methods' ? 'Muat Ulang Metode' : 'Muat Ulang Hasil'}
            isRefreshing={
              tab === 'methods'
                ? methodsQuery.isFetching
                : resultsQuery.isFetching ||
                  v2ResultsQuery.isFetching ||
                  failureLogsQuery.isFetching
            }
            onRefresh={() => {
              if (tab === 'methods') {
                return methodsQuery.refetch()
              }
              return Promise.all([
                resultsQuery.refetch(),
                v2ResultsQuery.refetch(),
                failureLogsQuery.refetch(),
              ])
            }}
          />
        </div>
      </div>

      {activeError && (
        <DangerBanner
          title={
            activeError instanceof ApiError
              ? activeError.title
              : 'Gagal memuat data scoring'
          }
        >
          {activeError instanceof ApiError
            ? activeError.description
            : 'Terjadi kesalahan saat mengambil data dari server.'}
        </DangerBanner>
      )}

      {tab === 'miniworld' ? (
        <Suspense fallback={<TableSkeleton rows={5} />}>
          <LazyMiniworldViewScoringPanel
            programs={programs}
            periods={periodsQuery.data ?? []}
            requirements={requirements}
            methods={methodsQuery.data ?? []}
          />
        </Suspense>
      ) : tab === 'methods' ? (
        methodsQuery.isLoading ? (
          <TableSkeleton rows={5} />
        ) : (
          <DataTable
            columns={methodColumns}
            data={methodsQuery.data ?? []}
            getRowKey={(m) => m.id}
            searchPlaceholder="Cari nama metode, formula, atau deskripsi..."
            searchFilter={(m, q) =>
              m.name.toLowerCase().includes(q) ||
              m.formula.toLowerCase().includes(q) ||
              (m.description ?? '').toLowerCase().includes(q)
            }
            emptyTitle="Belum ada metode scoring"
            emptyDescription="Buka Detail Kebutuhan Data pada menu Master Kebutuhan Data untuk menambahkan metode scoring."
          />
        )
      ) : resultsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] px-4 py-3">
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <div className="w-full sm:w-52">
                <SearchableSelect
                  aria-label="Filter Program Studi Skor"
                  placeholder="Semua Prodi (Agregat Lv2)"
                  className="h-8 text-[12px]"
                  value={filterProgramId}
                  onChange={(e) => setFilterProgramId(e.target.value)}
                  options={programs.map((p) => ({
                    value: p.id,
                    label: `${p.code} — ${p.name}`,
                  }))}
                />
              </div>
              <div className="w-full sm:w-48">
                <SearchableSelect
                  aria-label="Filter Metode Skor"
                  placeholder="Semua Metode"
                  className="h-8 text-[12px]"
                  value={filterResultMethodId}
                  onChange={(e) => setFilterResultMethodId(e.target.value)}
                  options={(methodsQuery.data ?? []).map((m) => ({
                    value: m.id,
                    label: m.name,
                  }))}
                />
              </div>
              <div className="w-full sm:w-44">
                <SearchableSelect
                  aria-label="Filter Periode Skor"
                  placeholder="Semua Periode"
                  className="h-8 text-[12px]"
                  value={filterResultPeriodId}
                  onChange={(e) => setFilterResultPeriodId(e.target.value)}
                  options={(periodsQuery.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.label} (${p.year})`,
                  }))}
                />
              </div>
              <div className="w-full sm:w-56">
                <SearchableSelect
                  aria-label="Filter Submission Skor"
                  placeholder="Semua Submission"
                  className="h-8 text-[12px]"
                  value={filterSubmissionId}
                  onChange={(e) => setFilterSubmissionId(e.target.value)}
                  options={(submissionsQuery.data ?? []).map((sub) => {
                    const reqName =
                      reqNameMap.get(sub.data_requirement_id) ?? 'Submission'
                    const prog =
                      sub.program_code ||
                      programMap.get(
                        sub.program_study_id || sub.program_id || '',
                      )?.code ||
                      ''
                    const file = sub.entry?.file_name
                      ? ` · ${sub.entry.file_name}`
                      : ''
                    return {
                      value: sub.id,
                      label: `${prog ? `[${prog}] ` : ''}${reqName}${file}`,
                    }
                  })}
                />
              </div>
              <div className="w-full sm:w-40">
                <SearchableSelect
                  aria-label="Filter Status Skor"
                  placeholder="Semua Status"
                  className="h-8 text-[12px]"
                  value={filterResultStatus}
                  onChange={(e) => setFilterResultStatus(e.target.value)}
                  options={[
                    { value: 'finished', label: 'Selesai' },
                    { value: 'failed', label: 'Gagal Dihitung' },
                    { value: 'loading', label: 'Sedang Dihitung' },
                  ]}
                />
              </div>
              <div className="w-full sm:w-44">
                <SearchableSelect
                  aria-label="Filter Capaian Target"
                  placeholder="Semua Capaian Target"
                  className="h-8 text-[12px]"
                  value={filterTargetStatus}
                  onChange={(e) =>
                    setFilterTargetStatus(
                      e.target.value as '' | 'met' | 'unmet' | 'no_target',
                    )
                  }
                  options={[
                    { value: 'met', label: '✓ Memenuhi Target' },
                    { value: 'unmet', label: '✕ Belum Memenuhi' },
                    { value: 'no_target', label: 'Tanpa Target' },
                  ]}
                />
              </div>
              {resultStats.failed > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={retryingFailed}
                  loadingText="Menghitung ulang..."
                  onClick={() => {
                    const failedItems = mergedResults.filter(
                      (r) => String(r.status || '').toLowerCase() === 'failed',
                    )
                    if (failedItems.length === 0) return
                    setRetryingFailed(true)
                    void Promise.allSettled(
                      failedItems.map((r) => {
                        const mId =
                          r.scoring_method_id || r.scoringMethodId || ''
                        const sId = r.submission_id || r.submissionId || ''
                        if (!mId || !sId) return Promise.resolve()
                        return calculateMut.mutateAsync({
                          scoring_method_id: mId,
                          submission_id: sId,
                        })
                      }),
                    )
                      .then((settled) => {
                        const okCount = settled.filter(
                          (s) => s.status === 'fulfilled',
                        ).length
                        showToast({
                          variant: okCount > 0 ? 'success' : 'error',
                          title: 'Hitung ulang selesai dipicu',
                          description: `${okCount} dari ${failedItems.length} kalkulasi gagal telah dikirim ulang.`,
                        })
                        void resultsQuery.refetch()
                        void v2ResultsQuery.refetch()
                      })
                      .finally(() => setRetryingFailed(false))
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hitung Ulang Gagal ({resultStats.failed})</span>
                </Button>
              )}
            </div>
            {filterSubmissionId && (
              <div className="flex items-center gap-2 rounded-[6px] border border-[#BEE0F0] bg-[#EEF8FD] px-2.5 py-1 text-[11.5px] text-[#0E5A7A]">
                <span>
                  Submission:{' '}
                  <code className="font-mono font-bold">
                    {filterSubmissionId.slice(0, 8)}…
                  </code>
                </span>
                <button
                  type="button"
                  onClick={clearSubmissionFilter}
                  className="font-semibold underline hover:no-underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            )}
            {lv2Aggregate.length > 0 && (
              <div className="text-[12px] text-ink-muted">
                Agregat Lv2 aktif:{' '}
                <strong className="text-[#1E252B]">
                  {lv2Aggregate.length} indikator
                </strong>
              </div>
            )}
          </div>

          <DataTable
            columns={resultColumns}
            data={mergedResults}
            getRowKey={(r) =>
              r.id ||
              `${r.scoring_method_id || r.scoringMethodId || 'm'}-${r.submission_id || r.submissionId || 's'}`
            }
            searchPlaceholder="Cari metode, nama kebutuhan, prodi, atau hasil..."
            searchFilter={(r, q) => {
              const mId = r.scoring_method_id || r.scoringMethodId || ''
              const subId = r.submission_id || r.submissionId || ''
              const sub = subId ? submissionMap.get(subId) : undefined
              const mName = methodNameMap.get(mId) ?? mId
              const rName = sub ? reqNameMap.get(sub.data_requirement_id) ?? '' : ''
              const fName = sub?.entry?.file_name ?? ''
              return (
                mName.toLowerCase().includes(q) ||
                rName.toLowerCase().includes(q) ||
                fName.toLowerCase().includes(q) ||
                (r.program_code ?? '').toLowerCase().includes(q) ||
                String(r.result ?? '').toLowerCase().includes(q)
              )
            }}
            emptyTitle="Belum ada hasil kalkulasi"
            emptyDescription="Klik tombol + Hitung Skor di pojok kanan atas untuk memulai kalkulasi."
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus metode scoring?"
        description={`Metode "${deleteTarget?.name ?? ''}" akan dihapus dari sistem.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          void deleteMut
            .mutateAsync({ scoring_method_id: deleteTarget.id })
            .then(() => setDeleteTarget(null))
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteResultTarget)}
        title="Hapus hasil scoring?"
        description="Hasil kalkulasi / skor untuk submission ini akan dihapus."
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteResultMut.isPending}
        onCancel={() => setDeleteResultTarget(null)}
        onConfirm={() => {
          if (!deleteResultTarget) return
          const mId =
            deleteResultTarget.scoring_method_id ||
            deleteResultTarget.scoringMethodId ||
            ''
          const sId =
            deleteResultTarget.submission_id ||
            deleteResultTarget.submissionId ||
            ''
          const pId = deleteResultTarget.period_id || ''
          if (!mId || !sId || !pId) return
          void deleteResultMut
            .mutateAsync({
              data_submission_id: sId,
              scoring_method_id: mId,
              period_id: pId,
            })
            .then(() => setDeleteResultTarget(null))
        }}
      />

      {methodModalOpen && (
        <Suspense fallback={null}>
          <LazyScoringMethodModal
            isOpen={methodModalOpen}
            editing={editingMethod}
            onClose={() => {
              setMethodModalOpen(false)
              setEditingMethod(null)
            }}
          />
        </Suspense>
      )}

      <BulkImportModal
        isOpen={bulkMethodsOpen}
        onClose={() => setBulkMethodsOpen(false)}
        title="Impor Bulk Metode Skoring (CSV)"
        description="Buat banyak metode skoring sekaligus dari file CSV. Nama kebutuhan data akan dicocokkan otomatis dengan Master Kebutuhan Data."
        templateFilename="template-bulk-metode-skoring.csv"
        expectedColumnsHelp="kebutuhan_data, nama_metode, formula, target, satuan_target, deskripsi"
        templateCsv={[
          'kebutuhan_data,nama_metode,formula,target,satuan_target,deskripsi',
          'Nilai EAP Mahasiswa,Rata-rata Nilai EAP,round(mean(Nilai_EAP), 2),500,angka,Rata-rata skor EAP mahasiswa',
          'Data Dosen Tetap,Jumlah NDTPS,count(NIDN),12,dosen,Minimal 12 dosen tetap sesuai bidang',
        ].join('\n')}
        presetActions={[
          {
            label: 'Muat Preset 18 Indikator AMI',
            csv: [
              'kebutuhan_data,nama_metode,formula,target,satuan_target,deskripsi',
              ...AMI_18_INDICATORS.map((ind) => {
                const defaultReq = requirements[0]?.name || 'Ganti_Nama_Kebutuhan'
                const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
                return [
                  esc(defaultReq),
                  esc(`${ind.code} — ${ind.name}`),
                  esc(ind.formula || '0'),
                  ind.kind === 'skor' ? '3.5' : '1',
                  ind.kind === 'skor' ? 'skor' : 'angka',
                  esc(ind.note),
                ].join(',')
              }),
            ].join('\n'),
          },
        ]}
        onImportRow={async (row) => {
          const reqInput = (
            row.kebutuhan_data ||
            row.data_requirements_objective ||
            row.requirement ||
            ''
          ).trim()
          const matchedReq = requirements.find(
            (r) =>
              r.id === reqInput ||
              r.name.toLowerCase() === reqInput.toLowerCase(),
          )
          if (!matchedReq) {
            throw new Error(
              `Kebutuhan data "${reqInput}" tidak ditemukan di Master Kebutuhan Data`,
            )
          }
          const name = (row.nama_metode || row.name || '').trim()
          const formula = (row.formula || '').trim()
          if (!name || !formula) {
            throw new Error('nama_metode dan formula wajib diisi')
          }
          const rawTarget = (row.target || row.success_rate || '').trim()
          const numTarget =
            rawTarget !== '' && Number.isFinite(Number(rawTarget))
              ? Number(rawTarget)
              : null
          const unit = (row.satuan_target || row.target_unit || 'angka').trim()
          const desc = (row.deskripsi || row.description || '').trim()
          const res = await createMethodMut.mutateAsync({
            data_requirements_objective: matchedReq.id,
            name,
            formula,
            success_rate: numTarget,
            ...(desc ? { description: desc } : {}),
          })
          const createdId = res.data?.[0]?.id
          saveTargetUnit(unit, createdId, `${matchedReq.id}::${name}`)
          return { label: name, message: `Tersimpan (${matchedReq.name})` }
        }}
      />

      {calcModalOpen && (
        <Suspense fallback={null}>
          <LazyCalculateScoringModal
            isOpen={calcModalOpen}
            onClose={() => setCalcModalOpen(false)}
          />
        </Suspense>
      )}

      {manualTarget && (
        <Suspense fallback={null}>
          <LazyManualScoringModal
            open={Boolean(manualTarget)}
            onClose={() => setManualTarget(null)}
            resultId={manualTarget.id}
            programId={
              manualTarget.program_id ||
              filterProgramId ||
              programs[0]?.id ||
              '11111111-1111-4111-8111-111111111101'
            }
            scoringMethodId={
              manualTarget.scoring_method_id ||
              manualTarget.scoringMethodId ||
              ''
            }
            periodId={manualTarget.period_id ?? undefined}
            dataSubmissionId={
              manualTarget.submission_id || manualTarget.submissionId
            }
            currentAutoScore={manualTarget.auto_score ?? manualTarget.score}
            currentFinalScore={
              manualTarget.final_score ??
              manualTarget.score ??
              (manualTarget.result !== undefined && manualTarget.result !== null
                ? String(manualTarget.result)
                : null)
            }
            isProvisional={manualTarget.is_provisional}
          />
        </Suspense>
      )}

      {threadResultId && (
        <Suspense fallback={null}>
          <LazyScoringThreadPanel
            resultId={threadResultId}
            onClose={() => setThreadResultId(null)}
          />
        </Suspense>
      )}

      {detailTarget && (
        <Suspense fallback={null}>
          {(() => {
            const mId =
              detailTarget.scoring_method_id ||
              detailTarget.scoringMethodId ||
              ''
            const subId =
              detailTarget.submission_id || detailTarget.submissionId || ''
            const rowId = detailTarget.id || `${mId}-${subId}`
            const methodObj = (methodsQuery.data ?? []).find(
              (m) => m.id === mId,
            )
            const reqId =
              methodObj?.data_requirements_objective ||
              methodObj?.dataRequirementsObjective ||
              detailTarget.data_requirement_id ||
              ''
            const progId =
              detailTarget.program_study_id || detailTarget.program_id || ''
            const prog = programMap.get(progId)
            const reason =
              detailTarget.status === 'failed'
                ? detailTarget.error_message ||
                  failureLogMap[`${subId}:${mId}`] ||
                  'Kalkulasi gagal: pastikan file submission berformat CSV valid, template kolom requirement sudah terisi, dan nama kolom cocok dengan formula.'
                : null
            return (
              <LazyScoringResultDetailModal
                result={detailTarget}
                method={methodObj}
                requirementName={reqId ? reqNameMap.get(reqId) : undefined}
                programLabel={
                  prog
                    ? `${prog.code} — ${prog.name}`
                    : detailTarget.program_code || undefined
                }
                failureReason={reason}
                canManual={canManual}
                isRecalculating={calculateMut.isPending}
                onClose={() => setDetailTarget(null)}
                onOpenManual={() => {
                  const target = detailTarget
                  setDetailTarget(null)
                  setManualTarget(target)
                }}
                onOpenThread={() => {
                  setDetailTarget(null)
                  setThreadResultId(rowId)
                }}
                onRecalculate={
                  mId && subId
                    ? () => {
                        void calculateMut
                          .mutateAsync({
                            scoring_method_id: mId,
                            submission_id: subId,
                          })
                          .then(() => setDetailTarget(null))
                      }
                    : undefined
                }
              />
            )
          })()}
        </Suspense>
      )}
    </>
  )
}
