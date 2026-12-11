'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Search, X } from 'lucide-react'
import {
  upsertCachedAccount,
  useSessionAccountCache,
} from '@/features/accounts/account-cache'
import { call } from '@/lib/api/client'
import { AccountSchema } from '@/lib/api/schemas/session'
import { useDerivedAccountDirectory } from '@/lib/directory/account-directory'
import { cn } from '@/lib/utils'

export interface UserOption {
  uuid: string
  fullname: string
  nip?: string | null
  email?: string | null
  role?: string | null
}

interface UserSearchSelectBaseProps {
  label?: string
  placeholder?: string
  helperText?: string
  error?: string
  required?: boolean
  disabled?: boolean
  options?: UserOption[]
  excludeUuids?: string[]
  allowedRoles?: string[]
  onResolvedUsers?: (users: UserOption[]) => void
  id?: string
}

export interface SingleUserSearchSelectProps extends UserSearchSelectBaseProps {
  multiple?: false
  value: string
  onChange: (uuid: string) => void
}

export interface MultiUserSearchSelectProps extends UserSearchSelectBaseProps {
  multiple: true
  value: string[]
  onChange: (uuids: string[]) => void
}

export type UserSearchSelectProps =
  | SingleUserSearchSelectProps
  | MultiUserSearchSelectProps

function formatUserDisplay(user: UserOption): string {
  if (user.nip) {
    return `${user.fullname} — NIP: ${user.nip}`
  }
  if (user.email) {
    return `${user.fullname} — ${user.email}`
  }
  return user.fullname
}

export function UserSearchSelect(props: UserSearchSelectProps) {
  const {
    label,
    placeholder = 'Cari nama atau NIP pegawai...',
    helperText,
    error,
    required,
    disabled = false,
    options: externalOptions,
    excludeUuids = [],
    allowedRoles,
    onResolvedUsers,
    id: providedId,
    multiple,
  } = props

  const generatedId = useId()
  const inputId = providedId || generatedId
  const containerRef = useRef<HTMLDivElement>(null)

  const cachedAccounts = useSessionAccountCache()
  const directoryAccounts = useDerivedAccountDirectory()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim().toLowerCase())
    }, 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const findAccountsQuery = useQuery({
    queryKey: ['accounts', 'find', debouncedQuery] as const,
    enabled: !externalOptions && !disabled,
    staleTime: 30_000,
    retry: false,
    queryFn: async (): Promise<UserOption[]> => {
      const PAGE_LIMIT = 50
      const MAX_PAGES = 10
      const seen = new Set<string>()
      const options: UserOption[] = []

      try {
        for (let page = 1; page <= MAX_PAGES; page += 1) {
          const res = await call<unknown>('/accounts/find', 'READ', {
            search: debouncedQuery,
            page: String(page),
            limit: PAGE_LIMIT,
          })
          const rawItems = res.data ?? []
          const first = rawItems[0] as
            | { items?: unknown[]; accounts?: unknown[]; users?: unknown[] }
            | unknown[]
            | undefined
          const list =
            rawItems.length === 1 && Array.isArray(first)
              ? first
              : rawItems.length === 1 &&
                  first &&
                  typeof first === 'object' &&
                  Array.isArray(
                    (first as { items?: unknown[] }).items ??
                      (first as { accounts?: unknown[] }).accounts ??
                      (first as { users?: unknown[] }).users,
                  )
                ? ((first as { items?: unknown[] }).items ??
                    (first as { accounts?: unknown[] }).accounts ??
                    (first as { users?: unknown[] }).users ??
                    [])
                : rawItems

          for (const item of list) {
            const rawObj =
              item && typeof item === 'object'
                ? (item as Record<string, unknown>)
                : null
            const normalized = rawObj
              ? {
                  ...rawObj,
                  id:
                    (typeof rawObj.id === 'string' && rawObj.id) ||
                    (typeof rawObj.uuid === 'string' && rawObj.uuid) ||
                    '',
                }
              : item
            const parsed = AccountSchema.safeParse(normalized)
            if (parsed.success) {
              upsertCachedAccount(parsed.data)
              const extra = parsed.data as { nip?: string | null; uuid?: string }
              const uuid = extra.uuid || parsed.data.id
              if (!uuid || seen.has(uuid)) continue
              seen.add(uuid)
              options.push({
                uuid,
                fullname: parsed.data.fullname,
                nip: extra.nip ?? null,
                email: parsed.data.email,
                role: parsed.data.role,
              })
            }
          }

          if (list.length < PAGE_LIMIT) break
        }
        return options
      } catch {
        return options
      }
    },
  })

  const mergedUsers = useMemo<UserOption[]>(() => {
    const excludeSet = new Set(excludeUuids)
    const allowedSet = allowedRoles?.length
      ? new Set(allowedRoles.map((r) => r.toLowerCase()))
      : null
    const map = new Map<string, UserOption>()
    const addEntry = (entry: UserOption) => {
      if (!entry.uuid || excludeSet.has(entry.uuid)) return
      const prev = map.get(entry.uuid)
      map.set(entry.uuid, {
        uuid: entry.uuid,
        fullname: entry.fullname || prev?.fullname || entry.email || entry.uuid,
        nip: entry.nip ?? prev?.nip ?? null,
        email: entry.email ?? prev?.email ?? null,
        role: entry.role ?? prev?.role ?? null,
      })
    }

    if (externalOptions) {
      for (const opt of externalOptions) addEntry(opt)
    } else {
      for (const remote of findAccountsQuery.data ?? []) {
        addEntry(remote)
      }
      for (const acc of cachedAccounts) {
        addEntry({
          uuid: acc.id,
          fullname: acc.fullname,
          nip: (acc as { nip?: string }).nip ?? null,
          email: acc.email,
          role: acc.role,
        })
      }
      for (const dir of directoryAccounts) {
        addEntry({
          uuid: dir.id,
          fullname: dir.fullname,
          nip: (dir as { nip?: string }).nip ?? null,
          email: dir.email ?? null,
          role: dir.role ?? null,
        })
      }
    }

    return Array.from(map.values())
      .filter((u) => {
        if (!allowedSet) return true
        return Boolean(u.role && allowedSet.has(u.role.toLowerCase()))
      })
      .sort((a, b) => a.fullname.localeCompare(b.fullname, 'id'))
  }, [
    externalOptions,
    excludeUuids,
    allowedRoles,
    findAccountsQuery.data,
    cachedAccounts,
    directoryAccounts,
  ])

  useEffect(() => {
    if (onResolvedUsers && mergedUsers.length > 0) {
      onResolvedUsers(mergedUsers)
    }
  }, [mergedUsers, onResolvedUsers])

  const filteredUsers = useMemo(() => {
    if (!debouncedQuery) return mergedUsers
    return mergedUsers.filter((u) => {
      const nameMatch = u.fullname.toLowerCase().includes(debouncedQuery)
      const nipMatch = u.nip
        ? u.nip.toLowerCase().includes(debouncedQuery)
        : false
      const emailMatch = u.email
        ? u.email.toLowerCase().includes(debouncedQuery)
        : false
      return nameMatch || nipMatch || emailMatch
    })
  }, [mergedUsers, debouncedQuery])

  const selectedIds = useMemo(() => {
    if (multiple) return props.value
    return props.value ? [props.value] : []
  }, [multiple, props.value])

  const selectedUsers = useMemo(
    () =>
      selectedIds
        .map((uuid) => mergedUsers.find((u) => u.uuid === uuid))
        .filter((u): u is UserOption => Boolean(u)),
    [selectedIds, mergedUsers],
  )

  function handleSelect(user: UserOption) {
    if (multiple) {
      const exists = props.value.includes(user.uuid)
      const next = exists
        ? props.value.filter((id) => id !== user.uuid)
        : [...props.value, user.uuid]
      props.onChange(next)
    } else {
      props.onChange(user.uuid)
      setOpen(false)
      setQuery('')
    }
  }

  function handleRemove(uuid: string) {
    if (multiple) {
      props.onChange(props.value.filter((id) => id !== uuid))
    } else {
      props.onChange('')
    }
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[12.5px] font-semibold text-ink-primary"
        >
          {label}
          {required && <span className="ml-0.5 text-danger-text">*</span>}
        </label>
      )}

      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedUsers.map((user) => (
            <span
              key={user.uuid}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE7EF] bg-surface-tinted px-2.5 py-1 text-[11.5px] font-medium text-ink-primary"
            >
              <span>{formatUserDisplay(user)}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(user.uuid)}
                  aria-label={`Hapus ${user.fullname}`}
                  className="rounded-full p-0.5 text-ink-muted hover:bg-surface hover:text-danger-text cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          disabled={disabled}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          placeholder={placeholder}
          autoComplete="off"
          aria-expanded={open}
          aria-haspopup="listbox"
          className={cn(
            'w-full rounded-[6px] border bg-surface py-2 pl-8 pr-3 text-[13px] text-ink-primary placeholder:text-ink-subtle focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:bg-surface-subtle',
            error ? 'border-danger-text' : 'border-border-default',
          )}
        />
      </div>

      {open && !disabled && (
        <ul
          role="listbox"
          aria-multiselectable={multiple ? 'true' : 'false'}
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-56 overflow-auto rounded-[8px] border border-border-default bg-surface p-1 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.16)]"
        >
          {findAccountsQuery.isFetching && filteredUsers.length === 0 ? (
            <li className="px-3 py-2 text-[12px] text-ink-muted">
              Mencari pegawai...
            </li>
          ) : filteredUsers.length === 0 ? (
            <li className="px-3 py-2 text-[12px] text-ink-muted">
              Tidak ada pegawai yang cocok (pencarian berdasarkan Nama &amp; NIP).
            </li>
          ) : (
            filteredUsers.map((user) => {
              const isSelected = selectedIds.includes(user.uuid)
              return (
                <li key={user.uuid} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => handleSelect(user)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-surface-tinted font-semibold text-brand-teal'
                        : 'text-ink-primary hover:bg-surface-subtle',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {formatUserDisplay(user)}
                      </div>
                      {user.role && (
                        <div className="text-[10.5px] uppercase tracking-[0.03em] text-ink-muted">
                          {user.role}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-brand-teal"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      )}

      {helperText && !error && (
        <p className="text-[11.5px] text-ink-muted">{helperText}</p>
      )}
      {error && <p className="text-[11.5px] text-danger-text">{error}</p>}
    </div>
  )
}
