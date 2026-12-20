'use client'

import { Suspense, lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/shared/BulkImportModal'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { RoleGate } from '@/components/shared/RoleGate'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  useCreateDepartmentMutation,
  useDeleteDepartmentMutation,
  useDepartmentsQuery,
} from '@/features/departments/use-departments'
import { canCrudDepartments, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { useMyDepartmentScopeQuery } from '@/features/session/use-my-scope'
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
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()

  const query = useDepartmentsQuery()
  const createMut = useCreateDepartmentMutation()
  const deleteMut = useDeleteDepartmentMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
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
          title="Belum ada data departemen"
          description="Belum ada daftar departemen yang dapat ditampilkan untuk akun Anda saat ini."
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
      key: 'members',
      header: 'Anggota',
      render: (row) => (
        <span className="tabular-nums text-[12px] text-ink-secondary">
          {row.active_member_count ?? '—'}
        </span>
      ),
    },
    {
      key: 'pics',
      header: 'PIC',
      render: (row) => (
        <span className="tabular-nums text-[12px] text-ink-secondary">
          {row.active_pic_assignment_count ?? '—'}
        </span>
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
              {canManage ? 'Atur PIC & Anggota' : 'Lihat Detail'}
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
          <div className="flex flex-wrap items-center gap-2">
            <RefreshButton
              label="Muat Ulang"
              isRefreshing={query.isFetching}
              onRefresh={() => query.refetch()}
            />
            <RoleGate min="admin">
              <Button variant="outline" onClick={() => setBulkOpen(true)}>
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Impor Bulk
              </Button>
              <PageHeaderAction
                label="Tambah Departemen"
                variant="action"
                onClick={openCreate}
              />
            </RoleGate>
          </div>
        }
      />

      {isLecturer && (scopeQuery.data?.activeDepartments.length ?? 0) > 0 && (
        <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-brand-teal">
            Departemen &amp; Tugas PIC Anda
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {scopeQuery.data?.activeDepartments.map((d) => (
              <Link
                key={d.id}
                to={`/departments/${d.id}`}
                className="inline-flex items-center rounded-[6px] border border-border-default bg-surface px-3 py-1 text-[12.5px] font-bold text-brand-deep no-underline hover:border-brand-teal"
              >
                {d.name}
              </Link>
            ))}
          </div>
          {(scopeQuery.data?.connectedRequirements.length ?? 0) > 0 && (
            <div className="mt-2.5 text-[12px] text-ink-secondary">
              Tugas PIC:{' '}
              <strong className="text-ink-primary">
                {scopeQuery.data?.connectedRequirements
                  .map((r) => r.name)
                  .join(', ')}
              </strong>
            </div>
          )}
        </div>
      )}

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

      <BulkImportModal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Impor Bulk Departemen (CSV)"
        description="Tambahkan banyak departemen/unit sekaligus dari file CSV."
        templateFilename="template-bulk-departemen.csv"
        expectedColumnsHelp="nama, deskripsi (opsional)"
        templateCsv={[
          'nama,deskripsi',
          'KPPMF,Komisi Penelitian Pengabdian Masyarakat Fakultas',
          'Akademik dan Kemahasiswaan,Unit layanan akademik dan prestasi mahasiswa',
        ].join('\n')}
        onImportRow={async (row) => {
          const name = (row.nama || row.name || '').trim()
          const description = (row.deskripsi || row.description || '').trim()
          if (!name) throw new Error('Kolom nama departemen wajib diisi')
          await createMut.mutateAsync({
            name,
            ...(description ? { description } : {}),
          })
          return { label: name, message: 'Departemen ditambahkan' }
        }}
      />
    </>
  )
}
