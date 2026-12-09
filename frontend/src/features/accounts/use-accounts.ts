'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import { AccountSchema, type Account } from '@/lib/api/schemas/session'
import { SESSION_QUERY_KEY } from '@/features/session/session-context'
import {
  removeCachedAccountByEmail,
  upsertCachedAccount,
} from './account-cache'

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

export function useCreateAccountMutation() {
  return useMutation({
    mutationFn: (input: CreateAccountInput) =>
      call('/accounts/', 'CREATE', { ...input }, { schema: AccountSchema }),
    onSuccess: (res) => {
      const created = res.data[0]
      if (created) upsertCachedAccount(created)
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

export function useDeleteFromAdminMutation() {
  return useMutation({
    mutationFn: (email: string) =>
      call('/accounts/deletefromadmin', 'DELETE', { email }),
    onSuccess: (_res, email) => {
      removeCachedAccountByEmail(email)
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
