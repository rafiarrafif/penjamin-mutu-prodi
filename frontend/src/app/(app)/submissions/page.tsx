'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Globe, Lock } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { countSubmissionsByStatus } from '@/features/derived/use-derived'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { canUploadSubmissions, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { useMyDepartmentScopeQuery } from '@/features/session/use-my-scope'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import { formatFileSize } from '@/lib/api/download'
import type {
  Submission,
  SubmissionStatus,
} from '@/lib/api/schemas/submission'

const LazySubmissionDataModal = lazy(
  () => import('@/components/scoring/SubmissionDataModal'),
)

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '-'
  return iso.slice(0, 16).replace('T', ' ')
}

export default function SubmissionsPage() {
  const { role } = useSession()
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()
  const [filterReqId, setFilterReqId] = useState('')
  const [filterPeriodId, setFilterPeriodId] = useState('')
  const [filterStatus, setFilterStatus] = useState<SubmissionStatus | ''>('')
  const [inspectTarget, setInspectTarget] = useState<Submission | null>(null)

  const requirementsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const submissionsQuery = useSubmissionsQuery({
    ...(filterReqId ? { data_requirement_id: filterReqId } : {}),
    ...(filterPeriodId ? { period_id: filterPeriodId } : {}),
    ...(filterStatus ? { status: filterStatus } : {}),
  })

  const requirements = useMemo(
    () => requirementsQuery.data ?? [],
    [requirementsQuery.data],
  )
  const periods = useMemo(
    () => periodsQuery.data ?? [],
    [periodsQuery.data],
  )
  const submissions = useMemo(
    () => submissionsQuery.data ?? [],
    [submissionsQuery.data],
  )

  const counts = useMemo(
    () => countSubmissionsByStatus(submissions),
    [submissions],
  )

  const reqMap = useMemo(
    () => new Map(requirements.map((r) => [r.id, r])),
    [requirements],
  )
  const periodMap = useMemo(
    () => new Map(periods.map((p) => [p.id, p])),
    [periods],
  )

  const columns: DataTableColumn<Submission>[] = [
    {
      key: 'requirement',
      header: 'Kebutuhan Data & Berkas',
      sortValue: (row) =>
        (reqMap.get(row.data_requirement_id)?.name ?? row.data_requirement_id)
          .toLowerCase(),
      render: (row) => {
        const req = reqMap.get(row.data_requirement_id)
        return (
          <div className="flex flex-col gap-0.5">
            <Link
              to={`/submissions/${row.id}`}
              className="font-bold text-ink-primary no-underline hover:text-brand-deep hover:underline"
            >
              {req?.name ?? row.data_requirement_id}
            </Link>
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-subtle">
              <span>{row.entry?.file_name ?? 'Tanpa berkas'}</span>
              {row.entry && (
                <span>({formatFileSize(row.entry.file_size_bytes)})</span>
              )}
              {row.is_public && (
                <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-[#C4E6D3] bg-[#F2FBF6] px-1.5 py-0.5 text-[10px] font-bold text-[#157F4A]">
                  <Globe className="h-2.5 w-2.5" aria-hidden="true" />
                  Publik
                </span>
              )}
              {row.entry?.is_secret && (
                <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-danger-border bg-danger-soft px-1.5 py-0.5 text-[10px] font-bold text-danger-text">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  Rahasia
                </span>
              )}
              {row.proof_link && (
                <a
                  href={row.proof_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-0.5 rounded-[4px] border border-border-default bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-brand-deep hover:border-brand-teal hover:text-brand-teal"
                  title={row.proof_link}
                >
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  Bukti Asli
                </a>
              )}
            </div>
          </div>
        )
      },
    },
    {
      key: 'period',
      header: 'Periode',
      sortValue: (row) =>
        (periodMap.get(row.period_id)?.label ?? row.period_id).toLowerCase(),
      render: (row) => {
        const period = periodMap.get(row.period_id)
        return period ? `${period.label} (${period.year})` : row.period_id
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <StatusBadge status={row.status} compact />,
    },
    {
      key: 'created_at',
      header: 'Diunggah',
      sortValue: (row) => row.created_at,
      render: (row) => (
        <span className="text-[12px] text-ink-secondary tabular-nums">
          {formatTimestamp(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          {row.entry && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setInspectTarget(row)}
            >
              Lihat Data
            </Button>
          )}
          <Link to={`/submissions/${row.id}`}>
            <Button variant="outline" size="sm">
              Detail &amp; Berkas
            </Button>
          </Link>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Daftar submissions"
        description={
          isLecturer
            ? `Submission Anda beserta PIC departemen aktif${
                scopeQuery.data?.activeDepartments.length
                  ? ` (${scopeQuery.data.activeDepartments.map((d) => d.name).join(', ')})`
                  : ''
              }.`
            : 'Versi terbaru pengumpulan bukti mutu sesuai penugasan dan hak akses Anda.'
        }
        actions={
          canUploadSubmissions(role) ? (
            <Link to="/submissions/new">
              <Button variant="deep">+ Unggah Dokumen</Button>
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Total submission
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {counts.total}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            Versi terbaru tampil di daftar
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Menunggu review
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {counts.hold}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            Menunggu tinjauan Admin / Direktur
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Diterima
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {counts.accept}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            Dokumen selesai diverifikasi
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Perlu revisi / ditolak
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {counts.revision + counts.reject}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            {counts.revision} revisi &middot; {counts.reject} ditolak
          </div>
        </div>
      </div>

      {submissionsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : isForbiddenError(submissionsQuery.error) ? (
        <FeatureUnavailable
          title="Daftar submission tidak tersedia"
          description="Daftar submission tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      ) : submissionsQuery.isError ? (
        <DangerBanner title="Gagal memuat daftar submission">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {submissionsQuery.error instanceof Error
                ? submissionsQuery.error.message
                : 'Terjadi kesalahan saat mengambil daftar submission.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => submissionsQuery.refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      ) : (
        <DataTable
          data={submissions}
          columns={columns}
          getRowKey={(row) => row.id}
          searchPlaceholder="Cari nama kebutuhan data atau nama berkas"
          searchFilter={(row, q) => {
            const reqName = reqMap.get(row.data_requirement_id)?.name ?? ''
            const periodLabel = periodMap.get(row.period_id)?.label ?? ''
            const fileName = row.entry?.file_name ?? ''
            return (
              reqName.toLowerCase().includes(q) ||
              periodLabel.toLowerCase().includes(q) ||
              fileName.toLowerCase().includes(q)
            )
          }}
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter kebutuhan data"
                value={filterReqId}
                onChange={(e) => setFilterReqId(e.target.value)}
                className="h-[40px] max-w-[220px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
              >
                <option value="">Semua Kebutuhan Data</option>
                {requirements.map((req) => (
                  <option key={req.id} value={req.id}>
                    {req.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter periode"
                value={filterPeriodId}
                onChange={(e) => setFilterPeriodId(e.target.value)}
                className="h-[40px] max-w-[190px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
              >
                <option value="">Semua Periode</option>
                {periods.map((period) => (
                  <option key={period.id} value={period.id}>
                    {period.label} ({period.year})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter status"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as SubmissionStatus | '')
                }
                className="h-[40px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
              >
                <option value="">Status: Semua</option>
                <option value="hold">Menunggu review (hold)</option>
                <option value="accept">Diterima (accept)</option>
                <option value="revision">Perlu revisi (revision)</option>
                <option value="reject">Ditolak (reject)</option>
              </select>
            </div>
          }
          emptyTitle="Belum ada submission"
          emptyDescription="Belum ada dokumen yang diunggah atau sesuai dengan filter saat ini."
        />
      )}

      <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
        <strong className="mb-0.5 block text-[11.5px] font-bold text-ink-secondary">
          Visibilitas dokumen rahasia
        </strong>
        Daftar ini menampilkan versi terbaru per kebutuhan dan periode.
        Dokumen bertanda rahasia milik pihak lain tidak ditampilkan kecuali Anda
        tercatat sebagai PIC kebutuhan terkait, Verifikator, Admin, atau
        Direktur.
      </div>

      {inspectTarget && (
        <Suspense fallback={null}>
          <LazySubmissionDataModal
            isOpen={Boolean(inspectTarget)}
            submissionId={inspectTarget.id}
            requirementName={
              reqMap.get(inspectTarget.data_requirement_id)?.name ??
              inspectTarget.data_requirement_id
            }
            periodLabel={(() => {
              const p = periodMap.get(inspectTarget.period_id)
              return p ? `${p.label} (${p.year})` : inspectTarget.period_id
            })()}
            onClose={() => setInspectTarget(null)}
          />
        </Suspense>
      )}
    </div>
  )
}
