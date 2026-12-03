'use client'

import { useEffect, useSyncExternalStore } from 'react'
import {
  clearAccountDirectory,
  removeDirectoryAccountByEmail,
  upsertDirectoryAccounts,
  useDerivedAccountDirectory,
} from '@/lib/directory/account-directory'
import type { Account } from '@/lib/api/schemas/session'

const listeners = new Set<() => void>()
let cachedAccounts: Account[] = []

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

export function upsertCachedAccount(account: Account) {
  const existingIdx = cachedAccounts.findIndex(
    (item) => item.id === account.id || item.email === account.email,
  )
  if (existingIdx >= 0) {
    cachedAccounts = cachedAccounts.map((item, idx) =>
      idx === existingIdx ? { ...item, ...account } : item,
    )
  } else {
    cachedAccounts = [account, ...cachedAccounts]
  }
  emit()
  void upsertDirectoryAccounts([
    {
      id: account.id,
      fullname: account.fullname,
      email: account.email,
      role: account.role,
      isVerified: account.isVerified,
      source: 'accounts',
    },
  ])
}

export function removeCachedAccountByEmail(email: string) {
  cachedAccounts = cachedAccounts.filter(
    (item) => item.email.toLowerCase() !== email.toLowerCase(),
  )
  emit()
  void removeDirectoryAccountByEmail(email)
}

export function clearCachedAccounts() {
  cachedAccounts = []
  emit()
  void clearAccountDirectory()
}

export function useSessionAccountCache(): Account[] {
  const directory = useDerivedAccountDirectory()
  const mem = useSyncExternalStore(
    (callback) => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    () => cachedAccounts,
    () => [],
  )

  useEffect(() => {
    if (mem.length === 0) return
    void upsertDirectoryAccounts(
      mem.map((acc) => ({
        id: acc.id,
        fullname: acc.fullname,
        email: acc.email,
        role: acc.role,
        isVerified: acc.isVerified,
        source: 'accounts',
      })),
    )
  }, [mem])

  const merged = new Map<string, Account>()
  for (const dirItem of directory) {
    merged.set(dirItem.id, {
      id: dirItem.id,
      fullname: dirItem.fullname,
      email: dirItem.email || '-',
      role: dirItem.role || 'lecturer',
      sex: 'male',
      isVerified: dirItem.isVerified ?? true,
    })
  }
  for (const acc of mem) {
    merged.set(acc.id, acc)
  }

  return Array.from(merged.values())
}
