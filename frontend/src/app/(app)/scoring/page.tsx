'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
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

type ScoringTab = 'methods' | 'results'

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

  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const methodsQuery = useScoringMethodsQuery(filterReqId || undefined)
  const resultsQuery = useScoringResultsQuery()

  const deleteMut = useDeleteScoringMethodMutation()
  const abortMut = useAbortScoringMutation()

  const requirements = reqsQuery.data ?? []
  const reqNameMap = useMemo(
    () => new Map(requirements.map((r) => [r.id, r.name])),
    [requirements],
  )
  const periodNameMap = useMemo(
    () =>
      new Map(
        (periodsQuery.data ?? []).map((p) => [p.id, `${p.label} (${p.year})`]),
      ),
    [periodsQuery.data],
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
        return (
          <span className="tabular-nums text-[12px] text-ink-secondary">
            {rate !== null && rate !== undefined ? `${rate}%` : '—'}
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
          {r.data_submission_id ||
            r.dataSubmissionId ||
            r.submission_id ||
            r.submissionId ||
            '—'}
        </span>
      ),
    },
    {
      key: 'period',
      header: 'Periode',
      render: (r) => {
        const pid = r.period_id || r.periodId || ''
        return (
          <span className="text-[12px] text-ink-secondary">
            {pid ? periodNameMap.get(pid) ?? pid : '—'}
          </span>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className="inline-flex rounded-full bg-surface-tinted px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-teal">
          {r.status}
        </span>
      ),
    },
    {
      key: 'score',
      header: 'Hasil / Skor',
      render: (r) => (
        <span className="font-bold tabular-nums text-ink-primary">
          {r.score !== null && r.score !== undefined
            ? r.score
            : r.result !== undefined
              ? String(r.result)
              : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (r) => {
        const methodId = r.scoring_method_id || r.scoringMethodId || ''
        const subId =
          r.data_submission_id ||
          r.dataSubmissionId ||
          r.submission_id ||
          r.submissionId ||
          ''
        const reqId = r.data_requirement_id || ''
        const lecturerConnected =
          !isLecturer ||
          (scopeQuery.data?.connectedRequirementIds ?? []).includes(reqId)
        if (
          !canTrigger ||
          !lecturerConnected ||
          r.status !== 'loading' ||
          !methodId ||
          !subId
        ) {
          return null
        }
        return (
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
            emptyTitle="Belum ada metode scoring"
            emptyDescription="Buka Detail Kebutuhan Data pada menu Master Kebutuhan Data untuk menambahkan metode scoring."
          />
        )
      ) : resultsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <DataTable
          columns={resultColumns}
          data={resultsQuery.data ?? []}
          getRowKey={(r) =>
            r.id ||
            `${r.scoring_method_id || r.scoringMethodId || 'm'}-${r.data_submission_id || r.dataSubmissionId || r.submission_id || r.submissionId || 's'}-${r.period_id || r.periodId || 'p'}`
          }
          emptyTitle="Belum ada hasil kalkulasi"
          emptyDescription="Klik tombol + Hitung Skor di pojok kanan atas untuk memulai kalkulasi."
        />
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
    </>
  )
}
