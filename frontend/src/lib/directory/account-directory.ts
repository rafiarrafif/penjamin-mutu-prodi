'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { del, get, set } from 'idb-keyval'

const IDB_DIRECTORY_KEY = 'simutu:derived-account-directory:v1'

export interface DirectoryAccountEntry {
  id: string
  fullname: string
  email?: string
  role?: string
  isVerified?: boolean
  source?: string
}

const listeners = new Set<() => void>()
let memoryDirectory: DirectoryAccountEntry[] = []
let hydrated = false
let hydratingPromise: Promise<void> | null = null

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

function mergeEntries(
  current: DirectoryAccountEntry[],
  incoming: DirectoryAccountEntry[],
): DirectoryAccountEntry[] {
  const next = [...current]
  for (const item of incoming) {
    if (!item.id) continue
    const idx = next.findIndex(
      (existing) =>
        existing.id === item.id ||
        (item.email &&
          existing.email &&
          existing.email.toLowerCase() === item.email.toLowerCase()),
    )
    if (idx >= 0) {
      const prev = next[idx]
      next[idx] = {
        ...prev,
        ...item,
        fullname: item.fullname || prev.fullname,
        email: item.email ?? prev.email,
        role: item.role ?? prev.role,
        isVerified: item.isVerified ?? prev.isVerified,
      }
    } else {
      next.unshift(item)
    }
  }
  return next
}

async function persistToIdb(entries: DirectoryAccountEntry[]): Promise<void> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return
  try {
    await set(IDB_DIRECTORY_KEY, entries)
  } catch {
    // IndexedDB unavailable in private/test environments; memory store remains active.
  }
}

export async function ensureDirectoryHydrated(): Promise<void> {
  if (hydrated || typeof window === 'undefined') return
  if (typeof indexedDB === 'undefined') {
    hydrated = true
    return
  }
  if (!hydratingPromise) {
    hydratingPromise = (async () => {
      try {
        const stored = await get<DirectoryAccountEntry[]>(IDB_DIRECTORY_KEY)
        if (Array.isArray(stored) && stored.length > 0) {
          memoryDirectory = mergeEntries(stored, memoryDirectory)
          emit()
        }
      } catch {
        // Ignore IndexedDB read errors in restricted environments
      } finally {
        hydrated = true
        hydratingPromise = null
      }
    })()
  }
  await hydratingPromise
}

export async function upsertDirectoryAccounts(
  entries: DirectoryAccountEntry[],
): Promise<void> {
  if (entries.length === 0) return
  await ensureDirectoryHydrated()
  memoryDirectory = mergeEntries(memoryDirectory, entries)
  emit()
  await persistToIdb(memoryDirectory)
}

export async function removeDirectoryAccountByEmail(
  email: string,
): Promise<void> {
  await ensureDirectoryHydrated()
  memoryDirectory = memoryDirectory.filter(
    (entry) => entry.email?.toLowerCase() !== email.toLowerCase(),
  )
  emit()
  await persistToIdb(memoryDirectory)
}

export async function clearAccountDirectory(): Promise<void> {
  memoryDirectory = []
  hydrated = true
  emit()
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return
  try {
    await del(IDB_DIRECTORY_KEY)
  } catch {
    // Ignore IndexedDB delete errors
  }
}

export function useDerivedAccountDirectory(): DirectoryAccountEntry[] {
  useEffect(() => {
    void ensureDirectoryHydrated()
  }, [])

  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    () => memoryDirectory,
    () => [],
  )
}
