'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/shared/PageHeader'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  useAuditLogsQuery,
  useFailedLoginLogsQuery,
} from '@/features/audit/use-audit'
import { canManageAccounts, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import type { AuditLog, FailedLogin } from '@/features/audit/use-audit'
import { FeatureUnavailable } from '@/components/shared/FeatureUnavailable'

type TabId = 'audit' | 'failed-login'

function formatTs(ts: string) {
  return ts.slice(0, 19).replace('T', ' ')
}

const METHOD_COLOR: Record<string, string> = {
  POST: 'text-brand-teal',
  GET: 'text-[#20A464]',
  PUT: 'text-[#B07D14]',
  PATCH: 'text-[#B07D14]',
  DELETE: 'text-danger-text',
}

export default function AuditPage() {
  const { role } = useSession()
  const [tab, setTab] = useState<TabId>('audit')
  const [actionFilter, setActionFilter] = useState('')
  const isAllowed = canManageAccounts(role)

  const auditQuery = useAuditLogsQuery(isAllowed)
  const failedQuery = useFailedLoginLogsQuery(isAllowed)

  if (!isAllowed) {
    return (
      <>
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Audit & Log"
          backHref="/dashboard"
          backLabel="Kembali ke Dashboard"
        />
        <FeatureUnavailable
          title="Halaman tidak tersedia"
          description="Halaman Audit & Log hanya dapat diakses oleh Admin atau Direktur."
        />
      </>
    )
  }

  const auditColumns: DataTableColumn<AuditLog>[] = [
    {
      key: 'ts',
      header: 'Waktu',
      sortValue: (r) => r.ts,
      render: (r) => (
        <span className="tabular-nums text-[11.5px] whitespace-nowrap text-ink-secondary">
          {formatTs(r.ts)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Aktor',
      render: (r) => (
        <div>
          <div className="text-[12px] font-semibold text-ink-primary">
            {r.actorEmail ?? r.actorId.slice(0, 8)}
          </div>
          <div className="text-[10.5px] text-ink-muted capitalize">{r.role}</div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      render: (r) => (
        <span className="inline-block rounded-[4px] bg-surface-tinted px-2 py-0.5 text-[11px] font-bold text-brand-teal">
          {r.action}
        </span>
      ),
    },
    {
      key: 'endpoint',
      header: 'Endpoint',
      render: (r) => (
        <span className="font-mono text-[11px] text-ink-secondary">
          <span className={METHOD_COLOR[r.method] ?? 'text-ink-muted'}>
            {r.method}{' '}
          </span>
          {r.endpoint}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span
          className={`inline-block rounded-[4px] border px-2 py-0.5 text-[11px] font-bold ${
            r.ok
              ? 'border-[#A7E0C5] bg-success-soft text-success-text'
              : 'border-danger-border bg-danger-soft text-danger-text'
          }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'IP',
      render: (r) => (
        <span className="font-mono text-[11px] text-ink-muted">{r.ip}</span>
      ),
    },
  ]

  const failedColumns: DataTableColumn<FailedLogin>[] = [
    {
      key: 'ts',
      header: 'Waktu',
      sortValue: (r) => r.ts,
      render: (r) => (
        <span className="tabular-nums text-[11.5px] whitespace-nowrap text-ink-secondary">
          {formatTs(r.ts)}
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'IP',
      render: (r) => (
        <span className="font-mono text-[11.5px] text-ink-primary">{r.ip}</span>
      ),
    },
    {
      key: 'status',
      header: 'HTTP',
      render: (r) => (
        <span className="inline-block rounded-[4px] border border-danger-border bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger-text">
          {r.status}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Alasan',
      render: (r) => (
        <span className="text-[12px] text-ink-secondary">{r.reason}</span>
      ),
    },
    {
      key: 'ua',
      header: 'User Agent',
      render: (r) => (
        <span className="line-clamp-1 max-w-[280px] text-[10.5px] text-ink-muted">
          {r.userAgent ?? '—'}
        </span>
      ),
    },
  ]

  const activeQuery = tab === 'audit' ? auditQuery : failedQuery

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Audit & Log"
        description="Rekam jejak operasi tulis dan percobaan login gagal di sistem."
        actions={
          <Button
            variant="outline"
            isLoading={activeQuery.isLoading}
            onClick={() => activeQuery.refetch()}
          >
            Segarkan
          </Button>
        }
      />

      <SegmentedTabs<TabId>
        value={tab}
        onChange={setTab}
        items={[
          {
            id: 'audit',
            label: `Audit Log (${auditQuery.data?.length ?? 0})`,
          },
          {
            id: 'failed-login',
            label: `Login Gagal (${failedQuery.data?.length ?? 0})`,
          },
        ]}
      />

      {activeQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : activeQuery.isError ? (
        <DangerBanner
          title={
            activeQuery.error instanceof Error
              ? activeQuery.error.message
              : 'Gagal memuat log'
          }
        >
          <Button variant="outline" size="sm" onClick={() => activeQuery.refetch()}>
            Coba Lagi
          </Button>
        </DangerBanner>
      ) : tab === 'audit' ? (
        <DataTable
          data={(auditQuery.data ?? []).filter((r) =>
            actionFilter ? r.action.toUpperCase() === actionFilter : true,
          )}
          columns={auditColumns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Cari email, endpoint, atau IP"
          searchFilter={(r, q) =>
            (r.actorEmail ?? '').toLowerCase().includes(q) ||
            r.endpoint.toLowerCase().includes(q) ||
            r.ip.includes(q) ||
            r.action.toLowerCase().includes(q)
          }
          toolbarExtra={
            <div className="w-44">
              <SearchableSelect
                aria-label="Filter Aksi Audit"
                placeholder="Semua Aksi"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                options={[
                  { value: 'CREATE', label: 'CREATE (Tambah)' },
                  { value: 'UPDATE', label: 'UPDATE (Ubah)' },
                  { value: 'DELETE', label: 'DELETE (Hapus)' },
                ]}
              />
            </div>
          }
          emptyTitle="Belum ada audit log"
          emptyDescription="Operasi CREATE / UPDATE / DELETE oleh pengguna terautentikasi akan muncul di sini."
        />
      ) : (
        <DataTable
          data={failedQuery.data ?? []}
          columns={failedColumns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Cari IP atau alasan"
          searchFilter={(r, q) =>
            r.ip.includes(q) ||
            r.reason.toLowerCase().includes(q) ||
            (r.userAgent ?? '').toLowerCase().includes(q)
          }
          emptyTitle="Belum ada log login gagal"
          emptyDescription="Percobaan login Google yang ditolak backend akan muncul di sini."
        />
      )}
    </>
  )
}
