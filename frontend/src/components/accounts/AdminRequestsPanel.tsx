'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Clock, Mail, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import {
  useApproveProvisionMutation,
  useCreateAccountMutation,
} from '@/features/accounts/use-accounts'
import { canApproveAccount } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError } from '@/lib/api/errors'

export interface AdminRequestItem {
  ticketId: string
  submittedAt: string
  senderName: string
  senderEmail: string
  requestedRole: 'lecturer' | 'verificator' | 'admin'
  reason: string
  status: string
  errorTitle: string
  errorDescription: string
  notes: string
  reviewStatus: 'pending' | 'approved' | 'rejected'
  reviewedAt?: string
}

export const ADMIN_REQUESTS_QUERY_KEY = ['admin-requests'] as const

export function AdminRequestsPanel({ compact = false }: { compact?: boolean }) {
  const { role } = useSession()
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [processingId, setProcessingId] = useState<string | null>(null)

  const createAccountMut = useCreateAccountMutation()
  const approveProvisionMut = useApproveProvisionMutation()

  const requestsQuery = useQuery({
    queryKey: ADMIN_REQUESTS_QUERY_KEY,
    staleTime: 15_000,
    queryFn: async (): Promise<AdminRequestItem[]> => {
      const res = await fetch('/api/admin-requests', {
        credentials: 'same-origin',
      })
      if (!res.ok) return []
      const json = (await res.json()) as { data?: AdminRequestItem[] }
      return Array.isArray(json.data) ? json.data : []
    },
  })

  const updateStatusMut = useMutation({
    mutationFn: async (payload: {
      ticketId: string
      reviewStatus: 'approved' | 'rejected'
    }) => {
      const res = await fetch('/api/admin-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        throw new Error('Gagal memperbarui status tiket.')
      }
      return res.json()
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_REQUESTS_QUERY_KEY })
    },
  })

  async function handleAccept(item: AdminRequestItem) {
    setProcessingId(item.ticketId)
    try {
      await createAccountMut.mutateAsync({
        fullname: item.senderName,
        email: item.senderEmail,
        role: item.requestedRole,
        sex: 'male',
      })
      await updateStatusMut.mutateAsync({
        ticketId: item.ticketId,
        reviewStatus: 'approved',
      })
      showToast({
        variant: 'success',
        title: 'Akun dibuat & permohonan disetujui',
        description: `${item.senderName} (${item.senderEmail}) berhasil didaftarkan sebagai ${item.requestedRole}.`,
      })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (canApproveAccount(role)) {
          try {
            await approveProvisionMut.mutateAsync(item.senderEmail)
            await updateStatusMut.mutateAsync({
              ticketId: item.ticketId,
              reviewStatus: 'approved',
            })
            showToast({
              variant: 'success',
              title: 'Provisi akun disetujui',
              description: `Akun ${item.senderEmail} sudah terdaftar dan kini diaktifkan.`,
            })
            return
          } catch (approveErr) {
            if (approveErr instanceof ApiError) {
              showToast({
                variant: 'error',
                title: approveErr.title,
                description: approveErr.description,
              })
            }
            return
          }
        }
        showToast({
          variant: 'info',
          title: 'Email sudah terdaftar',
          description:
            'Akun sudah ada di sistem. Persetujuan aktivasi (approvalprovision) hanya dapat dilakukan oleh Direktur.',
        })
      } else if (err instanceof ApiError) {
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    } finally {
      setProcessingId(null)
    }
  }

  async function handleReject(item: AdminRequestItem) {
    setProcessingId(item.ticketId)
    try {
      await updateStatusMut.mutateAsync({
        ticketId: item.ticketId,
        reviewStatus: 'rejected',
      })
      showToast({
        variant: 'info',
        title: 'Permohonan ditolak',
        description: `Tiket ${item.ticketId} ditandai ditolak.`,
      })
    } catch {
      showToast({
        variant: 'error',
        title: 'Gagal memperbarui tiket',
        description: 'Silakan coba lagi.',
      })
    } finally {
      setProcessingId(null)
    }
  }

  const allItems = requestsQuery.data ?? []
  const pendingItems = allItems.filter((i) => i.reviewStatus === 'pending')
  const displayItems = compact ? pendingItems.slice(0, 5) : allItems

  if (compact && pendingItems.length === 0 && !requestsQuery.isLoading) {
    return null
  }

  return (
    <Card padding="lg" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>
            Permohonan Akses &amp; Provisi Akun
            {pendingItems.length > 0 && (
              <span className="ml-2 inline-flex rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger-text">
                {pendingItems.length} Menunggu
              </span>
            )}
          </CardTitle>
          <CardDescription className="mt-0.5">
            Permohonan dari pengguna yang terkendala login (belum terdaftar,
            belum terverifikasi, atau role tidak valid).
          </CardDescription>
        </div>
      </div>

      {requestsQuery.isLoading ? (
        <div className="h-[96px] animate-pulse rounded-[8px] border border-border-default bg-surface-subtle" />
      ) : displayItems.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-border-default px-4 py-6 text-center text-[12px] text-ink-muted">
          Belum ada permohonan akses akun yang masuk.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {displayItems.map((item) => {
            const isPending = item.reviewStatus === 'pending'
            const isBusy = processingId === item.ticketId
            return (
              <div
                key={item.ticketId}
                className="flex flex-wrap items-start justify-between gap-3 rounded-[8px] border border-border-default bg-surface px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[13px] text-ink-primary">
                      {item.senderName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-surface-tinted px-2 py-0.5 text-[10.5px] font-semibold uppercase text-brand-teal">
                      {item.requestedRole}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                        isPending
                          ? 'bg-[#FFF7E6] text-[#9A6700]'
                          : item.reviewStatus === 'approved'
                            ? 'bg-[#E6F7EE] text-[#157F4A]'
                            : 'bg-danger-soft text-danger-text'
                      }`}
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.reviewStatus}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-muted">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Mail className="h-3 w-3" aria-hidden="true" />
                      {item.senderEmail}
                    </span>
                    <span className="font-mono text-[11px] text-ink-subtle">
                      {item.ticketId}
                    </span>
                  </div>

                  {(item.errorTitle || item.errorDescription) && (
                    <div className="mt-1.5 rounded bg-surface-subtle px-2.5 py-1.5 text-[11.5px] text-ink-secondary">
                      <strong>{item.errorTitle}</strong>
                      {item.errorDescription
                        ? ` — ${item.errorDescription}`
                        : ''}
                    </div>
                  )}

                  {item.notes && (
                    <p className="mt-1 text-[11.5px] text-ink-muted">
                      Catatan: {item.notes}
                    </p>
                  )}
                </div>

                {isPending && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="action"
                      isLoading={isBusy}
                      loadingText="Memproses..."
                      onClick={() => void handleAccept(item)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Terima &amp; Buat Akun</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-outline"
                      disabled={isBusy}
                      onClick={() => void handleReject(item)}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tolak</span>
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
