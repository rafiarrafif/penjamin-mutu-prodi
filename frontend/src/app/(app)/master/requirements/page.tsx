'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileSpreadsheet, Upload } from 'lucide-react'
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
  useCategoriesQuery,
  useCreateRequirementMutation,
  useDeleteRequirementMutation,
  useFrequenciesQuery,
  useRequirementColumnsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { ApiError } from '@/lib/api/errors'
import type { DataRequirement } from '@/lib/api/schemas/document'

const LazyRequirementFormModal = lazy(
  () => import('@/components/master/RequirementFormModal'),
)
const LazyBulkTemplateUploadModal = lazy(
  () => import('@/components/master/BulkTemplateUploadModal'),
)

function RequirementColumnCountBadge({
  requirementId,
}: {
  requirementId: string
}) {
  const colsQuery = useRequirementColumnsQuery(requirementId)
  if (colsQuery.isLoading) {
    return (
      <span className="inline-flex rounded-full bg-surface-subtle px-2 py-0.5 text-[10.5px] text-ink-muted">
        Memuat...
      </span>
    )
  }
  const count = colsQuery.data?.length ?? 0
  if (count > 0) {
    return (
      <Link
        to={`/master/requirements/${requirementId}`}
        className="inline-flex items-center rounded-full border border-[#B7E4C7] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#157F4A] no-underline hover:opacity-85 tabular-nums"
      >
        {count} kolom
      </Link>
    )
  }
  return (
    <Link
      to={`/master/requirements/${requirementId}`}
      className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-800 no-underline hover:opacity-85"
    >
      Belum ada template
    </Link>
  )
}

export default function RequirementsPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterFrequencyCode, setFilterFrequencyCode] = useState('')

  const categoriesQuery = useCategoriesQuery()
  const frequenciesQuery = useFrequenciesQuery()
  const requirementsQuery = useRequirementsQuery({
    ...(filterCategoryId ? { category_id: filterCategoryId } : {}),
    ...(filterFrequencyCode ? { frequency_code: filterFrequencyCode } : {}),
  })

  const createMut = useCreateRequirementMutation()
  const deleteMut = useDeleteRequirementMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkTemplateOpen, setBulkTemplateOpen] = useState(false)
  const [editing, setEditing] = useState<DataRequirement | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DataRequirement | null>(null)

  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  )
  const frequencies = useMemo(
    () => frequenciesQuery.data ?? [],
    [frequenciesQuery.data],
  )

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  )
  const frequencyLabelMap = useMemo(
    () => new Map(frequencies.map((f) => [f.code, f.label])),
    [frequencies],
  )

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(req: DataRequirement) {
    setEditing(req)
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
          description: err.description,
        })
      }
    }
  }

  const canManage = canCrudMasterData(role)

  if (isForbiddenError(requirementsQuery.error)) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Kebutuhan data"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Kebutuhan data tidak tersedia"
          description="Daftar kebutuhan data tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      </div>
    )
  }

  const columns: DataTableColumn<DataRequirement>[] = [
    {
      key: 'name',
      header: 'Nama Kebutuhan Data',
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => (
        <Link
          to={`/master/requirements/${row.id}`}
          className="font-bold text-ink-primary no-underline hover:text-brand-deep hover:underline"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      render: (row) =>
        row.category?.name ??
        categoryNameMap.get(row.dataCategoryId) ??
        row.dataCategoryId,
    },
    {
      key: 'frequency',
      header: 'Frekuensi',
      render: (row) =>
        row.frequency?.label ??
        frequencyLabelMap.get(row.frequencyCode) ??
        row.frequencyCode,
    },
    {
      key: 'template_columns',
      header: 'Template Kolom',
      render: (row) => <RequirementColumnCountBadge requirementId={row.id} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link to={`/master/requirements/${row.id}`}>
            <Button variant="outline" size="sm">
              Detail
            </Button>
          </Link>
          {canManage && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openEdit(row)}
              >
                Edit
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => setDeleteTarget(row)}
              >
                Hapus
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Kelola kebutuhan data"
        description="Atur kebutuhan bukti mutu program studi beserta kategori dan frekuensi pengumpulannya."
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setBulkTemplateOpen(true)}
              >
                <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                Upload Bulk Template CSV
              </Button>
              <Button variant="outline" onClick={() => setBulkOpen(true)}>
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Impor Bulk
              </Button>
              <PageHeaderAction
                label="Tambah Kebutuhan"
                variant="action"
                onClick={openCreate}
              />
            </div>
          ) : undefined
        }
      />

      <div className="min-w-0">
        {requirementsQuery.isLoading ? (
          <TableSkeleton rows={5} />
        ) : requirementsQuery.isError ? (
          <DangerBanner title="Gagal memuat kebutuhan data">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0">
                {requirementsQuery.error instanceof Error
                  ? requirementsQuery.error.message
                  : 'Terjadi kesalahan saat mengambil data kebutuhan dokumen.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => requirementsQuery.refetch()}
              >
                Coba Lagi
              </Button>
            </div>
          </DangerBanner>
        ) : (
          <DataTable
            data={requirementsQuery.data ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            searchPlaceholder="Cari nama kebutuhan data"
            searchFilter={(row, q) =>
              row.name.toLowerCase().includes(q) ||
              (row.category?.name ?? '').toLowerCase().includes(q) ||
              row.frequencyCode.toLowerCase().includes(q)
            }
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-56">
                  <SearchableSelect
                    aria-label="Filter kategori"
                    placeholder="Kategori: Semua"
                    value={filterCategoryId}
                    onChange={(e) => setFilterCategoryId(e.target.value)}
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                  />
                </div>
                <div className="w-52">
                  <SearchableSelect
                    aria-label="Filter frekuensi"
                    placeholder="Frekuensi: Semua"
                    value={filterFrequencyCode}
                    onChange={(e) => setFilterFrequencyCode(e.target.value)}
                    options={frequencies.map((f) => ({
                      value: f.code,
                      label: f.label,
                    }))}
                  />
                </div>
              </div>
            }
            emptyTitle="Belum ada kebutuhan data"
            emptyDescription="Belum ada kebutuhan dokumen yang sesuai filter saat ini."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kebutuhan Data?"
        description={`Kebutuhan "${deleteTarget?.name ?? ''}" akan di-soft-delete. Penghapusan akan ditolak jika masih ada submission terkait.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyRequirementFormModal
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
        title="Impor Bulk Kebutuhan Data (CSV)"
        description="Tambahkan banyak kebutuhan data sekaligus. Nama atau ID kategori akan dicocokkan otomatis."
        templateFilename="template-bulk-kebutuhan-data.csv"
        expectedColumnsHelp="nama, kategori, frekuensi"
        templateCsv={[
          'nama,kategori,frekuensi',
          'Data Dosen Tetap,Sumber Daya Manusia,annual',
          'Nilai EAP Mahasiswa,Mahasiswa,semester',
        ].join('\n')}
        onImportRow={async (row) => {
          const name = (row.nama || row.name || '').trim()
          const catInput = (row.kategori || row.category || '').trim()
          const freqInput = (row.frekuensi || row.frequency || '').trim()
          if (!name || !catInput || !freqInput) {
            throw new Error('nama, kategori, dan frekuensi wajib diisi')
          }
          const matchedCat = categories.find(
            (c) =>
              c.id === catInput ||
              c.name.toLowerCase() === catInput.toLowerCase() ||
              c.slug.toLowerCase() === catInput.toLowerCase(),
          )
          if (!matchedCat) {
            throw new Error(`Kategori "${catInput}" tidak ditemukan`)
          }
          const matchedFreq = frequencies.find(
            (f) =>
              f.code.toLowerCase() === freqInput.toLowerCase() ||
              f.label.toLowerCase() === freqInput.toLowerCase(),
          )
          const frequency_code = matchedFreq?.code ?? freqInput
          await createMut.mutateAsync({
            name,
            category_id: matchedCat.id,
            frequency_code,
          })
          return { label: name, message: `${matchedCat.name} · ${frequency_code}` }
        }}
      />

      {bulkTemplateOpen && (
        <Suspense fallback={null}>
          <LazyBulkTemplateUploadModal
            isOpen={bulkTemplateOpen}
            requirements={requirementsQuery.data ?? []}
            onClose={() => setBulkTemplateOpen(false)}
          />
        </Suspense>
      )}
    </>
  )
}
