'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'

export const NotificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  audience: z.enum(['all', 'lecturer', 'verificator', 'admin', 'director']),
  sentBy: z.object({
    accountId: z.string(),
    fullname: z.string().optional(),
  }),
  sentAt: z.string(),
})

export type Notification = z.infer<typeof NotificationSchema>

export const SendNotificationSchema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter.').max(160),
  body: z.string().trim().min(3, 'Isi minimal 3 karakter.').max(1000),
  audience: z.enum(['all', 'lecturer', 'verificator', 'admin', 'director']),
})
export type SendNotificationValues = z.infer<typeof SendNotificationSchema>

export const NOTIFICATIONS_KEY = ['notifications'] as const

async function fetchNotifications(): Promise<Notification[]> {
  const res = await fetch('/api/notifications', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  })
  const json = (await res.json()) as {
    success?: boolean
    data?: unknown[]
    message?: { title: string; description: string }
  }
  if (!res.ok || !json.success) {
    throw new ApiError({
      status: res.status,
      title: json.message?.title || 'Gagal memuat notifikasi',
      description: json.message?.description || '',
      errors: [],
    })
  }
  return (json.data ?? []).map((item) => NotificationSchema.parse(item))
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: fetchNotifications,
    staleTime: 60_000,
    retry: false,
  })
}

export function useSendNotificationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: SendNotificationValues) => {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as {
        success?: boolean
        data?: unknown[]
        message?: { title: string; description: string }
        errors?: Array<{ field: string; message: string }>
      }
      if (!res.ok || !json.success) {
        throw new ApiError({
          status: res.status,
          title: json.message?.title || 'Gagal mengirim notifikasi',
          description: json.message?.description || '',
          errors: json.errors ?? [],
        })
      }
      return json
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY })
    },
  })
}
