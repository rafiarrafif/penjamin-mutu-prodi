'use client'

import { Suspense, lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RoleGate } from '@/components/shared/RoleGate'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  useDeleteDepartmentMutation,
  useDepartmentsQuery,
} from '@/features/departments/use-departments'
import { canCrudDepartments, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'
import { ApiError } from '@/lib/api/errors'
import type { Department } from '@/lib/api/schemas/department'

const LazyDepartmentFormModal = lazy(
  () => import('@/components/departments/DepartmentFormModal'),
)

export default function DepartmentsPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useDepartmentsQuery()
  const deleteMut = useDeleteDepartmentMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null)

  function openCreate() {
    setEditingDept(null)
    setModalOpen(true)
  }

  function openEdit(dept: Department) {
    setEditingDept(dept)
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
      if (err instanceof ApiError) {
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
      setDeleteTarget(null)
    }
  }

  const canManage = canCrudDepartments(role)

  if (isForbiddenError(query.error)) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Departemen"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Departemen tidak tersedia"
          description="Daftar departemen tidak dapat diakses dengan kewenangan peran Anda saat ini."
        />
      </div>
    )
  }

  const columns: DataTableColumn<Department>[] = [
    {
      key: 'name',
      header: 'Departemen',
      sortValue: (r) => r.name,
      render: (row) => (
        <div>
          <Link
            to={`/departments/${row.id}`}
            className="font-bold text-ink-primary no-underline hover:text-brand-teal hover:underline"
          >
            {row.name}
          </Link>
          {row.description && (
            <div className="mt-0.5 line-clamp-2 text-[11px] text-ink-subtle">
              {row.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Link to={`/departments/${row.id}`}>
            <Button variant="outline" size="sm">
              Atur PIC &amp; Anggota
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
        title="Kelola departemen & PIC"
        description="Atur unit/departemen program studi, anggota aktif, dan pemetaan penanggung jawab kebutuhan data."
        actions={
          <RoleGate min="admin">
            <PageHeaderAction
              label="Tambah Departemen"
              variant="action"
              onClick={openCreate}
            />
          </RoleGate>
        }
      />

      {query.error && (
        <DangerBanner title="Gagal memuat departemen">
          {query.error instanceof ApiError
            ? query.error.description
            : 'Terjadi kesalahan saat memuat daftar departemen.'}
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
            searchPlaceholder="Cari nama atau deskripsi departemen"
            searchFilter={(row, q) =>
              row.name.toLowerCase().includes(q) ||
              (row.description ?? '').toLowerCase().includes(q)
            }
            emptyTitle="Belum ada departemen"
            emptyDescription="Tidak ada departemen yang cocok atau Anda belum tergabung sebagai anggota aktif."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Departemen?"
        description={`Departemen "${deleteTarget?.name ?? ''}" akan di-soft-delete. Penghapusan ditolak (409) jika masih ada PIC aktif.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyDepartmentFormModal
            isOpen={modalOpen}
            editing={editingDept}
            onClose={() => {
              setModalOpen(false)
              setEditingDept(null)
            }}
          />
        </Suspense>
      )}
    </>
  )
}
