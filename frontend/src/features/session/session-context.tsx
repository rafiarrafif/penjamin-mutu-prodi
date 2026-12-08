'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AUTH_UNAUTHORIZED_EVENT, call } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import { clearCachedAccounts, upsertCachedAccount } from '@/features/accounts/account-cache'
import { CurrentSessionDataSchema, type Account } from '@/lib/api/schemas/session'

export interface SessionContextValue {
  account: Account | null
  sessionId: string | null
  role: string | null
  isLoading: boolean
  isAuthenticated: boolean
  sessionError?: ApiError | null
  refetchSession: () => Promise<unknown>
  logout: () => Promise<void>
  isLoggingOut: boolean
}

const SessionContext = createContext<SessionContextValue | null>(null)

export const SESSION_QUERY_KEY = ['session', 'current'] as const

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const sessionQuery = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: async () => {
      const res = await call('/session/current', 'READ', undefined, {
        schema: CurrentSessionDataSchema,
        skipUnauthorizedEvent: true,
      })
      const first = res.data[0]
      if (!first) return null
      const account: Account | null = first.account
        ? first.account
        : first.id && first.email && first.role
          ? {
              id: first.id,
              email: first.email,
              fullname: first.fullname || first.email,
              role: first.role,
              sex: 'male',
              isVerified: true,
            }
          : null

      if (account) {
        upsertCachedAccount(account)
      }

      return {
        sessionId: first.session_id ?? first.sessionId ?? null,
        account,
      }
    },
    retry: false,
    staleTime: 60_000,
  })

  useEffect(() => {
    function handleUnauthorized() {
      clearCachedAccounts()
      queryClient.setQueryData(SESSION_QUERY_KEY, null)
      queryClient.clear()
      navigate('/login', { replace: true })
    }
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [queryClient, navigate])

  const logoutMutation = useMutation({
    mutationFn: () =>
      call('/sessions/revokecurrent', 'UPDATE', undefined, {
        treat404AsSuccess: true,
        skipUnauthorizedEvent: true,
      }),
    onSettled: () => {
      clearCachedAccounts()
      queryClient.setQueryData(SESSION_QUERY_KEY, null)
      queryClient.clear()
      navigate('/login', { replace: true })
    },
  })

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync()
  }, [logoutMutation])

  const value = useMemo<SessionContextValue>(() => {
    const data = sessionQuery.data
    const account = data?.account ?? null
    const sessionError =
      sessionQuery.error instanceof ApiError ? sessionQuery.error : null
    return {
      account,
      sessionId: data?.sessionId ?? null,
      role: account?.role ?? null,
      isLoading: sessionQuery.isLoading,
      isAuthenticated: Boolean(account),
      sessionError,
      refetchSession: () => sessionQuery.refetch(),
      logout,
      isLoggingOut: logoutMutation.isPending,
    }
  }, [sessionQuery, logout, logoutMutation.isPending])

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession must be used inside SessionProvider')
  }
  return ctx
}
