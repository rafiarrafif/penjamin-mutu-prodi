'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import { AccountSchema, type Account } from '@/lib/api/schemas/session'
import { SESSION_QUERY_KEY } from '@/features/session/session-context'
import {
  getCachedAccounts,
  markAccountSoftDeleted,
  removeCachedAccountByEmail,
  removeSoftDeletedAccountPermanently,
  restoreSoftDeletedAccount,
  upsertCachedAccount,
} from './account-cache'

export const ALL_ACCOUNTS_KEY = ['accounts', 'all'] as const

export interface CreateAccountInput {
  fullname: string
  nip?: string | null
  email: string
  role: 'director' | 'admin' | 'verificator' | 'lecturer'
  sex: 'male' | 'female'
  phone_no?: string
  address?: string
}

export interface EditFromAdminInput {
  account_id: string
  email?: string
  fullname?: string
  nip?: string | null
  role?: 'director' | 'admin' | 'verificator' | 'lecturer'
  sex?: string
  phone_no?: string
  address?: string
}

export interface SelfEditInput {
  email?: string
  fullname?: string
  nip?: string | null
  role?: 'director' | 'admin' | 'verificator' | 'lecturer'
  sex?: string
  phone_no?: string
  address?: string
}

export function useAllAccountsQuery() {
  return useQuery<Account[]>({
    queryKey: ALL_ACCOUNTS_KEY,
    staleTime: 30_000,
    queryFn: async () => {
      const byKey = new Map<string, Account>()
      const addAccount = (acc: Account) => {
        if (!acc?.id && !acc?.email) return
        const key = (acc.email || acc.id).toLowerCase()
        const prev = byKey.get(key)
        byKey.set(key, prev ? { ...prev, ...acc } : acc)
      }

      for (const acc of getCachedAccounts()) {
        addAccount(acc)
      }

      // 1. Try server1 POST /accounts/find (search: '')
      try {
        const res = await call(
          '/accounts/find',
          'READ',
          { search: '', page: '1', limit: 100 },
          { schema: AccountSchema },
        )
        for (const acc of res.data) {
          addAccount(acc)
          upsertCachedAccount(acc)
        }
      } catch {
        // Fallback to department members below
      }

      // 2. Also aggregate users from existing backend /departments/getalllist + /departments/members/getlist
      try {
        const deptRes = await call('/departments/getalllist', 'READ', {})
        const depts = Array.isArray(deptRes.data) ? deptRes.data : []
        await Promise.all(
          depts.map(async (d) => {
            const deptId =
              d && typeof d === 'object' && 'id' in d
                ? String((d as { id: unknown }).id)
                : ''
            if (!deptId) return
            try {
              const memRes = await call(
                '/departments/members/getlist',
                'READ',
                { department_id: deptId },
              )
              const members = Array.isArray(memRes.data) ? memRes.data : []
              for (const m of members) {
                if (!m || typeof m !== 'object') continue
                const row = m as Record<string, unknown>
                const nested =
                  row.account && typeof row.account === 'object'
                    ? (row.account as Record<string, unknown>)
                    : row
                const id = String(
                  nested.id || row.account_id || row.accountId || '',
                )
                const email = String(nested.email || row.email || '')
                const fullname = String(
                  nested.fullname || row.fullname || email || id,
                )
                if (!id && !email) continue
                const parsed = AccountSchema.safeParse({
                  id: id || email,
                  fullname,
                  email: email || `${id}@staff.uns.ac.id`,
                  role: String(nested.role || row.role || 'lecturer'),
                  is_verified:
                    nested.is_verified !== undefined
                      ? Boolean(nested.is_verified)
                      : true,
                })
                if (parsed.success) {
                  addAccount(parsed.data)
                }
              }
            } catch {
              // ignore individual department member fetch error
            }
          }),
        )
      } catch {
        // ignore if departments unavailable
      }

      return Array.from(byKey.values())
    },
  })
}

export function useCreateAccountMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateAccountInput) =>
      call('/accounts/', 'CREATE', { ...input }, { schema: AccountSchema }),
    onSuccess: (res) => {
      const created = res.data[0]
      if (created) upsertCachedAccount(created)
      void queryClient.invalidateQueries({ queryKey: ALL_ACCOUNTS_KEY })
    },
  })
}

export function useEditFromAdminMutation(currentAccountId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EditFromAdminInput) =>
      call(
        '/accounts/editfromadmin',
        'UPDATE',
        { ...input },
        { schema: AccountSchema },
      ),
    onSuccess: (res, vars) => {
      const updated = res.data[0]
      if (updated) upsertCachedAccount(updated)
      if (currentAccountId && vars.account_id === currentAccountId) {
        void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      }
    },
  })
}

export function useSoftDeletedAccountsQuery() {
  return useQuery<Account[]>({
    queryKey: ['accounts', 'deleted'] as const,
    staleTime: 30_000,
    queryFn: async () => {
      try {
        const res = await call(
          '/accounts/getdeleted/',
          'READ',
          { page: 1, limit: 100 },
          { schema: AccountSchema },
        )
        return res.data
      } catch {
        return []
      }
    },
  })
}

export type AccountDeleteMode = 'soft' | 'permanent'

export type DeleteFromAdminInput =
  | string
  | {
      email: string
      account_id?: string
      mode?: AccountDeleteMode
      account?: Account
    }

export function useDeleteFromAdminMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: DeleteFromAdminInput) => {
      const email = typeof input === 'string' ? input : input.email
      const mode: AccountDeleteMode =
        typeof input === 'string' ? 'soft' : (input.mode ?? 'soft')
      const accountId =
        typeof input === 'string'
          ? undefined
          : (input.account_id ?? input.account?.id)

      if (mode === 'permanent' && accountId) {
        return call('/accounts/purgefromadmin', 'DELETE', {
          account_id: accountId,
        })
      }
      return call('/accounts/deletefromadmin', 'DELETE', { email })
    },
    onSuccess: (_res, input) => {
      const email = typeof input === 'string' ? input : input.email
      const mode: AccountDeleteMode =
        typeof input === 'string' ? 'soft' : (input.mode ?? 'soft')
      if (mode === 'permanent') {
        removeSoftDeletedAccountPermanently(email)
      } else if (typeof input !== 'string' && input.account) {
        markAccountSoftDeleted(input.account)
      } else {
        const found = getCachedAccounts().find(
          (a) => a.email.toLowerCase() === email.toLowerCase(),
        )
        if (found) markAccountSoftDeleted(found)
        else removeCachedAccountByEmail(email)
      }
      void queryClient.invalidateQueries({ queryKey: ALL_ACCOUNTS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['accounts', 'deleted'] })
    },
  })
}

export function useRestoreAccountMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: string | { id?: string; email: string }) => {
      const id = typeof input === 'string' ? undefined : input.id
      const email = typeof input === 'string' ? input : input.email
      const endpoint = id
        ? `/accounts/restore?id=${encodeURIComponent(id)}`
        : '/accounts/restore'
      return call(endpoint, 'UPDATE', id ? {} : { email })
    },
    onSuccess: (_res, input) => {
      const email = typeof input === 'string' ? input : input.email
      restoreSoftDeletedAccount(email)
      void queryClient.invalidateQueries({ queryKey: ALL_ACCOUNTS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['accounts', 'deleted'] })
    },
  })
}

export function useApproveProvisionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (email: string) =>
      call(
        '/accounts/approvalprovision',
        'UPDATE',
        { email },
        { schema: AccountSchema },
      ),
    onSuccess: (res) => {
      const approved = res.data[0]
      if (approved) upsertCachedAccount(approved)
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
    },
  })
}

export function useSelfEditMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SelfEditInput) =>
      call(
        '/accounts/selfedit',
        'UPDATE',
        { ...input },
        { schema: AccountSchema },
      ),
    onSuccess: (res) => {
      const updated: Account | undefined = res.data[0]
      if (updated) upsertCachedAccount(updated)
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
    },
  })
}
