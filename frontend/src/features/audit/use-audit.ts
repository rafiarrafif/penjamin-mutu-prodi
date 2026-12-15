'use client'

import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'

export const AuditLogSchema = z.object({
  id: z.string(),
  ts: z.string(),
  actorId: z.string(),
  actorEmail: z.string().optional(),
  role: z.string(),
  action: z.string(),
  endpoint: z.string(),
  method: z.string(),
  status: z.number(),
  ok: z.boolean(),
  ip: z.string(),
  userAgent: z.string().optional(),
})
export type AuditLog = z.infer<typeof AuditLogSchema>

export const FailedLoginSchema = z.object({
  id: z.string(),
  ts: z.string(),
  ip: z.string(),
  userAgent: z.string().optional(),
  status: z.number(),
  reason: z.string(),
})
export type FailedLogin = z.infer<typeof FailedLoginSchema>

export const AUDIT_KEY = ['audit-logs'] as const
export const FAILED_LOGIN_KEY = ['failed-login-logs'] as const

async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const res = await fetch(url, {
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
      title: json.message?.title || 'Gagal memuat data',
      description: json.message?.description || '',
      errors: [],
    })
  }
  return (json.data ?? []).map((item) => schema.parse(item))
}

export function useAuditLogsQuery(enabled = true) {
  return useQuery({
    queryKey: AUDIT_KEY,
    enabled,
    queryFn: () => fetchJson('/api/audit-logs', AuditLogSchema),
    staleTime: 30_000,
    retry: false,
  })
}

export function useFailedLoginLogsQuery(enabled = true) {
  return useQuery({
    queryKey: FAILED_LOGIN_KEY,
    enabled,
    queryFn: () => fetchJson('/api/failed-login-logs', FailedLoginSchema),
    staleTime: 30_000,
    retry: false,
  })
}
