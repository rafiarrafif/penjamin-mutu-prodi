'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import { AccountSchema, type Account } from '@/lib/api/schemas/session'
import type { Period } from '@/lib/api/schemas/document'
import type { Submission } from '@/lib/api/schemas/submission'
import { upsertCachedAccount } from '@/features/accounts/account-cache'
import { SESSION_QUERY_KEY } from '@/features/session/session-context'

export function filterPeriodsByFrequency(
  periods: Period[],
  frequencyCode?: string | null,
): Period[] {
  if (!frequencyCode) return periods
  return periods.filter((period) => period.frequencyCode === frequencyCode)
}

export function getActivePeriods(
  periods: Period[],
  todayIso: string = new Date().toISOString().slice(0, 10),
): Period[] {
  return periods.filter((period) => {
    const start = period.startDate.slice(0, 10)
    const end = period.endDate.slice(0, 10)
    return start <= todayIso && todayIso <= end
  })
}

export function isPeriodPast(
  periodEndDate?: string | null,
  todayIso: string = new Date().toISOString().slice(0, 10),
): boolean {
  if (!periodEndDate) return false
  return periodEndDate.slice(0, 10) < todayIso
}

export function isSubmissionLate(
  submissionCreatedAt?: string | null,
  periodEndDate?: string | null,
): boolean {
  if (!submissionCreatedAt || !periodEndDate) return false
  return submissionCreatedAt.slice(0, 10) > periodEndDate.slice(0, 10)
}

export interface SubmissionStatusCounts {
  total: number
  hold: number
  accept: number
  reject: number
  revision: number
}

export function countSubmissionsByStatus(
  submissions: Submission[],
): SubmissionStatusCounts {
  const counts: SubmissionStatusCounts = {
    total: submissions.length,
    hold: 0,
    accept: 0,
    reject: 0,
    revision: 0,
  }
  for (const sub of submissions) {
    if (sub.status === 'hold') counts.hold += 1
    else if (sub.status === 'accept') counts.accept += 1
    else if (sub.status === 'reject') counts.reject += 1
    else if (sub.status === 'revision') counts.revision += 1
  }
  return counts
}

export interface BulkApproveRowResult {
  email: string
  status: number
  outcome: 'verified' | 'already_verified' | 'not_found' | 'error'
  message: string
}

export function parseBulkApproveEmails(rawText: string): string[] {
  const parts = rawText
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const seen = new Set<string>()
  const unique: string[] = []
  for (const email of parts) {
    const lower = email.toLowerCase()
    if (!seen.has(lower)) {
      seen.add(lower)
      unique.push(email)
    }
  }
  return unique
}

export function useBulkApproveMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (emails: string[]): Promise<BulkApproveRowResult[]> => {
      const results: BulkApproveRowResult[] = []
      for (const email of emails) {
        try {
          const res = await call(
            '/accounts/approvalprovision',
            'UPDATE',
            { email },
            { schema: AccountSchema },
          )
          const account: Account | undefined = res.data[0]
          if (account) {
            upsertCachedAccount(account)
          }
          results.push({
            email,
            status: res.status,
            outcome: res.status === 201 ? 'already_verified' : 'verified',
            message:
              res.message.description ||
              res.message.title ||
              (res.status === 201
                ? 'Akun sudah terverifikasi sebelumnya.'
                : 'Akun berhasil disetujui.'),
          })
        } catch (err) {
          if (err instanceof ApiError) {
            results.push({
              email,
              status: err.status,
              outcome: err.status === 404 ? 'not_found' : 'error',
              message: err.description || err.title,
            })
          } else {
            results.push({
              email,
              status: 500,
              outcome: 'error',
              message:
                err instanceof Error ? err.message : 'Gagal memproses akun.',
            })
          }
        }
      }
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      return results
    },
  })
}
