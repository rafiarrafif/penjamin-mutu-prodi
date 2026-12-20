'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField, TextareaField } from '@/components/ui/form-field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import { useDepartmentsQuery } from '@/features/departments/use-departments'
import {
  SendNotificationSchema,
  type Notification,
  type SendNotificationValues,
  useDeleteNotificationMutation,
  useNotificationReadState,
  useNotificationsQuery,
  useSendNotificationMutation,
  useUpdateNotificationMutation,
} from '@/features/notifications/use-notifications'
import { canManageAccounts, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'Semua pengguna' },
  { value: 'lecturer', label: 'Dosen' },
  { value: 'verificator', label: 'Verifikator' },
  { value: 'admin', label: 'Admin' },
  { value: 'director', label: 'Direktur' },
  { value: 'department', label: 'Departemen tertentu' },
]

const ROUTINE_TEMPLATES: Array<{
  id: string
  label: string
  title: string
  body: string
  audience: SendNotificationValues['audience']
}> = [
  {
    id: 'upload-periodik',
    label: 'Pengingat Unggah Periodik',
    title: 'Pengingat Unggah Dokumen Mutu Periodik',
    body: 'Yth. Bapak/Ibu PIC Departemen, mohon segera mengunggah bukti pemenuhan kebutuhan data untuk periode pelaporan aktif melalui menu Unggah Dokumen.',
    audience: 'lecturer',
  },
  {
    id: 'deadline',
    label: 'Batas Akhir Periode',
    title: 'Pengingat Batas Akhir Pelaporan Periode',
    body: 'Periode pelaporan mutu akan segera berakhir. Pastikan seluruh dokumen PIC departemen Anda telah diunggah dan berstatus lengkap sebelum tenggat waktu.',
    audience: 'lecturer',
  },
  {
    id: 'revisi',
    label: 'Tindak Lanjut Revisi',
    title: 'Tindak Lanjut Revisi Submission Dokumen',
    body: 'Terdapat submission dengan status Perlu Revisi. Mohon periksa catatan peninjau pada detail submission dan unggah versi perbaikan sesegera mungkin.',
    audience: 'lecturer',
  },
  {
    id: 'audit-mutu',
    label: 'Evaluasi / Audit Mutu',
    title: 'Pemberitahuan Evaluasi & Audit Mutu Program Studi',
    body: 'Evaluasi kelengkapan dokumen dan hasil kalkulasi scoring mutu akan dilaksanakan sesuai jadwal. Seluruh unit dimohon memastikan kesesuaian data CSV dan bukti pendukung.',
    audience: 'all',
  },
]

function formatTs(ts: string) {
  return ts.slice(0, 19).replace('T', ' ')
}

export default function NotificationsPage() {
  const { account, role } = useSession()
  const { showToast } = useToast()
  const canSend = canManageAccounts(role)
  const { readSet, markAsRead } = useNotificationReadState(account?.id)
  const [formOpen, setFormOpen] = useState(false)
  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all')
  const [notifSearch, setNotifSearch] = useState('')
  const [editingItem, setEditingItem] = useState<Notification | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Notification | null>(null)

  const query = useNotificationsQuery()
  const deptsQuery = useDepartmentsQuery()
  const sendMut = useSendNotificationMutation()
  const updateMut = useUpdateNotificationMutation()
  const deleteMut = useDeleteNotificationMutation()

  const departments = deptsQuery.data ?? []

  const form = useForm<SendNotificationValues>({
    resolver: zodResolver(SendNotificationSchema),
    defaultValues: {
      title: '',
      body: '',
      audience: 'all' as const,
      departmentId: '',
      departmentName: '',
    },
  })

  const watchedAudience = form.watch('audience')
  const watchedDeptId = form.watch('departmentId')

  function openCreate() {
    setEditingItem(null)
    form.reset({
      title: '',
      body: '',
      audience: 'all',
      departmentId: '',
      departmentName: '',
    })
    setFormOpen(true)
  }

  function openEdit(item: Notification) {
    setEditingItem(item)
    form.reset({
      title: item.title,
      body: item.body,
      audience: item.audience,
      departmentId: item.departmentId ?? '',
      departmentName: item.departmentName ?? '',
    })
    setFormOpen(true)
  }

  function applyTemplate(tplId: string) {
    const tpl = ROUTINE_TEMPLATES.find((t) => t.id === tplId)
    if (!tpl) return
    form.setValue('title', tpl.title, { shouldValidate: true })
    form.setValue('body', tpl.body, { shouldValidate: true })
    if (!editingItem && watchedAudience !== 'department') {
      form.setValue('audience', tpl.audience, { shouldValidate: true })
    }
  }

  const isSaving = sendMut.isPending || updateMut.isPending

  async function onSubmit(values: SendNotificationValues) {
    const selectedDept = departments.find((d) => d.id === values.departmentId)
    const payload: SendNotificationValues = {
      ...values,
      departmentId:
        values.audience === 'department' ? (values.departmentId || null) : null,
      departmentName:
        values.audience === 'department'
          ? (selectedDept?.name ?? values.departmentName ?? null)
          : null,
    }

    try {
      if (editingItem) {
        await updateMut.mutateAsync({ id: editingItem.id, ...payload })
        showToast({
          variant: 'success',
          title: 'Notifikasi diperbarui',
          description: 'Perubahan notifikasi berhasil disimpan.',
        })
      } else {
        await sendMut.mutateAsync(payload)
        showToast({
          variant: 'success',
          title: 'Notifikasi terkirim',
          description: 'Notifikasi tersimpan dan akan tampil bagi penerima.',
        })
      }
      form.reset({
        title: '',
        body: '',
        audience: 'all',
        departmentId: '',
        departmentName: '',
      })
      setEditingItem(null)
      setFormOpen(false)
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof SendNotificationValues, { message: msg })
        }
        showToast({ variant: 'error', title: err.title, description: err.description })
      }
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    try {
      await deleteMut.mutateAsync(deleteTarget.id)
      showToast({
        variant: 'success',
        title: 'Notifikasi dihapus',
        description: `Notifikasi "${deleteTarget.title}" berhasil dihapus.`,
      })
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      if (err instanceof ApiError) {
        showToast({ variant: 'error', title: err.title, description: err.description })
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Notifikasi"
        description="Pengumuman dan pemberitahuan dari Admin atau Direktur kepada pengguna."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(query.data ?? []).some((n) => !readSet.has(n.id)) && (
              <Button
                variant="outline"
                onClick={() => markAsRead((query.data ?? []).map((n) => n.id))}
              >
                Tandai Semua Dibaca
              </Button>
            )}
            {canSend && (
              <Button
                variant="action"
                onClick={() => {
                  if (formOpen) {
                    setFormOpen(false)
                    setEditingItem(null)
                  } else {
                    openCreate()
                  }
                }}
              >
                {formOpen ? 'Tutup Form' : '+ Kirim Notifikasi'}
              </Button>
            )}
          </div>
        }
      />

      {canSend && formOpen && (
        <Card padding="lg" className="max-w-[660px]">
          <CardTitle>
            {editingItem ? 'Edit Notifikasi' : 'Kirim Notifikasi Baru'}
          </CardTitle>
          <CardDescription className="mt-0.5">
            {editingItem
              ? 'Perbarui judul, isi pesan, atau target penerima notifikasi.'
              : 'Gunakan template notifikasi rutin atau tulis pengumuman khusus.'}
          </CardDescription>

          <div className="mt-3.5 rounded-[8px] border border-[#DCE7EF] bg-surface-tinted px-3.5 py-2.5">
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-brand-teal">
              Template Notifikasi Rutin
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ROUTINE_TEMPLATES.map((tpl) => (
                <Button
                  key={tpl.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applyTemplate(tpl.id)}
                >
                  {tpl.label}
                </Button>
              ))}
            </div>
          </div>

          <form
            onSubmit={form.handleSubmit((v) => void onSubmit(v))}
            className="mt-4 flex flex-col gap-3.5"
          >
            <FormField
              label="Judul"
              required
              placeholder="Judul singkat notifikasi"
              error={form.formState.errors.title?.message}
              {...form.register('title')}
            />
            <TextareaField
              label="Isi pesan"
              required
              placeholder="Isi pesan notifikasi..."
              rows={4}
              error={form.formState.errors.body?.message}
              {...form.register('body')}
            />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <SelectField
                label="Target Penerima"
                options={AUDIENCE_OPTIONS}
                error={form.formState.errors.audience?.message}
                {...form.register('audience')}
              />

              {watchedAudience === 'department' && (
                <SelectField
                  label="Pilih Departemen"
                  required
                  placeholder="— Pilih Departemen —"
                  value={watchedDeptId ?? ''}
                  error={form.formState.errors.departmentId?.message}
                  options={departments.map((d) => ({
                    value: d.id,
                    label: d.name,
                  }))}
                  onChange={(e) => {
                    const deptId = e.target.value
                    const dept = departments.find((d) => d.id === deptId)
                    form.setValue('departmentId', deptId, {
                      shouldValidate: true,
                    })
                    form.setValue('departmentName', dept?.name ?? '')
                  }}
                />
              )}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <Button
                type="submit"
                variant="action"
                isLoading={isSaving}
                loadingText={editingItem ? 'Menyimpan...' : 'Mengirim...'}
              >
                {editingItem ? 'Simpan Perubahan' : 'Kirim Notifikasi'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFormOpen(false)
                  setEditingItem(null)
                  form.reset()
                }}
                disabled={isSaving}
              >
                Batal
              </Button>
            </div>
          </form>
        </Card>
      )}

      {query.isLoading ? (
        <TableSkeleton rows={5} />
      ) : query.isError ? (
        <DangerBanner title="Gagal memuat notifikasi">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {query.error instanceof Error
                ? query.error.message
                : 'Terjadi kesalahan saat memuat notifikasi.'}
            </p>
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      ) : (query.data ?? []).length === 0 ? (
        <Card padding="lg" className="max-w-[560px]">
          <CardTitle className="text-[16px]">Belum ada notifikasi</CardTitle>
          <CardDescription className="mt-1">
            Notifikasi dari Admin atau Direktur akan muncul di sini.
          </CardDescription>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <input
              type="search"
              aria-label="Cari Notifikasi"
              placeholder="Cari judul atau isi notifikasi..."
              value={notifSearch}
              onChange={(e) => setNotifSearch(e.target.value)}
              className="h-[38px] w-full min-w-0 flex-1 rounded-[6px] border border-border-default bg-surface px-3 text-[12.5px] outline-none focus:border-brand-teal sm:min-w-[200px]"
            />
            <div className="w-full sm:w-44">
              <SearchableSelect
                aria-label="Filter Status Notifikasi"
                value={readFilter}
                onChange={(e) =>
                  setReadFilter(e.target.value as 'all' | 'unread')
                }
                options={[
                  { value: 'all', label: 'Semua Notifikasi' },
                  { value: 'unread', label: 'Belum Dibaca Saja' },
                ]}
              />
            </div>
          </div>

          {(query.data ?? [])
            .filter((n) => {
              if (readFilter === 'unread' && readSet.has(n.id)) return false
              const q = notifSearch.trim().toLowerCase()
              if (!q) return true
              return (
                n.title.toLowerCase().includes(q) ||
                n.body.toLowerCase().includes(q)
              )
            })
            .map((n) => (
            <Card
              key={n.id}
              padding="lg"
              className="border-l-[3px] border-l-brand-action"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-primary">{n.title}</span>
                  {!readSet.has(n.id) && (
                    <span className="inline-flex rounded-[4px] bg-brand-action px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Baru
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[4px] border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary">
                    {n.audience === 'department'
                      ? `Departemen: ${n.departmentName || n.departmentId || '-'}`
                      : AUDIENCE_OPTIONS.find((o) => o.value === n.audience)
                          ?.label ?? n.audience}
                  </span>
                  <span className="text-[11px] tabular-nums text-ink-muted">
                    {formatTs(n.sentAt)}
                    {n.updatedAt ? ' (diedit)' : ''}
                  </span>
                  {!readSet.has(n.id) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markAsRead([n.id])}
                    >
                      Tandai Dibaca
                    </Button>
                  )}
                  {canSend && (
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(n)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger-outline"
                        onClick={() => setDeleteTarget(n)}
                      >
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">
                {n.body}
              </p>
              <div className="mt-2 text-[11px] text-ink-subtle">
                Dikirim oleh:{' '}
                <strong className="font-semibold text-ink-secondary">
                  {n.sentBy.fullname ?? n.sentBy.accountId}
                </strong>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus notifikasi?"
        description={`Notifikasi "${deleteTarget?.title ?? ''}" akan dihapus permanen bagi semua penerima.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  )
}
