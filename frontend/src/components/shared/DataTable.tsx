'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { EmptyState } from './EmptyState'

export interface DataTableColumn<T> {
  key: string
  header: string
  sortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
  align?: 'left' | 'right'
  className?: string
}

export interface DataTableProps<T> {
  data: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  searchPlaceholder?: string
  searchFilter?: (row: T, query: string) => boolean
  pageSize?: number
  emptyTitle?: string
  emptyDescription?: string
  toolbarExtra?: ReactNode
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  searchPlaceholder = 'Cari data...',
  searchFilter,
  pageSize = 8,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data tidak ditemukan atau belum ditambahkan.',
  toolbarExtra,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const isMobile = useIsMobile()

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q || !searchFilter) return data
    return data.filter((row) => searchFilter(row, q))
  }, [data, searchQuery, searchFilter])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find((c) => c.key === sortKey)
    if (!col?.sortValue) return filtered
    const getter = col.sortValue
    return [...filtered].sort((a, b) => {
      const av = getter(a)
      const bv = getter(b)
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [filtered, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = sorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  )

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  function getVisiblePageNumbers(): (number | 'ellipsis')[] {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const pages: (number | 'ellipsis')[] = [1]
    if (safePage > 3) pages.push('ellipsis')
    const start = Math.max(2, safePage - 1)
    const end = Math.min(totalPages - 1, safePage + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    if (safePage < totalPages - 2) pages.push('ellipsis')
    pages.push(totalPages)
    return pages
  }

  const actionCol = columns.find(
    (c) =>
      c.key === 'actions' ||
      c.key === 'action' ||
      c.header.trim().toLowerCase() === 'aksi',
  )
  const primaryCol = columns[0]
  const detailCols = columns.filter(
    (c) => c !== primaryCol && c !== actionCol,
  )

  return (
    <div className="flex flex-col gap-3.5">
      {(searchFilter || toolbarExtra) && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          {searchFilter && (
            <div className="relative flex w-full min-w-0 flex-1 items-center sm:min-w-[220px]">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-[#93A0AA]"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-[40px] w-full rounded-[6px] border border-border-default bg-surface pl-9 pr-3 text-[13px] text-ink-primary placeholder:text-[#93A0AA] outline-none focus:border-brand-teal focus:ring-3 focus:ring-brand-teal/15 sm:text-[12.5px]"
              />
            </div>
          )}
          {toolbarExtra}
        </div>
      )}

      {sorted.length === 0 ? (
        <Card padding="none" className="overflow-hidden">
          <div className="p-6">
            <EmptyState title={emptyTitle} description={emptyDescription} />
          </div>
        </Card>
      ) : isMobile ? (
        <div className="flex flex-col gap-3">
          {paginated.map((row) => (
            <Card
              key={getRowKey(row)}
              padding="none"
              className="overflow-hidden border border-border-default bg-surface"
            >
              {primaryCol && (
                <div className="border-b border-[#E9EFF4] bg-[#F8FBFD] px-3.5 py-3 text-[13px] text-ink-primary">
                  {primaryCol.header && (
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                      {primaryCol.header}
                    </div>
                  )}
                  <div className="min-w-0 break-words">
                    {primaryCol.render(row)}
                  </div>
                </div>
              )}

              {detailCols.length > 0 && (
                <div className="flex flex-col divide-y divide-[#F0F4F8] px-3.5 py-1">
                  {detailCols.map((col) => (
                    <div
                      key={col.key}
                      className="flex items-start justify-between gap-3 py-2.5 text-[12.5px]"
                    >
                      <span className="shrink-0 text-[11px] font-semibold text-ink-subtle">
                        {col.header}
                      </span>
                      <div className="min-w-0 text-right text-ink-secondary break-words">
                        {col.render(row)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {actionCol && (
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E9EFF4] bg-[#FAFDFE] px-3.5 py-2.5">
                  {actionCol.render(row)}
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                  {columns.map((col) => {
                    const sortable = Boolean(col.sortValue)
                    return (
                      <th
                        key={col.key}
                        className={`px-4 py-3 whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''} ${col.className ?? ''}`}
                      >
                        {sortable ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className="inline-flex items-center gap-1 font-bold text-ink-primary hover:opacity-80 cursor-pointer"
                          >
                            <span>{col.header}</span>
                            {sortKey === col.key && (
                              <span aria-hidden="true">
                                {sortDir === 'asc' ? '↑' : '↓'}
                              </span>
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {paginated.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    className="border-b border-[#E9EFF4] text-[12.5px] text-ink-secondary last:border-b-0 hover:bg-[#FAFDFE]"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 align-middle ${col.align === 'right' ? 'text-right' : ''} ${col.className ?? ''}`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {sorted.length > 0 && (
        <div className="flex flex-col gap-2.5 text-[12px] text-ink-subtle sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <span className="tabular-nums">
            {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sorted.length)} dari {sorted.length}{' '}
            data
          </span>
          <div className="flex items-center justify-between gap-1.5 sm:justify-end">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-9 items-center justify-center rounded-[6px] border border-[#C5D2DC] bg-surface px-3 text-[12px] font-semibold text-[#2B343B] shadow-[0_1px_2px_rgba(16,42,67,0.04)] transition-colors hover:bg-[#F3F7FA] disabled:border-border-default disabled:text-[#B0BCC5] disabled:shadow-none disabled:hover:bg-surface disabled:cursor-default cursor-pointer sm:h-[32px]"
            >
              &lsaquo; Sebelumnya
            </button>

            <span className="inline-flex h-9 items-center rounded-[6px] border border-border-default bg-surface px-3 text-[12px] font-semibold text-ink-primary tabular-nums sm:hidden">
              Hal {safePage} / {totalPages}
            </span>

            <div className="hidden items-center gap-1.5 sm:flex">
              {getVisiblePageNumbers().map((item, idx) =>
                item === 'ellipsis' ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1 text-ink-subtle"
                  >
                    &hellip;
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    className={`inline-flex h-[32px] min-w-[32px] items-center justify-center rounded-[6px] border px-2 text-[12px] font-semibold cursor-pointer transition-colors ${
                      item === safePage
                        ? 'border-brand-action bg-brand-action text-white shadow-[0_1px_2px_rgba(6,78,115,0.14)]'
                        : 'border-[#C5D2DC] bg-surface text-[#2B343B] hover:bg-[#F3F7FA]'
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-9 items-center justify-center rounded-[6px] border border-[#C5D2DC] bg-surface px-3 text-[12px] font-semibold text-[#2B343B] shadow-[0_1px_2px_rgba(16,42,67,0.04)] transition-colors hover:bg-[#F3F7FA] disabled:border-border-default disabled:text-[#B0BCC5] disabled:shadow-none disabled:hover:bg-surface disabled:cursor-default cursor-pointer sm:h-[32px]"
            >
              Berikutnya &rsaquo;
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
