'use client'

import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'

export const NotificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  audience: z.enum([
    'all',
    'lecturer',
    'verificator',
    'admin',
    'director',
    'department',
  ]),
  departmentId: z.string().nullable().optional(),
  departmentName: z.string().nullable().optional(),
  sentBy: z.object({
    accountId: z.string(),
    fullname: z.string().optional(),
  }),
  sentAt: z.string(),
  updatedAt: z.string().optional(),
})

export type Notification = z.infer<typeof NotificationSchema>

export const SendNotificationSchema = z
  .object({
    title: z.string().trim().min(3, 'Judul minimal 3 karakter.').max(160),
    body: z.string().trim().min(3, 'Isi minimal 3 karakter.').max(1000),
    audience: z.enum([
      'all',
      'lecturer',
      'verificator',
      'admin',
      'director',
      'department',
    ]),
    departmentId: z.string().trim().nullable().optional(),
    departmentName: z.string().trim().nullable().optional(),
  })
  .refine((d) => d.audience !== 'department' || Boolean(d.departmentId), {
    message: 'Pilih departemen tujuan terlebih dahulu',
    path: ['departmentId'],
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

export function useUpdateNotificationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: SendNotificationValues & { id: string }) => {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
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
          title: json.message?.title || 'Gagal memperbarui notifikasi',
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

export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      })
      const json = (await res.json()) as {
        success?: boolean
        message?: { title: string; description: string }
      }
      if (!res.ok || !json.success) {
        throw new ApiError({
          status: res.status,
          title: json.message?.title || 'Gagal menghapus notifikasi',
          description: json.message?.description || '',
          errors: [],
        })
      }
      return json
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY })
    },
  })
}

const READ_EVENT = 'simutu:notifications-read'

function getReadStorageKey(accountId?: string): string {
  return `simutu_read_notifications_${accountId || 'anon'}`
}

function loadReadIds(accountId?: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(getReadStorageKey(accountId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : []
  } catch {
    return []
  }
}

export function useNotificationReadState(accountId?: string) {
  const [readIds, setReadIds] = useState<string[]>(() => loadReadIds(accountId))

  useEffect(() => {
    setReadIds(loadReadIds(accountId))
  }, [accountId])

  useEffect(() => {
    const handler = () => setReadIds(loadReadIds(accountId))
    window.addEventListener(READ_EVENT, handler)
    return () => window.removeEventListener(READ_EVENT, handler)
  }, [accountId])

  const markAsRead = useCallback(
    (ids: string[]) => {
      if (ids.length === 0 || typeof window === 'undefined') return
      const current = new Set(loadReadIds(accountId))
      for (const id of ids) current.add(id)
      const next = Array.from(current).slice(-200)
      try {
        window.localStorage.setItem(
          getReadStorageKey(accountId),
          JSON.stringify(next),
        )
      } catch {
        // ignore quota errors
      }
      setReadIds(next)
      window.dispatchEvent(new CustomEvent(READ_EVENT))
    },
    [accountId],
  )

  return {
    readSet: new Set(readIds),
    markAsRead,
  }
}
