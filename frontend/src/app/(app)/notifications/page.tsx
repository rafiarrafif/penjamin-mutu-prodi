'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { PageHeader } from '@/components/shared/PageHeader'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  SendNotificationSchema,
  type SendNotificationValues,
  useNotificationsQuery,
  useSendNotificationMutation,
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
]

function formatTs(ts: string) {
  return ts.slice(0, 19).replace('T', ' ')
}

export default function NotificationsPage() {
  const { role } = useSession()
  const { showToast } = useToast()
  const canSend = canManageAccounts(role)
  const [formOpen, setFormOpen] = useState(false)

  const query = useNotificationsQuery()
  const sendMut = useSendNotificationMutation()

  const form = useForm<SendNotificationValues>({
    resolver: zodResolver(SendNotificationSchema),
    defaultValues: { title: '', body: '', audience: 'all' as const },
  })

  async function onSubmit(values: SendNotificationValues) {
    try {
      const res = await sendMut.mutateAsync(values)
      showToast({
        variant: 'success',
        title: 'Notifikasi terkirim',
        description: 'Notifikasi tersimpan dan akan tampil bagi penerima.',
      })
      form.reset()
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

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Notifikasi"
        description="Pengumuman dan pemberitahuan dari Admin atau Direktur kepada pengguna."
        actions={
          canSend ? (
            <Button variant="action" onClick={() => setFormOpen((v) => !v)}>
              {formOpen ? 'Tutup Form' : '+ Kirim Notifikasi'}
            </Button>
          ) : undefined
        }
      />

      {canSend && formOpen && (
        <Card padding="lg" className="max-w-[600px]">
          <CardTitle>Kirim Notifikasi Baru</CardTitle>
          <CardDescription className="mt-0.5">
            Pesan akan tersimpan dan tampil bagi penerima yang sesuai.
          </CardDescription>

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
            <SelectField
              label="Penerima"
              options={AUDIENCE_OPTIONS}
              error={form.formState.errors.audience?.message}
              {...form.register('audience')}
            />
            <div className="flex items-center gap-2.5 pt-1">
              <Button
                type="submit"
                variant="action"
                isLoading={sendMut.isPending}
                loadingText="Mengirim..."
              >
                Kirim Notifikasi
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => { setFormOpen(false); form.reset() }}
                disabled={sendMut.isPending}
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
          {(query.data ?? []).map((n) => (
            <Card
              key={n.id}
              padding="lg"
              className="border-l-[3px] border-l-brand-action"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="font-bold text-ink-primary">{n.title}</div>
                <div className="flex items-center gap-2">
                  <span className="rounded-[4px] border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary">
                    {AUDIENCE_OPTIONS.find((o) => o.value === n.audience)?.label ?? n.audience}
                  </span>
                  <span className="text-[11px] tabular-nums text-ink-muted">
                    {formatTs(n.sentAt)}
                  </span>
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
    </>
  )
}
