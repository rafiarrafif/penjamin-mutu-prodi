'use client'

import { useMemo, useState } from 'react'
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
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCategoriesQuery,
  useCreateRequirementMutation,
  useDeleteRequirementMutation,
  useEditRequirementMutation,
  useFrequenciesQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  RequirementFormSchema,
  type DataRequirement,
  type RequirementFormValues,
} from '@/lib/api/schemas/document'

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
  const editMut = useEditRequirementMutation()
  const deleteMut = useDeleteRequirementMutation()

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

  const form = useForm<RequirementFormValues>({
    resolver: zodResolver(RequirementFormSchema),
    defaultValues: {
      category_id: '',
      frequency_code: '',
      name: '',
    },
  })

  function startCreate() {
    setEditing(null)
    form.reset({
      category_id: categories[0]?.id ?? '',
      frequency_code: frequencies[0]?.code ?? '',
      name: '',
    })
  }

  function startEdit(req: DataRequirement) {
    setEditing(req)
    form.reset({
      category_id: req.dataCategoryId,
      frequency_code: req.frequencyCode,
      name: req.name,
    })
  }

  async function onSubmit(values: RequirementFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            requirement_id: editing.id,
            category_id: values.category_id,
            frequency_code: values.frequency_code,
            name: values.name,
          })
        : await createMut.mutateAsync({
            category_id: values.category_id,
            frequency_code: values.frequency_code,
            name: values.name,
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
          form.setError(k as keyof RequirementFormValues, { message: msg })
        }
        if (err.status === 409) {
          form.setError('frequency_code', {
            message:
              err.description ||
              'Frekuensi berkonflik dengan penugasan atau aturan saat ini.',
          })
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
        title="Kelola kebutuhan data"
        description="Atur kebutuhan bukti mutu program studi beserta kategori dan frekuensi pengumpulannya."
        actions={
          canManage ? (
            <Button variant="action" onClick={startCreate}>
              + Tambah Kebutuhan
            </Button>
          ) : undefined
        }
      />

      <div
        className={
          canManage
            ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'
            : 'flex flex-col gap-5'
        }
      >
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
                  <select
                    aria-label="Filter kategori"
                    value={filterCategoryId}
                    onChange={(e) => setFilterCategoryId(e.target.value)}
                    className="h-[40px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
                  >
                    <option value="">Kategori: Semua</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter frekuensi"
                    value={filterFrequencyCode}
                    onChange={(e) => setFilterFrequencyCode(e.target.value)}
                    className="h-[40px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
                  >
                    <option value="">Frekuensi: Semua</option>
                    {frequencies.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              }
              emptyTitle="Belum ada kebutuhan data"
              emptyDescription="Tambahkan kebutuhan dokumen atau sesuaikan filter kategori dan frekuensi."
            />
          )}
        </div>

        {canManage && (
          <aside className="flex flex-col gap-5">
            <Card padding="lg">
              <CardTitle>
                {editing ? 'Edit kebutuhan data' : 'Tambah kebutuhan data'}
              </CardTitle>
              <CardDescription className="mt-0.5">
                {editing
                  ? `Mengubah: ${editing.name}`
                  : 'Pilih kategori dan frekuensi pelaporan untuk kebutuhan baru.'}
              </CardDescription>

              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="mt-4 flex flex-col gap-4"
              >
                <SelectField
                  label="Kategori"
                  required
                  placeholder="Pilih kategori..."
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  error={form.formState.errors.category_id?.message}
                  {...form.register('category_id')}
                />

                <SelectField
                  label="Frekuensi Pelaporan"
                  required
                  placeholder="Pilih frekuensi..."
                  options={frequencies.map((f) => ({
                    value: f.code,
                    label: `${f.label} (${f.code})`,
                  }))}
                  error={form.formState.errors.frequency_code?.message}
                  {...form.register('frequency_code')}
                />

                <FormField
                  label="Nama Kebutuhan Data"
                  required
                  placeholder="Contoh: Rencana Pembelajaran Semester (RPS)"
                  error={form.formState.errors.name?.message}
                  {...form.register('name')}
                />

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={createMut.isPending || editMut.isPending}
                  >
                    {editing ? 'Simpan perubahan' : 'Simpan kebutuhan'}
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
          </aside>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kebutuhan Data"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus "${deleteTarget.name}"? Semua penugasan PIC departemen pada kebutuhan data ini juga akan ikut di-nonaktifkan (soft delete).`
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
