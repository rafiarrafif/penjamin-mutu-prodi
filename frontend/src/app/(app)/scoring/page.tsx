'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ScoringTrendChart } from '@/components/scoring/ScoringTrendChart'
import { exportCsvRows } from '@/lib/api/download'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/form-field'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import {
  useAbortScoringMutation,
  useDeleteScoringMethodMutation,
  useScoringMethodsQuery,
  useScoringResultsQuery,
} from '@/features/scoring/use-scoring'
import {
  canManageScoringMethods,
  canTriggerScoring,
  formatRoleLabel,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { useMyDepartmentScopeQuery } from '@/features/session/use-my-scope'
import { ApiError } from '@/lib/api/errors'
import type { ScoringMethod, ScoringResult } from '@/lib/api/schemas/scoring'

const LazyScoringMethodModal = lazy(
  () => import('@/components/scoring/ScoringMethodModal'),
)
const LazyCalculateScoringModal = lazy(
  () => import('@/components/scoring/CalculateScoringModal'),
)
const LazySubmissionDataModal = lazy(
  () => import('@/components/scoring/SubmissionDataModal'),
)

type ScoringTab = 'methods' | 'results'

function statusLabel(status: string): string {
  if (status === 'complete') return 'Selesai'
  if (status === 'loading') return 'Berjalan'
  if (status === 'failed') return 'Gagal'
  return status
}

function statusClass(status: string): string {
  if (status === 'complete') return 'bg-success-soft border-success-border text-success-text'
  if (status === 'failed') return 'bg-danger-soft border-danger-border text-danger-text'
  return 'bg-surface-tinted border-border-tinted text-brand-teal'
}

export default function ScoringPage() {
  const { role } = useSession()
  const canManage = canManageScoringMethods(role)
  const canTrigger = canTriggerScoring(role)
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()

  const [tab, setTab] = useState<ScoringTab>('methods')
  const [filterReqId, setFilterReqId] = useState('')
  const [methodModalOpen, setMethodModalOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<ScoringMethod | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ScoringMethod | null>(null)
  const [calcModalOpen, setCalcModalOpen] = useState(false)
  const [filterResultReqId, setFilterResultReqId] = useState('')
  const [filterResultMethodId, setFilterResultMethodId] = useState('')
  const [filterResultPeriodId, setFilterResultPeriodId] = useState('')
  const [inspectTarget, setInspectTarget] = useState<ScoringResult | null>(null)

  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const methodsQuery = useScoringMethodsQuery(filterReqId || undefined)
  const resultsQuery = useScoringResultsQuery()

  const deleteMut = useDeleteScoringMethodMutation()
  const abortMut = useAbortScoringMutation()

  const requirements = reqsQuery.data ?? []
  const periods = periodsQuery.data ?? []
  const periodMap = useMemo(
    () => new Map(periods.map((p) => [p.id, `${p.label} (${p.year})`])),
    [periods],
  )
  const reqMap = useMemo(
    () => new Map(requirements.map((r) => [r.id, r.name])),
    [requirements],
  )

  const filteredResults = useMemo(() => {
    return (resultsQuery.data ?? []).filter((r) => {
      if (
        filterResultReqId &&
        r.submission?.data_requirement_id !== filterResultReqId
      ) {
        return false
      }
      if (filterResultMethodId && r.scoring_method_id !== filterResultMethodId) {
        return false
      }
      const pId = r.period_id || r.submission?.period_id || ''
      if (filterResultPeriodId && pId !== filterResultPeriodId) {
        return false
      }
      return true
    })
  }, [
    resultsQuery.data,
    filterResultReqId,
    filterResultMethodId,
    filterResultPeriodId,
  ])

  const methodColumns: DataTableColumn<ScoringMethod>[] = [
    {
      key: 'name',
      header: 'Nama Metode',
      sortValue: (m) => m.name.toLowerCase(),
      render: (m) => (
        <div>
          <div className="font-bold text-ink-primary">{m.name}</div>
          {m.description && (
            <div className="mt-0.5 text-[11px] text-ink-muted">{m.description}</div>
          )}
        </div>
      ),
    },
    {
      key: 'objective',
      header: 'Kebutuhan Data',
      render: (m) => (
        <span className="text-[12px] text-ink-secondary">
          {/* T02: pakai objective_requirement_name langsung dari respons */}
          {m.objective_requirement_name ||
            requirements.find(
              (r) =>
                r.id === (m.data_requirements_objective),
            )?.name ||
            m.data_requirements_objective ||
            '—'}
        </span>
      ),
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
      render: (m) => (
        <span className="tabular-nums text-[12px] text-ink-secondary">
          {m.success_rate !== null && m.success_rate !== undefined
            ? `${m.success_rate}%`
            : '—'}
        </span>
      ),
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
      render: (r) => (
        <div>
          <div className="font-semibold text-ink-primary">
            {/* T07: pakai embed method.name dari respons */}
            {r.method?.name ??
              methodsQuery.data?.find((m) => m.id === r.scoring_method_id)?.name ??
              r.scoring_method_id}
          </div>
          {r.method?.success_rate != null && (
            <div className="text-[11px] text-ink-muted">
              Target: {r.method.success_rate}%
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'requirement',
      header: 'Kebutuhan Data & Periode',
      render: (r) => {
        const sub = r.submission
        if (!sub) return <span className="text-ink-muted">—</span>
        const req = requirements.find((x) => x.id === sub.data_requirement_id)
        const pId =
          (typeof r.period_id === 'string' && r.period_id) ||
          sub.period_id ||
          ''
        const periodLabel = pId ? periodMap.get(pId) : undefined
        return (
          <div>
            <div className="text-[12px] font-semibold text-ink-secondary">
              {req?.name ?? sub.data_requirement_id.slice(0, 8) + '…'}
            </div>
            <div className="text-[11px] text-ink-muted">
              {periodLabel ? `Periode: ${periodLabel}` : `Submission: ${sub.id.slice(0, 8)}…`}
            </div>
          </div>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span
          className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[11px] font-bold ${statusClass(r.status)}`}
        >
          {statusLabel(r.status)}
        </span>
      ),
    },
    {
      key: 'result',
      header: 'Hasil',
      render: (r) => (
        <span className="font-bold tabular-nums text-ink-primary">
          {r.result != null ? r.result : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (r) => {
        const methodId = r.scoring_method_id
        const subId = r.submission_id
        const reqId = r.submission?.data_requirement_id ?? ''
        const lecturerAllowed =
          !isLecturer ||
          (scopeQuery.data?.connectedRequirementIds ?? []).includes(reqId)
        const showAbort =
          canTrigger &&
          lecturerAllowed &&
          r.status === 'loading' &&
          Boolean(methodId) &&
          Boolean(subId)
        return (
          <div className="inline-flex items-center gap-1.5">
            {subId && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setInspectTarget(r)}
              >
                Lihat Data
              </Button>
            )}
            {showAbort && (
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
            canTrigger ? (
              <PageHeaderAction
                label="Hitung Skor"
                onClick={() => setCalcModalOpen(true)}
              />
            ) : undefined
          ) : canManage ? (
            <Link to="/master/requirements">
              <Button variant="outline">
                Tambah Metode via Kebutuhan Data &rarr;
              </Button>
            </Link>
          ) : undefined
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
            searchPlaceholder="Cari nama metode atau kebutuhan data"
            searchFilter={(m, q) =>
              m.name.toLowerCase().includes(q) ||
              (m.objective_requirement_name ?? '').toLowerCase().includes(q)
            }
            emptyTitle="Belum ada metode scoring"
            emptyDescription="Buka Detail Kebutuhan Data pada menu Master Kebutuhan Data untuk menambahkan metode scoring."
          />
        )
      ) : resultsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SelectField
              label="Filter Kebutuhan Data"
              placeholder="Semua Kebutuhan Data"
              value={filterResultReqId}
              onChange={(e) => setFilterResultReqId(e.target.value)}
              options={requirements.map((r) => ({
                value: r.id,
                label: r.name,
              }))}
            />
            <SelectField
              label="Filter Metode Scoring"
              placeholder="Semua Metode"
              value={filterResultMethodId}
              onChange={(e) => setFilterResultMethodId(e.target.value)}
              options={(methodsQuery.data ?? []).map((m) => ({
                value: m.id,
                label: m.name,
              }))}
            />
            <SelectField
              label="Filter Periode / Angkatan"
              placeholder="Semua Periode"
              value={filterResultPeriodId}
              onChange={(e) => setFilterResultPeriodId(e.target.value)}
              options={periods.map((p) => ({
                value: p.id,
                label: `${p.label} (${p.year})`,
              }))}
            />
          </div>

          {filteredResults.length > 0 && (
            <div className="rounded-[8px] border border-border-default bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-bold text-ink-primary">
                    Perbandingan Hasil Antar Periode ({filteredResults.length})
                  </div>
                  <div className="text-[11.5px] text-ink-muted">
                    Bandingkan skor antar periode/angkatan dan klik &ldquo;Lihat Data&rdquo; untuk memeriksa isi tabel submission.
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    exportCsvRows(
                      `hasil-scoring-${new Date().toISOString().slice(0, 10)}.csv`,
                      [
                        'Periode',
                        'Kebutuhan Data',
                        'Metode',
                        'Target (%)',
                        'Status',
                        'Hasil',
                        'Submission ID',
                      ],
                      filteredResults.map((r) => {
                        const pId =
                          (typeof r.period_id === 'string' && r.period_id) ||
                          r.submission?.period_id ||
                          ''
                        const pLabel = pId ? periodMap.get(pId) ?? pId : '-'
                        const mName =
                          r.method?.name ??
                          methodsQuery.data?.find(
                            (m) => m.id === r.scoring_method_id,
                          )?.name ??
                          r.scoring_method_id
                        const rName = r.submission?.data_requirement_id
                          ? reqMap.get(r.submission.data_requirement_id) ??
                            r.submission.data_requirement_id
                          : '-'
                        return [
                          pLabel,
                          rName,
                          mName,
                          r.method?.success_rate ?? '',
                          statusLabel(r.status),
                          r.result ?? '',
                          r.submission_id,
                        ]
                      }),
                    )
                  }}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ekspor Hasil (CSV)</span>
                </Button>
              </div>
              <ScoringTrendChart
                points={filteredResults
                  .map((r) => {
                    const num =
                      r.result !== null && r.result !== undefined
                        ? Number(r.result)
                        : Number.NaN
                    if (!Number.isFinite(num)) return null
                    const pId =
                      (typeof r.period_id === 'string' && r.period_id) ||
                      r.submission?.period_id ||
                      ''
                    const pLabel = pId ? periodMap.get(pId) : undefined
                    const mName =
                      r.method?.name ??
                      methodsQuery.data?.find(
                        (m) => m.id === r.scoring_method_id,
                      )?.name ??
                      'Metode'
                    const targetNum =
                      r.method?.success_rate != null
                        ? Number(r.method.success_rate)
                        : Number.NaN
                    return {
                      key: `${r.scoring_method_id}-${r.submission_id}`,
                      label: pLabel ?? r.submission_id.slice(0, 8),
                      subLabel: mName,
                      value: num,
                      target: Number.isFinite(targetNum) ? targetNum : null,
                    }
                  })
                  .filter((pt): pt is NonNullable<typeof pt> => pt !== null)
                  .slice(0, 12)}
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredResults.slice(0, 12).map((r) => {
                  const pId =
                    (typeof r.period_id === 'string' && r.period_id) ||
                    r.submission?.period_id ||
                    ''
                  const pLabel = pId ? periodMap.get(pId) : undefined
                  const mName =
                    r.method?.name ??
                    methodsQuery.data?.find((m) => m.id === r.scoring_method_id)
                      ?.name ??
                    'Metode'
                  const rName = r.submission?.data_requirement_id
                    ? reqMap.get(r.submission.data_requirement_id)
                    : undefined
                  return (
                    <div
                      key={`cmp-${r.scoring_method_id}-${r.submission_id}`}
                      className="flex flex-col justify-between gap-2 rounded-[8px] border border-[#DCE7EF] bg-surface-tinted px-3.5 py-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-bold uppercase tracking-[0.04em] text-brand-teal">
                            {pLabel ?? 'Periode'}
                          </div>
                          <div className="truncate text-[13px] font-bold text-ink-primary">
                            {mName}
                          </div>
                          {rName && (
                            <div className="truncate text-[11px] text-ink-muted">
                              {rName}
                            </div>
                          )}
                        </div>
                        <span
                          className={`inline-flex shrink-0 rounded-[4px] border px-2 py-0.5 text-[10.5px] font-bold ${statusClass(r.status)}`}
                        >
                          {statusLabel(r.status)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#DCE7EF] pt-2">
                        <div className="text-[18px] font-extrabold tabular-nums text-brand-deep">
                          {r.result != null ? r.result : '—'}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectTarget(r)}
                        >
                          Lihat Data
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <DataTable
            columns={resultColumns}
            data={filteredResults}
            getRowKey={(r) => `${r.scoring_method_id}-${r.submission_id}`}
            searchPlaceholder="Cari nama metode atau submission"
            searchFilter={(r, q) =>
              (r.method?.name ?? '').toLowerCase().includes(q) ||
              r.submission_id.toLowerCase().includes(q) ||
              r.status.toLowerCase().includes(q)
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

      {inspectTarget && (
        <Suspense fallback={null}>
          <LazySubmissionDataModal
            isOpen={Boolean(inspectTarget)}
            submissionId={inspectTarget.submission_id}
            methodName={
              inspectTarget.method?.name ??
              methodsQuery.data?.find(
                (m) => m.id === inspectTarget.scoring_method_id,
              )?.name
            }
            requirementName={
              inspectTarget.submission?.data_requirement_id
                ? reqMap.get(inspectTarget.submission.data_requirement_id)
                : undefined
            }
            periodLabel={(() => {
              const pId =
                (typeof inspectTarget.period_id === 'string' &&
                  inspectTarget.period_id) ||
                inspectTarget.submission?.period_id ||
                ''
              return pId ? periodMap.get(pId) : undefined
            })()}
            resultValue={inspectTarget.result}
            onClose={() => setInspectTarget(null)}
          />
        </Suspense>
      )}
    </>
  )
}
