'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
import { useRequirementsQuery } from '@/features/documents/use-documents'
import { useProgramsQuery } from '@/features/programs/use-programs'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import {
  useAbortScoringMutation,
  useCalculateScoringMutation,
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
import type { ScoringMethod, ScoringResult } from '@/lib/api/schemas/scoring'
import {
  formatScoringTarget,
  getSavedTargetUnit,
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

type ScoringTab = 'methods' | 'results'

export default function ScoringPage() {
  const { role } = useSession()
  const canManage = canCrudMasterData(role)
  const canManual = canInputManualScore(role)
  const [searchParams, setSearchParams] = useSearchParams()
  const filterProgramId = searchParams.get('program_id') ?? ''
  const filterSubmissionId = searchParams.get('submission_id') ?? ''
  const urlTab = searchParams.get('tab')

  const setFilterProgramId = (val: string) => {
    const next = new URLSearchParams(searchParams)
    if (val) next.set('program_id', val)
    else next.delete('program_id')
    setSearchParams(next, { replace: true })
  }

  const clearSubmissionFilter = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('submission_id')
    setSearchParams(next, { replace: true })
  }

  const [tab, setTab] = useState<ScoringTab>(
    urlTab === 'results' || Boolean(filterSubmissionId) ? 'results' : 'methods',
  )
  const [filterReqId, setFilterReqId] = useState('')
  const [methodModalOpen, setMethodModalOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<ScoringMethod | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ScoringMethod | null>(null)
  const [deleteResultTarget, setDeleteResultTarget] =
    useState<ScoringResult | null>(null)
  const [calcModalOpen, setCalcModalOpen] = useState(false)
  const [manualTarget, setManualTarget] = useState<ScoringResult | null>(null)
  const [detailTarget, setDetailTarget] = useState<ScoringResult | null>(null)
  const [threadResultId, setThreadResultId] = useState<string | null>(null)

  const reqsQuery = useRequirementsQuery()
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
    if (!filterSubmissionId) return all
    return all.filter(
      (r) => (r.submission_id || r.submissionId || '') === filterSubmissionId,
    )
  }, [
    resultsQuery.data,
    v2ResultsQuery.data,
    submissionMap,
    filterProgramId,
    filterSubmissionId,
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

  const deleteMut = useDeleteScoringMethodMutation()
  const deleteResultMut = useDeleteScoringResultMutation()
  const abortMut = useAbortScoringMutation()
  const calculateMut = useCalculateScoringMutation()
  const failureLogMap = failureLogsQuery.data ?? {}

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
      header: 'Submission ID',
      render: (r) => (
        <span className="font-mono text-[11.5px] text-ink-muted">
          {r.submission_id || r.submissionId || '—'}
        </span>
      ),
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
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${pillClass}`}
          >
            {r.status}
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
                <div>{failureReason}</div>
                {(failureReason.includes('header mismatch') ||
                  failureReason.includes('cells, found 1')) && (
                  <div className="text-[10.5px] text-ink-muted">
                    Catatan: File yang sudah tersimpan di server masih memakai pemisah{' '}
                    <code>;</code>. Gunakan tombol <strong>Unggah Ulang CSV</strong>{' '}
                    untuk mengirim file baru (otomatis dikonversi ke <code>,</code>).
                  </div>
                )}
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
              Detail
            </Button>
            {canManual && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setManualTarget(r)}
              >
                Skor Manual
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setThreadResultId(rowId)}
            >
              Komentar &amp; Riwayat
            </Button>
            {r.status === 'failed' && methodId && subId && (
              <>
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
                <Link to="/submissions/new">
                  <Button size="sm" variant="ghost">
                    Unggah Ulang CSV
                  </Button>
                </Link>
              </>
            )}
            {canManage && methodId && subId && r.period_id && (
              <Button
                size="sm"
                variant="danger-outline"
                onClick={() => setDeleteResultTarget(r)}
              >
                Hapus
              </Button>
            )}
            {r.status === 'loading' && methodId && subId && (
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
            )}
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
          tab === 'results' ? (
            <PageHeaderAction
              label="Hitung Skor"
              onClick={() => setCalcModalOpen(true)}
            />
          ) : (
            <Link to="/master/requirements">
              <Button variant="outline">
                Tambah Metode via Kebutuhan Data &rarr;
              </Button>
            </Link>
          )
        }
      />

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
              label: `Hasil Kalkulasi (${resultsQuery.data?.length ?? 0})`,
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

      {tab === 'methods' ? (
        methodsQuery.isLoading ? (
          <TableSkeleton rows={5} />
        ) : (
          <DataTable
            columns={methodColumns}
            data={methodsQuery.data ?? []}
            getRowKey={(m) => m.id}
            emptyTitle="Belum ada metode scoring"
            emptyDescription="Buka Detail Kebutuhan Data pada menu Master Kebutuhan Data untuk menambahkan metode scoring."
          />
        )
      ) : resultsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="text-[12px] font-semibold text-[#1E252B]">
                Filter Program Studi:
              </span>
              <select
                aria-label="Filter Program Studi Skor"
                className="h-8 rounded-[6px] border border-input bg-white px-2.5 text-[12px]"
                value={filterProgramId}
                onChange={(e) => setFilterProgramId(e.target.value)}
              >
                <option value="">Semua Prodi (Agregat Lv2)</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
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
