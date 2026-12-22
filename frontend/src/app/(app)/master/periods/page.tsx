'use client'

import { Suspense, lazy, useState } from 'react'
import { Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/shared/BulkImportModal'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import {
  useCreatePeriodMutation,
  useDeletePeriodMutation,
  useFrequenciesQuery,
  usePeriodsQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { ApiError } from '@/lib/api/errors'
import type { Period } from '@/lib/api/schemas/document'

const LazyPeriodFormModal = lazy(
  () => import('@/components/master/PeriodFormModal'),
)

function toDateInputValue(iso: string | undefined): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

export default function PeriodsPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const [filterFreq, setFilterFreq] = useState('')
  const [filterYear, setFilterYear] = useState('')

  const parsedYearFilter =
    filterYear.trim() !== '' && /^\d{4}$/.test(filterYear.trim())
      ? Number(filterYear.trim())
      : undefined

  const freqQuery = useFrequenciesQuery()
  const periodsQuery = usePeriodsQuery({
    ...(filterFreq ? { frequency_code: filterFreq } : {}),
    ...(parsedYearFilter ? { year: parsedYearFilter } : {}),
  })

  const createMut = useCreatePeriodMutation()
  const deleteMut = useDeletePeriodMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [editing, setEditing] = useState<Period | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Period | null>(null)

  const frequencies = freqQuery.data ?? []

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(period: Period) {
    setEditing(period)
    setModalOpen(true)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    try {
      const res = await deleteMut.mutateAsync(deleteTarget.id)
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      if (err instanceof ApiError) {
        showToast({
          variant: 'error',
          title: err.title,
          description:
            err.status === 409
              ? err.description ||
                'Periode tidak dapat dihapus karena masih memiliki data terkait.'
              : err.description,
        })
      }
    }
  }

  const canManage = canCrudMasterData(role)
  const today = new Date().toISOString().slice(0, 10)

  if (isForbiddenError(periodsQuery.error)) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Periode pelaporan"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Periode tidak tersedia"
          description="Daftar periode pelaporan tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      </div>
    )
  }

  const columns: DataTableColumn<Period>[] = [
    {
      key: 'label',
      header: 'Tahun ajaran / periode',
      sortValue: (row) => row.label.toLowerCase(),
      render: (row) => (
        <div>
          <div className="font-bold text-ink-primary">{row.label}</div>
          <div className="text-[11px] text-ink-subtle">
            {row.frequency?.label ?? row.frequencyCode} &middot; {row.year}
            {row.semester ? ` (Sem ${row.semester})` : ''}
            {row.month ? ` (Bln ${row.month})` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Mulai–tenggat',
      render: (row) => (
        <span className="text-[12px] text-ink-secondary tabular-nums whitespace-nowrap">
          {toDateInputValue(row.startDate)} – {toDateInputValue(row.endDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const s = toDateInputValue(row.startDate)
        const e = toDateInputValue(row.endDate)
        const isCurrent = s <= today && today <= e
        const isFuture = today < s
        return (
          <span
            className={`inline-block rounded-[4px] border px-2.5 py-0.5 text-[10.5px] font-bold ${
              isCurrent
                ? 'border-[#C7E3F0] bg-[#E7F4FA] text-brand-teal'
                : isFuture
                  ? 'border-border-default bg-[#F2F5F8] text-[#6B7985]'
                  : 'border-border-default bg-[#F4F6F8] text-[#7D8C97]'
            }`}
          >
            {isCurrent ? 'AKTIF' : isFuture ? 'TERJADWAL' : 'SELESAI'}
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
            render: (row: Period) => (
              <div className="inline-flex items-center justify-end gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(row)}
                >
                  Edit jadwal
                </Button>
                <Button
                  variant="danger-outline"
                  size="sm"
                  onClick={() => setDeleteTarget(row)}
                >
                  Hapus
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ]

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Kelola periode pelaporan"
        description="Atur jadwal mulai dan tenggat pelaporan bukti mutu berdasarkan frekuensi."
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => setBulkOpen(true)}>
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Impor Bulk
              </Button>
              <PageHeaderAction
                label="Tambah Periode"
                variant="action"
                onClick={openCreate}
              />
            </div>
          ) : undefined
        }
      />

      <div className="min-w-0">
        {periodsQuery.isLoading ? (
          <TableSkeleton rows={5} />
        ) : periodsQuery.isError ? (
          <DangerBanner title="Gagal memuat daftar periode">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0">
                {periodsQuery.error instanceof Error
                  ? periodsQuery.error.message
                  : 'Terjadi kesalahan saat mengambil data periode.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => periodsQuery.refetch()}
              >
                Coba Lagi
              </Button>
            </div>
          </DangerBanner>
        ) : (
          <DataTable
            data={periodsQuery.data ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            searchPlaceholder="Cari label atau kode frekuensi"
            searchFilter={(row, q) =>
              row.label.toLowerCase().includes(q) ||
              row.frequencyCode.toLowerCase().includes(q)
            }
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-52">
                  <SearchableSelect
                    aria-label="Filter frekuensi"
                    placeholder="Frekuensi: Semua"
                    value={filterFreq}
                    onChange={(e) => setFilterFreq(e.target.value)}
                    options={frequencies.map((f) => ({
                      value: f.code,
                      label: f.label,
                    }))}
                  />
                </div>
                <input
                  type="number"
                  aria-label="Filter tahun"
                  placeholder="Tahun (misal 2026)"
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="h-[40px] w-full rounded-[6px] border border-border-default bg-surface px-3 text-[12px] text-ink-primary outline-none focus:border-brand-teal sm:w-[160px]"
                />
              </div>
            }
            emptyTitle="Belum ada periode pelaporan"
            emptyDescription="Tambahkan periode pelaporan baru agar pengunggahan dokumen dapat dijadwalkan."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Periode?"
        description={`Periode "${deleteTarget?.label ?? ''}" akan dihapus. Penghapusan ditolak jika masih memiliki submission terkait.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyPeriodFormModal
            isOpen={modalOpen}
            editing={editing}
            onClose={() => {
              setModalOpen(false)
              setEditing(null)
            }}
          />
        </Suspense>
      )}

      <BulkImportModal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Impor Bulk Periode Pelaporan (CSV)"
        description="Tambahkan banyak periode pelaporan sekaligus dari file CSV."
        templateFilename="template-bulk-periode.csv"
        expectedColumnsHelp="frekuensi, label, tanggal_mulai, tanggal_selesai, tahun, bulan, semester"
        templateCsv={[
          'frekuensi,label,tanggal_mulai,tanggal_selesai,tahun,bulan,semester',
          'semester,Semester Ganjil 2026,2026-07-01,2026-12-31,2026,,1',
          'annual,Tahun Ajaran 2026/2027,2026-07-01,2027-06-30,2026,,',
        ].join('\n')}
        onImportRow={async (row) => {
          const freq = (row.frekuensi || row.frequency_code || '').trim()
          const label = (row.label || '').trim()
          const start_date = (row.tanggal_mulai || row.start_date || '').trim()
          const end_date = (row.tanggal_selesai || row.end_date || '').trim()
          if (!freq || !label || !start_date || !end_date) {
            throw new Error(
              'frekuensi, label, tanggal_mulai, dan tanggal_selesai wajib diisi',
            )
          }
          const year = Number(row.tahun || row.year || start_date.slice(0, 4))
          const month = row.bulan || row.month ? Number(row.bulan || row.month) : null
          const rawSem = row.semester ? Number(row.semester) : null
          const semester: 1 | 2 | null = rawSem === 1 || rawSem === 2 ? rawSem : null
          await createMut.mutateAsync({
            frequency_code: freq,
            label,
            year,
            month,
            semester,
            start_date,
            end_date,
          })
          return { label, message: `${start_date} s.d. ${end_date}` }
        }}
      />
    </>
  )
}
