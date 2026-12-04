'use client'

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { RoleGate } from '@/components/shared/RoleGate'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCreateDepartmentMutation,
  useDeleteDepartmentMutation,
  useDepartmentsQuery,
  useEditDepartmentMutation,
} from '@/features/departments/use-departments'
import { canCrudDepartments, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateDepartmentFormSchema,
  type CreateDepartmentFormValues,
  type Department,
} from '@/lib/api/schemas/department'

export default function DepartmentsPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useDepartmentsQuery()
  const createMut = useCreateDepartmentMutation()
  const editMut = useEditDepartmentMutation()
  const deleteMut = useDeleteDepartmentMutation()

  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null)

  const form = useForm<CreateDepartmentFormValues>({
    resolver: zodResolver(CreateDepartmentFormSchema),
    defaultValues: { name: '', description: '' },
  })

  function startCreate() {
    setEditingDept(null)
    form.reset({ name: '', description: '' })
  }

  function startEdit(dept: Department) {
    setEditingDept(dept)
    form.reset({ name: dept.name, description: dept.description ?? '' })
  }

  async function onSubmit(values: CreateDepartmentFormValues) {
    try {
      const res = editingDept
        ? await editMut.mutateAsync({
            department_id: editingDept.id,
            name: values.name,
            description: values.description ? values.description : null,
          })
        : await createMut.mutateAsync({
            name: values.name,
            ...(values.description ? { description: values.description } : {}),
          })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      startCreate()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CreateDepartmentFormValues, { message: msg })
        }
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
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
      if (editingDept?.id === deleteTarget.id) {
        startCreate()
      }
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      if (err instanceof ApiError) {
        const desc =
          err.status === 409
            ? 'Departemen masih memiliki PIC aktif. Buka halaman detail > tab PIC terlebih dahulu.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  const canManage = canCrudDepartments(role)

  const columns: DataTableColumn<Department>[] = [
    {
      key: 'name',
      header: 'Departemen',
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => (
        <div>
          <Link
            to={`/departments/${row.id}`}
            className="font-bold text-ink-primary no-underline hover:text-brand-deep hover:underline"
          >
            {row.name}
          </Link>
          <div className="mt-0.5 text-[11.5px] text-ink-subtle">
            {row.description || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'members',
      header: 'Anggota',
      sortValue: (row) => row.active_member_count ?? 0,
      render: (row) => (
        <span className="tabular-nums">{row.active_member_count ?? 0}</span>
      ),
    },
    {
      key: 'pics',
      header: 'PIC Aktif',
      sortValue: (row) => row.active_pic_assignment_count ?? 0,
      render: (row) => (
        <span className="tabular-nums">
          {row.active_pic_assignment_count ?? 0}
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
              Atur PIC &amp; Anggota
            </Button>
          </Link>
          {canManage && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => startEdit(row)}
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
            <Button variant="action" onClick={startCreate}>
              + Tambah departemen
            </Button>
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

      <div
        className={
          canManage
            ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]'
            : 'flex flex-col gap-5'
        }
      >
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

        <RoleGate min="admin">
          <aside className="flex flex-col gap-5">
            <Card padding="lg">
              <CardTitle>
                {editingDept ? 'Edit departemen' : 'Tambah departemen'}
              </CardTitle>
              <CardDescription className="mt-0.5">
                {editingDept
                  ? `Mengubah: ${editingDept.name}`
                  : 'Buat unit atau departemen baru untuk program studi.'}
              </CardDescription>

              <form
                onSubmit={form.handleSubmit((v) => void onSubmit(v))}
                className="mt-4 flex flex-col gap-3.5"
              >
                <FormField
                  label="Nama Departemen"
                  required
                  maxLength={115}
                  placeholder="Contoh: Koordinator Akademik"
                  error={form.formState.errors.name?.message}
                  {...form.register('name')}
                />
                <TextareaField
                  label="Deskripsi (opsional)"
                  maxLength={255}
                  placeholder="Jelaskan peran atau tanggung jawab departemen"
                  error={form.formState.errors.description?.message}
                  {...form.register('description')}
                />

                <div className="text-[11px] leading-[1.4] text-ink-subtle">
                  Pemetaan anggota dan PIC kebutuhan data diatur melalui tombol{' '}
                  <strong>Atur PIC &amp; Anggota</strong> setelah disimpan.
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={createMut.isPending || editMut.isPending}
                    loadingText="Menyimpan..."
                  >
                    {editingDept ? 'Simpan perubahan' : 'Simpan departemen'}
                  </Button>
                  {editingDept && (
                    <Button variant="outline" onClick={startCreate}>
                      Batal
                    </Button>
                  )}
                </div>
              </form>
            </Card>
          </aside>
        </RoleGate>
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
    </>
  )
}
