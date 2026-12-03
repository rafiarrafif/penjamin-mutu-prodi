'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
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
  useCreatePeriodMutation,
  useDeletePeriodMutation,
  useEditPeriodMutation,
  useFrequenciesQuery,
  usePeriodsQuery,
} from '@/features/documents/use-documents'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  PeriodFormSchema,
  type Period,
  type PeriodFormValues,
} from '@/lib/api/schemas/document'

type PeriodFormInput = z.input<typeof PeriodFormSchema>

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
  const editMut = useEditPeriodMutation()
  const deleteMut = useDeletePeriodMutation()

  const [editing, setEditing] = useState<Period | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Period | null>(null)

  const frequencies = freqQuery.data ?? []

  const form = useForm<PeriodFormInput, unknown, PeriodFormValues>({
    resolver: zodResolver(PeriodFormSchema),
    defaultValues: {
      frequency_code: '',
      label: '',
      year: new Date().getFullYear(),
      month: '',
      semester: '',
      start_date: '',
      end_date: '',
    },
  })

  function startCreate() {
    setEditing(null)
    form.reset({
      frequency_code: frequencies[0]?.code ?? '',
      label: '',
      year: new Date().getFullYear(),
      month: '',
      semester: '',
      start_date: '',
      end_date: '',
    })
  }

  function startEdit(period: Period) {
    setEditing(period)
    form.reset({
      frequency_code: period.frequencyCode,
      label: period.label,
      year: period.year,
      month: period.month ?? '',
      semester:
        period.semester === 1 ? '1' : period.semester === 2 ? '2' : '',
      start_date: toDateInputValue(period.startDate),
      end_date: toDateInputValue(period.endDate),
    })
  }

  async function onSubmit(values: PeriodFormValues) {
    const monthVal =
      typeof values.month === 'number' ? values.month : null
    const semesterVal =
      values.semester === '1' ? 1 : values.semester === '2' ? 2 : null

    try {
      const res = editing
        ? await editMut.mutateAsync({
            period_id: editing.id,
            label: values.label,
            year: values.year,
            month: monthVal,
            semester: semesterVal,
            start_date: values.start_date,
            end_date: values.end_date,
          })
        : await createMut.mutateAsync({
            frequency_code: values.frequency_code,
            label: values.label,
            year: values.year,
            ...(monthVal !== null ? { month: monthVal } : {}),
            ...(semesterVal !== null ? { semester: semesterVal } : {}),
            start_date: values.start_date,
            end_date: values.end_date,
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
          form.setError(k as keyof PeriodFormInput, { message: msg })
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
                  onClick={() => startEdit(row)}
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
        title="Kelola periode"
        description="Atur jadwal mulai dan tenggat pelaporan berdasarkan frekuensi dan tahun akademik."
        actions={
          canManage ? (
            <Button variant="action" onClick={startCreate}>
              + Buat periode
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
        <div className="flex min-w-0 flex-col gap-5">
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
              searchPlaceholder="Cari label atau tahun periode"
              searchFilter={(row, q) =>
                row.label.toLowerCase().includes(q) ||
                row.frequencyCode.toLowerCase().includes(q) ||
                String(row.year).includes(q)
              }
              toolbarExtra={
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Filter frekuensi"
                    value={filterFreq}
                    onChange={(e) => setFilterFreq(e.target.value)}
                    className="h-[40px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-[#3A4752] outline-none focus:border-brand-teal"
                  >
                    <option value="">Semua Frekuensi</option>
                    {frequencies.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Filter tahun"
                    type="number"
                    min={2000}
                    max={2100}
                    placeholder="Tahun (YYYY)"
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    className="h-[40px] w-[135px] rounded-[6px] border border-border-default bg-surface px-3 text-[12px] text-ink-primary outline-none placeholder:text-[#93A0AA] focus:border-brand-teal"
                  />
                </div>
              }
              emptyTitle="Belum ada periode terdaftar"
              emptyDescription="Tambahkan periode pelaporan atau ubah filter frekuensi dan tahun."
            />
          )}

          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
            <strong className="mb-0.5 block text-[11.5px] font-bold text-ink-secondary">
              Ketentuan periode pelaporan
            </strong>
            Status AKTIF ditentukan dari rentang tanggal mulai hingga tenggat.
            Periode yang sudah memiliki submission terkait tidak dapat dihapus.
          </div>
        </div>

        {canManage && (
          <Card padding="lg">
            <CardTitle>
              {editing ? 'Edit jadwal periode' : 'Buat jadwal periode'}
            </CardTitle>
            <CardDescription className="mt-0.5">
              {editing
                ? `${editing.label} (${editing.frequencyCode})`
                : 'Pastikan tanggal selesai sama atau setelah tanggal mulai.'}
            </CardDescription>

            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-4 flex flex-col gap-3.5"
            >
              <SelectField
                label="Frekuensi"
                required
                disabled={Boolean(editing)}
                placeholder="Pilih frekuensi..."
                options={frequencies.map((f) => ({
                  value: f.code,
                  label: `${f.label} (${f.code})`,
                }))}
                helperText={
                  editing
                    ? 'Frekuensi tidak dapat diubah pada periode yang sudah ada.'
                    : undefined
                }
                error={form.formState.errors.frequency_code?.message}
                {...form.register('frequency_code')}
              />

              <FormField
                label="Label Tahun Ajaran / Periode"
                required
                placeholder="Contoh: 2026/2027 Ganjil"
                error={form.formState.errors.label?.message}
                {...form.register('label')}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField
                  label="Tahun"
                  type="number"
                  required
                  min={2000}
                  max={2100}
                  error={form.formState.errors.year?.message}
                  {...form.register('year')}
                />

                <SelectField
                  label="Semester"
                  options={[
                    { value: '', label: 'Tidak ada' },
                    { value: '1', label: '1 (Ganjil)' },
                    { value: '2', label: '2 (Genap)' },
                  ]}
                  error={form.formState.errors.semester?.message}
                  {...form.register('semester')}
                />

                <FormField
                  label="Bulan"
                  type="number"
                  min={1}
                  max={12}
                  placeholder="1-12"
                  error={form.formState.errors.month?.message}
                  {...form.register('month')}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  label="Tanggal Mulai"
                  type="date"
                  required
                  error={form.formState.errors.start_date?.message}
                  {...form.register('start_date')}
                />

                <FormField
                  label="Tenggat"
                  type="date"
                  required
                  error={form.formState.errors.end_date?.message}
                  {...form.register('end_date')}
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <Button
                  type="submit"
                  variant="action"
                  isLoading={createMut.isPending || editMut.isPending}
                >
                  {editing ? 'Simpan jadwal' : 'Simpan periode'}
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
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Periode"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus periode "${deleteTarget.label}"?`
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
