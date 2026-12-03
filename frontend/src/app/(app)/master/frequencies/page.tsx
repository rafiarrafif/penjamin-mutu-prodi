'use client'

import { useState } from 'react'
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
  useCreateFrequencyMutation,
  useDeleteFrequencyMutation,
  useEditFrequencyMutation,
  useFrequenciesQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  CreateFrequencyFormSchema,
  EditFrequencyFormSchema,
  type Frequency,
} from '@/lib/api/schemas/document'

interface FrequencyFormValues {
  code: string
  label: string
}

export default function FrequenciesPage() {
  const { role } = useSession()
  const { showToast } = useToast()

  const query = useFrequenciesQuery()
  const createMut = useCreateFrequencyMutation()
  const editMut = useEditFrequencyMutation()
  const deleteMut = useDeleteFrequencyMutation()

  const [editing, setEditing] = useState<Frequency | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Frequency | null>(null)

  const form = useForm<FrequencyFormValues>({
    resolver: zodResolver(
      editing ? EditFrequencyFormSchema : CreateFrequencyFormSchema,
    ) as never,
    defaultValues: { code: '', label: '' },
  })

  function startCreate() {
    setEditing(null)
    form.reset({ code: '', label: '' })
  }

  function startEdit(freq: Frequency) {
    setEditing(freq)
    form.reset({ code: freq.code, label: freq.label })
  }

  async function onSubmit(values: FrequencyFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            code: editing.code,
            label: values.label,
          })
        : await createMut.mutateAsync({
            code: values.code,
            label: values.label,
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
          form.setError(k as keyof FrequencyFormValues, { message: msg })
        }
        if (err.status === 409) {
          form.setError('code', {
            message:
              err.description || 'Kode frekuensi sudah terdaftar di sistem.',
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
      const res = await deleteMut.mutateAsync(deleteTarget.code)
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      if (editing?.code === deleteTarget.code) {
        startCreate()
      }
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
            <Button variant="action" onClick={startCreate}>
              + Tambah Frekuensi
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
              emptyDescription="Tambahkan frekuensi seperti SEMESTER atau TAHUNAN agar dapat digunakan pada periode dan kebutuhan data."
            />
          )}
        </div>

        {canManage && (
          <aside className="flex flex-col gap-5">
            <Card padding="lg">
              <CardTitle>
                {editing ? 'Edit frekuensi' : 'Tambah frekuensi'}
              </CardTitle>
              <CardDescription className="mt-0.5">
                {editing
                  ? 'Kode frekuensi bersifat permanen; hanya label tampilan yang dapat diubah.'
                  : 'Kode hanya boleh berisi huruf, angka, garis bawah (_), atau tanda hubung (-).'}
              </CardDescription>

              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="mt-4 flex flex-col gap-4"
              >
                <FormField
                  label="Kode Frekuensi"
                  required
                  locked={Boolean(editing)}
                  helperText={
                    editing
                      ? 'Kode frekuensi tidak dapat diubah setelah dibuat.'
                      : 'Contoh: SEMESTER, TAHUNAN, BULANAN'
                  }
                  placeholder="SEMESTER"
                  error={form.formState.errors.code?.message}
                  {...form.register('code')}
                />

                <FormField
                  label="Label Frekuensi"
                  required
                  placeholder="Contoh: Per Semester"
                  error={form.formState.errors.label?.message}
                  {...form.register('label')}
                />

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    type="submit"
                    variant="action"
                    isLoading={createMut.isPending || editMut.isPending}
                  >
                    {editing ? 'Simpan perubahan' : 'Simpan frekuensi'}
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
        title="Hapus Frekuensi"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus frekuensi "${deleteTarget.label}" (${deleteTarget.code})? Frekuensi yang masih direferensikan oleh periode atau kebutuhan data tidak dapat dihapus.`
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
