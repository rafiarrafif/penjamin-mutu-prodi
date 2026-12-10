'use client'

import { Suspense, lazy, useState } from 'react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  useDeleteFrequencyMutation,
  useFrequenciesQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { ApiError } from '@/lib/api/errors'
import type { Frequency } from '@/lib/api/schemas/document'

const LazyFrequencyFormModal = lazy(
  () => import('@/components/master/FrequencyFormModal'),
)

export default function FrequenciesPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useFrequenciesQuery()
  const deleteMut = useDeleteFrequencyMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Frequency | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Frequency | null>(null)

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(freq: Frequency) {
    setEditing(freq)
    setModalOpen(true)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    try {
      const res = await deleteMut.mutateAsync(deleteTarget.code)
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
                'Frekuensi tidak dapat dihapus karena masih digunakan oleh periode atau kebutuhan data.'
              : err.description,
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
          title="Frekuensi pelaporan"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Frekuensi tidak tersedia"
          description="Daftar frekuensi pelaporan tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      </div>
    )
  }

  const columns: DataTableColumn<Frequency>[] = [
    {
      key: 'code',
      header: 'Kode Frekuensi',
      sortValue: (row) => row.code.toLowerCase(),
      render: (row) => (
        <code className="rounded bg-surface-subtle px-2 py-0.5 text-[12px] font-bold text-ink-primary">
          {row.code}
        </code>
      ),
    },
    {
      key: 'label',
      header: 'Label Frekuensi',
      sortValue: (row) => row.label.toLowerCase(),
      render: (row) => (
        <span className="font-semibold text-ink-primary">{row.label}</span>
      ),
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Aksi',
            align: 'right' as const,
            render: (row: Frequency) => (
              <div className="inline-flex items-center justify-end gap-1.5">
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
        title="Kelola frekuensi pelaporan"
        description="Atur kode dan label frekuensi pelaporan (per semester, tahunan, atau bulanan)."
        actions={
          canManage ? (
            <PageHeaderAction
              label="Tambah Frekuensi"
              variant="action"
              onClick={openCreate}
            />
          ) : undefined
        }
      />

      <div className="min-w-0">
        {query.isLoading ? (
          <TableSkeleton rows={4} />
        ) : query.isError ? (
          <DangerBanner title="Gagal memuat daftar frekuensi">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0">
                {query.error instanceof Error
                  ? query.error.message
                  : 'Terjadi kesalahan saat mengambil data frekuensi.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => query.refetch()}
              >
                Coba Lagi
              </Button>
            </div>
          </DangerBanner>
        ) : (
          <DataTable
            data={query.data ?? []}
            columns={columns}
            getRowKey={(row) => row.code}
            searchPlaceholder="Cari kode atau label frekuensi"
            searchFilter={(row, q) =>
              row.code.toLowerCase().includes(q) ||
              row.label.toLowerCase().includes(q)
            }
            emptyTitle="Belum ada frekuensi pelaporan"
            emptyDescription="Tambahkan frekuensi pelaporan baru untuk digunakan pada periode dan kebutuhan data."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Frekuensi?"
        description={`Frekuensi "${deleteTarget?.label ?? ''}" (${deleteTarget?.code ?? ''}) akan dihapus. Penghapusan akan ditolak jika masih digunakan.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyFrequencyFormModal
            isOpen={modalOpen}
            editing={editing}
            onClose={() => {
              setModalOpen(false)
              setEditing(null)
            }}
          />
        </Suspense>
      )}
    </>
  )
}
