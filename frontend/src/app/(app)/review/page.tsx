'use client'

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { FormDialog } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { isSubmissionLate } from '@/features/derived/use-derived'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { SelectField, TextareaField } from '@/components/ui/form-field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { useProgramsQuery } from '@/features/programs/use-programs'
import { canReviewSubmissions, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import {
  useReviewQueueQuery,
  useReviewSubmissionMutation,
} from '@/features/submissions/use-submissions'
import { ApiError } from '@/lib/api/errors'
import {
  ReviewSubmissionFormSchema,
  type ReviewSubmissionFormValues,
  type Submission,
} from '@/lib/api/schemas/submission'

export default function ReviewQueuePage() {
  const { role } = useSession()
  const { showToast } = useToast()
  const canReview = canReviewSubmissions(role)

  const queueQuery = useReviewQueueQuery(canReview)
  const requirementsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const programsQuery = useProgramsQuery()
  const reviewMut = useReviewSubmissionMutation()

  const [target, setTarget] = useState<Submission | null>(null)
  const [filterProgramId, setFilterProgramId] = useState('')
  const [filterPeriodId, setFilterPeriodId] = useState('')

  const form = useForm<ReviewSubmissionFormValues>({
    resolver: zodResolver(ReviewSubmissionFormSchema),
    defaultValues: {
      status: 'accept',
      reviewer_message: '',
    },
  })

  const reqMap = useMemo(
    () => new Map((requirementsQuery.data ?? []).map((r) => [r.id, r])),
    [requirementsQuery.data],
  )
  const periodMap = useMemo(
    () => new Map((periodsQuery.data ?? []).map((p) => [p.id, p])),
    [periodsQuery.data],
  )
  const programMap = useMemo(
    () => new Map((programsQuery.data ?? []).map((p) => [p.id, p])),
    [programsQuery.data],
  )

  const queueItems = useMemo(() => {
    const raw = queueQuery.data ?? []
    return raw.filter((item) => {
      if (filterProgramId) {
        const pid = item.program_study_id || item.program_id || ''
        if (pid !== filterProgramId) return false
      }
      if (filterPeriodId && item.period_id !== filterPeriodId) {
        return false
      }
      return true
    })
  }, [queueQuery.data, filterProgramId, filterPeriodId])
  const earliestItem = useMemo(() => {
    if (queueItems.length === 0) return null
    return [...queueItems].sort((a, b) =>
      a.created_at.localeCompare(b.created_at),
    )[0]
  }, [queueItems])
  const uniqueCategoriesCount = useMemo(() => {
    const set = new Set<string>()
    for (const item of queueItems) {
      const req = reqMap.get(item.data_requirement_id)
      if (req?.dataCategoryId) set.add(req.dataCategoryId)
    }
    return set.size
  }, [queueItems, reqMap])

  if (!canReview) {
    return (
      <Card padding="lg" className="mx-auto my-8 max-w-[560px]">
        <span className="inline-flex rounded-[4px] border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold text-danger-text">
          403 &middot; Hanya Admin / Direktur
        </span>
        <CardTitle className="mt-3 text-[18px]">
          Antrian Review hanya tersedia untuk Admin dan Direktur
        </CardTitle>
        <CardDescription className="mt-1">
          Peran Anda saat ini adalah {formatRoleLabel(role)}. Sesuai
          spesifikasi sistem, hanya Admin dan Direktur yang diizinkan melakukan
          review submission.
        </CardDescription>
      </Card>
    )
  }

  async function onSubmitReview(values: ReviewSubmissionFormValues) {
    if (!target) return
    try {
      const res = await reviewMut.mutateAsync({
        submission_id: target.id,
        status: values.status,
        reviewer_message: values.reviewer_message?.trim() || undefined,
        data_requirement_id: target.data_requirement_id,
        period_id: target.period_id,
      })
      showToast({
        variant: 'success',
        title: res.message.title || 'Review disimpan',
        description: res.message.description,
      })
      setTarget(null)
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 409
            ? 'Submission sudah direview atau bukan versi terbaru.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
        if (err.status === 409) {
          setTarget(null)
          void queueQuery.refetch()
        }
      }
    }
  }

  const columns: DataTableColumn<Submission>[] = [
    {
      key: 'requirement',
      header: 'Kebutuhan & Berkas',
      render: (row) => (
        <div className="flex flex-col">
          <Link
            to={`/submissions/${row.id}`}
            className="font-bold text-ink-primary no-underline hover:text-brand-deep hover:underline"
          >
            {reqMap.get(row.data_requirement_id)?.name ??
              row.data_requirement_id}
          </Link>
          <span className="text-[11.5px] text-ink-subtle">
            {row.entry?.file_name ?? '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'program',
      header: 'Prodi',
      render: (row) => {
        const pid = row.program_study_id || row.program_id || ''
        const p = programMap.get(pid)
        return (
          <span className="font-mono text-[11.5px] text-brand-teal">
            {p?.code ||
              row.program_study?.sortname ||
              row.program_study?.name ||
              row.program_code ||
              (pid ? pid.slice(0, 8) : '—')}
          </span>
        )
      },
    },
    {
      key: 'period',
      header: 'Periode',
      render: (row) => {
        const p = periodMap.get(row.period_id)
        return p ? `${p.label} (${p.year})` : row.period_id
      },
    },
    {
      key: 'created_at',
      header: 'Tanggal pengajuan',
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] text-ink-secondary tabular-nums">
            {row.created_at.slice(0, 16).replace('T', ' ')}
          </span>
          {isSubmissionLate(
            row.created_at,
            periodMap.get(row.period_id)?.endDate,
          ) && (
            <div>
              <StatusBadge status={row.status} isLate compact />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} compact />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Link to={`/submissions/${row.id}`}>
            <Button variant="outline" size="sm">
              Periksa
            </Button>
          </Link>
          <Button
            variant="deep"
            size="sm"
            onClick={() => {
              form.reset({ status: 'accept', reviewer_message: '' })
              setTarget(row)
            }}
          >
            Review
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Antrean verifikasi dokumen"
        description="Daftar submission berstatus Menunggu review (hold). Diperbarui otomatis setiap 60 detik dan saat tab aktif."
        actions={
          <Button
            variant="outline"
            isLoading={queueQuery.isFetching}
            onClick={() => queueQuery.refetch()}
          >
            Segarkan Antrian
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Menunggu tinjauan
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {queueItems.length}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            Seluruhnya berstatus Menunggu review
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Pengajuan paling awal
          </div>
          <div className="mt-1.5 text-[24px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {earliestItem ? earliestItem.created_at.slice(0, 10) : '—'}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            {earliestItem
              ? `Pukul ${earliestItem.created_at.slice(11, 16)}`
              : 'Belum ada antrian'}
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-5 py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Kategori terkait
          </div>
          <div className="mt-1.5 text-[26px] font-extrabold leading-[1.15] text-ink-primary tabular-nums">
            {uniqueCategoriesCount}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#8795A1]">
            Dari {queueItems.length} dokumen menunggu
          </div>
        </div>
      </div>

      {queueQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : queueQuery.isError ? (
        <DangerBanner title="Gagal memuat antrian review">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {queueQuery.error instanceof Error
                ? queueQuery.error.message
                : 'Terjadi kesalahan saat mengambil antrian review.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => queueQuery.refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      ) : (
        <DataTable
          data={queueItems}
          columns={columns}
          getRowKey={(row) => row.id}
          searchPlaceholder="Cari kebutuhan atau nama berkas"
          toolbarExtra={
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <div className="w-full sm:w-52">
                <SearchableSelect
                  aria-label="Filter Program Studi Antrian"
                  placeholder="Semua Prodi"
                  value={filterProgramId}
                  onChange={(e) => setFilterProgramId(e.target.value)}
                  options={(programsQuery.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.code} — ${p.name}`,
                  }))}
                />
              </div>
              <div className="w-full sm:w-48">
                <SearchableSelect
                  aria-label="Filter Periode Antrian"
                  placeholder="Semua Periode"
                  value={filterPeriodId}
                  onChange={(e) => setFilterPeriodId(e.target.value)}
                  options={(periodsQuery.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.label} (${p.year})`,
                  }))}
                />
              </div>
            </div>
          }
          searchFilter={(row, q) =>
            (
              reqMap.get(row.data_requirement_id)?.name ??
              row.data_requirement_id
            )
              .toLowerCase()
              .includes(q) ||
            (row.entry?.file_name ?? '').toLowerCase().includes(q)
          }
          emptyTitle="Tidak ada antrian review"
          emptyDescription="Seluruh submission terbaru sudah ditinjau."
        />
      )}

      <FormDialog
        open={Boolean(target)}
        title="Keputusan Verifikasi"
        description={
          target
            ? `Kebutuhan: ${
                reqMap.get(target.data_requirement_id)?.name ??
                target.data_requirement_id
              }`
            : ''
        }
        onClose={() => setTarget(null)}
      >
        <form
          onSubmit={form.handleSubmit(onSubmitReview)}
          className="flex flex-col gap-4"
        >
          <SelectField
            label="Keputusan Review"
            required
            options={[
              { value: 'accept', label: 'Diterima (accept)' },
              { value: 'revision', label: 'Perlu revisi (revision)' },
              { value: 'reject', label: 'Ditolak (reject)' },
            ]}
            error={form.formState.errors.status?.message}
            {...form.register('status')}
          />

          <TextareaField
            label="Catatan Reviewer"
            placeholder="Wajib diisi jika Ditolak atau Perlu Revisi (maks. 255 karakter)"
            error={form.formState.errors.reviewer_message?.message}
            {...form.register('reviewer_message')}
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={reviewMut.isPending}
              onClick={() => setTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="action"
              isLoading={reviewMut.isPending}
            >
              Simpan Keputusan
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
