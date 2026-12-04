'use client'

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useEditCategoryMutation,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateCategoryFormSchema,
  EditCategoryFormSchema,
  type Category,
} from '@/lib/api/schemas/document'

interface CategoryFormValues {
  name: string
}

export default function CategoriesPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useCategoriesQuery()
  const createMut = useCreateCategoryMutation()
  const editMut = useEditCategoryMutation()
  const deleteMut = useDeleteCategoryMutation()

  const [editing, setEditing] = useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(
      editing ? EditCategoryFormSchema : CreateCategoryFormSchema,
    ),
    defaultValues: { name: '' },
  })

  function startCreate() {
    setEditing(null)
    form.reset({ name: '' })
  }

  function startEdit(category: Category) {
    setEditing(category)
    form.reset({ name: category.name })
  }

  async function onSubmit(values: CategoryFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            category_id: editing.id,
            name: values.name,
          })
        : await createMut.mutateAsync(values.name)

      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      startCreate()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof CategoryFormValues, { message: msg })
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
      if (editing?.id === deleteTarget.id) {
        startCreate()
      }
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
        title="Kelola kategori data"
        description="Atur pengelompokan kategori kebutuhan dokumen penjaminan mutu program studi."
        actions={
          canManage ? (
            <Button variant="action" onClick={startCreate}>
              + Tambah Kategori
            </Button>
          ) : undefined
        }
      />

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
          ) : query.isError ? (
            <DangerBanner title="Gagal memuat daftar kategori">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="m-0">
                  {query.error instanceof Error
                    ? query.error.message
                    : 'Terjadi kesalahan saat mengambil data kategori.'}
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
              getRowKey={(row) => row.id}
              searchPlaceholder="Cari nama atau slug kategori"
              searchFilter={(row, q) =>
                row.name.toLowerCase().includes(q) ||
                row.slug.toLowerCase().includes(q)
              }
              emptyTitle="Belum ada kategori data"
              emptyDescription="Tambahkan kategori dokumen pertama untuk mulai mengelompokkan kebutuhan data."
            />
          )}
        </div>

        {canManage && (
          <aside className="flex flex-col gap-5">
            <Card padding="lg">
              <CardTitle>
                {editing ? 'Edit kategori data' : 'Tambah kategori data'}
              </CardTitle>
              <CardDescription className="mt-0.5">
                {editing
                  ? `Mengubah: ${editing.name}`
                  : 'Buat kategori baru untuk mengelompokkan kebutuhan dokumen.'}
              </CardDescription>

              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="mt-4 flex flex-col gap-4"
              >
                <FormField
                  label="Nama Kategori"
                  required
                  placeholder="Contoh: Pendidikan / Kurikulum"
                  error={form.formState.errors.name?.message}
                  {...form.register('name')}
                />

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={createMut.isPending || editMut.isPending}
                  >
                    {editing ? 'Simpan perubahan' : 'Simpan kategori'}
                  </Button>
                  {editing && (
                    <Button
                      variant="outline"
                      disabled={createMut.isPending || editMut.isPending}
                      onClick={startCreate}
                    >
                      Batal
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
              Klik <strong>Detail</strong> pada salah satu baris untuk melihat
              daftar kebutuhan data yang terhubung ke kategori tersebut.
            </div>
          </aside>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kategori Data"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus kategori "${deleteTarget.name}"? Kategori yang masih memiliki kebutuhan data aktif mungkin ditolak oleh sistem.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
