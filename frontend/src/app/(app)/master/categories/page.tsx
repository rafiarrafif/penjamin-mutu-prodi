'use client'

import { Suspense, lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/shared/BulkImportModal'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { ApiError } from '@/lib/api/errors'
import type { Category } from '@/lib/api/schemas/document'

const LazyCategoryFormModal = lazy(
  () => import('@/components/master/CategoryFormModal'),
)

export default function CategoriesPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useCategoriesQuery()
  const createMut = useCreateCategoryMutation()
  const deleteMut = useDeleteCategoryMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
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

  if (isForbiddenError(query.error)) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Kategori data"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Kategori data tidak tersedia"
          description="Daftar kategori data tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      </div>
    )
  }

  const columns: DataTableColumn<Category>[] = [
    {
      key: 'name',
      header: 'Nama Kategori',
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => (
        <Link
          to={`/master/categories/${row.id}`}
          className="font-bold text-ink-primary no-underline hover:text-brand-deep hover:underline"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'slug',
      header: 'Slug',
      sortValue: (row) => row.slug.toLowerCase(),
      render: (row) => (
        <code className="rounded bg-surface-subtle px-2 py-0.5 text-[11.5px] text-ink-secondary">
          {row.slug}
        </code>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link to={`/master/categories/${row.id}`}>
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
        title="Kelola kategori data"
        description="Atur pengelompokan kategori kebutuhan dokumen penjaminan mutu program studi."
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => setBulkOpen(true)}>
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Impor Bulk
              </Button>
              <PageHeaderAction
                label="Tambah Kategori"
                variant="action"
                onClick={openCreate}
              />
            </div>
          ) : undefined
        }
      />

      {query.error && (
        <DangerBanner title="Gagal memuat kategori">
          {query.error instanceof ApiError
            ? query.error.description
            : 'Terjadi kesalahan saat mengambil daftar kategori.'}
        </DangerBanner>
      )}

      <div className="min-w-0">
        {query.isLoading ? (
          <TableSkeleton rows={5} />
        ) : (
          <DataTable
            data={query.data ?? []}
            columns={columns}
            getRowKey={(r) => r.id}
            searchPlaceholder="Cari nama atau slug kategori"
            searchFilter={(row, q) =>
              row.name.toLowerCase().includes(q) ||
              row.slug.toLowerCase().includes(q)
            }
            emptyTitle="Belum ada kategori data"
            emptyDescription="Kategori data mutu belum tersedia. Tambahkan kategori baru jika Anda memiliki akses Admin atau Direktur."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kategori?"
        description={`Kategori "${deleteTarget?.name ?? ''}" akan di-soft-delete. Penghapusan akan ditolak jika masih ada kebutuhan data yang aktif.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyCategoryFormModal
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
        title="Impor Bulk Kategori Data (CSV)"
        description="Tambahkan banyak kategori data sekaligus dari file CSV."
        templateFilename="template-bulk-kategori.csv"
        expectedColumnsHelp="nama, slug (opsional)"
        templateCsv={[
          'nama,slug',
          'Kurikulum dan Pembelajaran,kurikulum-pembelajaran',
          'Penelitian dan Pengabdian,penelitian-pengabdian',
        ].join('\n')}
        onImportRow={async (row) => {
          const name = (row.nama || row.name || '').trim()
          if (!name) throw new Error('Kolom nama wajib diisi')
          const rawSlug = (row.slug || '').trim()
          const slug =
            rawSlug ||
            name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
          await createMut.mutateAsync({ name, slug })
          return { label: name, message: `Slug: ${slug}` }
        }}
      />
    </>
  )
}
