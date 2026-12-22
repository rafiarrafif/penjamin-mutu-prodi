'use client'

import { Suspense, lazy, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Download, Trash2, Upload } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { RoleGate } from '@/components/shared/RoleGate'
import { Skeleton, TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import {
  readLocalColumnTypes,
  useDeleteRequirementColumnsMutation,
  useDownloadRequirementTemplateMutation,
  useRequirementColumnsQuery,
  useRequirementDetailQuery,
} from '@/features/documents/use-documents'
import {
  useDeleteScoringMethodMutation,
  useScoringMethodsQuery,
} from '@/features/scoring/use-scoring'
import { canCrudMasterData, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { base64ToBlob, triggerBlobDownload } from '@/lib/api/download'
import { ApiError } from '@/lib/api/errors'
import {
  getRequirementColumnName,
  getRequirementColumnType,
} from '@/lib/api/schemas/document'
import type { ScoringMethod } from '@/lib/api/schemas/scoring'
import {
  formatScoringTarget,
  getSavedTargetUnit,
} from '@/lib/scoring/target-unit'
import { isValidMathSymbol, toValidColumnSymbol } from '@/lib/csv/csv-parser'

const LazyRequirementColumnsModal = lazy(
  () => import('@/components/master/RequirementColumnsModal'),
)
const LazyScoringMethodModal = lazy(
  () => import('@/components/scoring/ScoringMethodModal'),
)

export default function RequirementDetailPage() {
  const params = useParams<{ id: string }>()
  const requirementId = typeof params?.id === 'string' ? params.id : ''
  const { role } = useSession()
  const { showToast } = useToast()

  const [columnsModalOpen, setColumnsModalOpen] = useState(false)
  const [deleteColsOpen, setDeleteColsOpen] = useState(false)
  const [methodModalOpen, setMethodModalOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<ScoringMethod | null>(null)
  const [deleteMethodTarget, setDeleteMethodTarget] =
    useState<ScoringMethod | null>(null)

  const query = useRequirementDetailQuery(requirementId)
  const columnsQuery = useRequirementColumnsQuery(requirementId)
  const methodsQuery = useScoringMethodsQuery(requirementId || undefined)
  const downloadMut = useDownloadRequirementTemplateMutation()
  const deleteColsMut = useDeleteRequirementColumnsMutation(requirementId)
  const deleteMethodMut = useDeleteScoringMethodMutation()

  const canManage = canCrudMasterData(role)
  const localTypes = useMemo(
    () => readLocalColumnTypes(requirementId),
    [requirementId, columnsQuery.data],
  )

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail kebutuhan data"
          backHref="/master/requirements"
          backLabel="Kembali ke daftar"
        />
        <Skeleton className="h-44 w-full" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail kebutuhan data"
          backHref="/master/requirements"
          backLabel="Kembali ke daftar"
        />
        <DangerBanner title="Kebutuhan data tidak ditemukan atau gagal dimuat">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {query.error instanceof Error
                ? query.error.message
                : 'Pastikan ID kebutuhan data valid dan Anda memiliki akses.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      </div>
    )
  }

  const req = query.data
  const pics = req.departmentPics ?? []
  const columns = columnsQuery.data ?? []
  const methods = (methodsQuery.data ?? []).filter(
    (m) =>
      (m.data_requirements_objective || m.dataRequirementsObjective) === req.id,
  )

  async function handleDownloadTemplate() {
    try {
      const data = await downloadMut.mutateAsync(req.id)
      const b64 = data?.file_data_base64 || data?.csv_base64 || data?.content
      if (!b64) {
        showToast({
          variant: 'error',
          title: 'Template tidak tersedia',
          description: 'Server tidak mengembalikan data template CSV.',
        })
        return
      }
      const blob = base64ToBlob(b64, 'text/csv;charset=utf-8')
      const fileName =
        data?.file_name || data?.fileName || `template-${req.id.slice(0, 8)}.csv`
      triggerBlobDownload(blob, fileName)
      showToast({
        variant: 'success',
        title: 'Template CSV diunduh',
        description: `Berkas ${fileName} berhasil diunduh.`,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  async function handleDeleteColumns() {
    try {
      const res = await deleteColsMut.mutateAsync()
      showToast({
        variant: 'success',
        title: res.message.title || 'Template kolom dihapus',
        description: res.message.description,
      })
      setDeleteColsOpen(false)
    } catch (err) {
      setDeleteColsOpen(false)
      if (err instanceof ApiError) {
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Detail kebutuhan data"
        description={req.name}
        backHref="/master/requirements"
        backLabel="Kembali ke daftar"
        actions={
          <Link
            to={`/submissions/new?requirement_id=${encodeURIComponent(req.id)}`}
          >
            <Button variant="deep">+ Unggah Dokumen</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card padding="lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>
                  Template Kolom Data &amp; Variabel Scoring ({columns.length})
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Kolom CSV template yang menjadi sumber variabel kalkulasi
                  metode scoring (<code>mathjs</code>).
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {columns.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={downloadMut.isPending}
                    onClick={() => void handleDownloadTemplate()}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Unduh CSV</span>
                  </Button>
                )}
                <RoleGate min="admin">
                  <Button
                    variant="action"
                    size="sm"
                    onClick={() => setColumnsModalOpen(true)}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {columns.length > 0 ? 'Ganti Template' : 'Unggah CSV'}
                    </span>
                  </Button>
                  {columns.length > 0 && (
                    <Button
                      variant="danger-outline"
                      size="sm"
                      onClick={() => setDeleteColsOpen(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </Button>
                  )}
                </RoleGate>
              </div>
            </div>

            {columnsQuery.isLoading ? (
              <TableSkeleton rows={3} />
            ) : columnsQuery.isError ? (
              <DangerBanner title="Gagal memuat template kolom">
                {columnsQuery.error instanceof Error
                  ? columnsQuery.error.message
                  : 'Terjadi kesalahan saat membaca daftar kolom template.'}
              </DangerBanner>
            ) : columns.length === 0 ? (
              <EmptyState
                title="Belum ada template kolom"
                description={
                  canManage
                    ? 'Unggah file CSV header kolom agar formula scoring dapat menggunakan variabel kolom.'
                    : 'Admin belum mengunggah template kolom untuk kebutuhan data ini.'
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="bg-table-head font-bold text-ink-primary">
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Nama Kolom Template</th>
                      <th className="px-4 py-2.5">Tipe Data</th>
                      <th className="px-4 py-2.5">Variabel Formula (mathjs)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {columns.map((col, idx) => {
                      const colName = getRequirementColumnName(col)
                      const colType =
                        getRequirementColumnType(col) ?? localTypes[colName] ?? null
                      const varName = isValidMathSymbol(colName)
                        ? colName
                        : toValidColumnSymbol(colName)
                      return (
                        <tr
                          key={col.id ?? `${colName}-${idx}`}
                          className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-2.5 tabular-nums text-ink-muted">
                            {col.column_no ??
                              col.columnNo ??
                              col.order ??
                              col.column_order ??
                              col.position ??
                              idx + 1}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-ink-primary">
                            {colName}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary">
                              {colType ?? '—'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <code className="rounded bg-surface-tinted px-2 py-0.5 font-mono text-[11.5px] font-semibold text-brand-teal">
                              {varName}
                            </code>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card padding="lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>
                  Metode Scoring &amp; Calculated Field ({methods.length})
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Rumus penilaian mutu berbasis kolom template kebutuhan data
                  ini.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RefreshButton
                  label="Muat Ulang Metode"
                  isRefreshing={methodsQuery.isFetching}
                  onRefresh={() => methodsQuery.refetch()}
                />
                {canManage && (
                  <PageHeaderAction
                    label="Tambah Metode"
                    size="sm"
                    onClick={() => {
                      setEditingMethod(null)
                      setMethodModalOpen(true)
                    }}
                  />
                )}
              </div>
            </div>

            {methodsQuery.isLoading ? (
              <TableSkeleton rows={3} />
            ) : methods.length === 0 ? (
              <EmptyState
                title="Belum ada metode scoring"
                description={
                  canManage
                    ? 'Klik tombol + Tambah Metode di pojok kanan atas untuk membuat rumus penilaian.'
                    : 'Belum ada metode scoring yang dikonfigurasi untuk kebutuhan data ini.'
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="bg-table-head font-bold text-ink-primary">
                      <th className="px-4 py-2.5">Nama Metode</th>
                      <th className="px-4 py-2.5">Formula</th>
                      <th className="px-4 py-2.5">Target</th>
                      {canManage && (
                        <th className="px-4 py-2.5 text-right">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {methods.map((m) => {
                      const rate = m.success_rate ?? m.successRate
                      return (
                        <tr
                          key={m.id}
                          className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-ink-primary">
                              {m.name}
                            </div>
                            {m.description && (
                              <div className="mt-0.5 text-[11px] text-ink-muted">
                                {m.description}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <code className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                              {m.formula}
                            </code>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-ink-secondary">
                            {formatScoringTarget(
                              rate,
                              m.target_unit ??
                                getSavedTargetUnit(
                                  m.id,
                                  `${m.data_requirements_objective || requirementId}::${m.name}`,
                                ),
                            )}
                          </td>
                          {canManage && (
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingMethod(m)
                                    setMethodModalOpen(true)
                                  }}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger-outline"
                                  onClick={() => setDeleteMethodTarget(m)}
                                >
                                  Hapus
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card padding="lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Departemen PIC terkait ({pics.length})</CardTitle>
                <CardDescription className="mt-0.5">
                  Unit yang bertanggung jawab mengumpulkan bukti untuk kebutuhan
                  ini.
                </CardDescription>
              </div>
              <Link to="/departments">
                <Button variant="outline" size="sm">
                  Kelola di Departemen
                </Button>
              </Link>
            </div>

            {pics.length === 0 ? (
              <EmptyState
                title="Belum ada departemen PIC"
                description="Penugasan PIC dilakukan dari halaman detail departemen pada tab PIC."
              />
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="bg-table-head font-bold text-ink-primary">
                      <th className="px-4 py-3">Departemen</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pics.map((pic) => (
                      <tr
                        key={`${pic.departmentId}-${pic.dataRequirementId}`}
                        className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                      >
                        <td className="px-4 py-3 font-bold text-ink-primary">
                          {pic.department?.name ?? pic.departmentId}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link to={`/departments/${pic.departmentId}`}>
                            <Button variant="outline" size="sm">
                              Buka Departemen
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <Card padding="lg">
          <CardTitle>Informasi kebutuhan</CardTitle>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Nama kebutuhan
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-ink-primary">
            {req.name}
          </div>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Kategori
          </div>
          <div className="mt-1 text-[13px]">
            <Link
              to={`/master/categories/${req.dataCategoryId}`}
              className="font-semibold text-brand-deep no-underline hover:underline"
            >
              {req.category?.name ?? req.dataCategoryId}
            </Link>
          </div>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Frekuensi
          </div>
          <div className="mt-1 mb-5 text-[13px] font-medium text-ink-secondary">
            {req.frequency?.label ?? req.frequencyCode}{' '}
            <code className="ml-1 rounded bg-surface-subtle px-1.5 py-0.5 text-[11px]">
              {req.frequencyCode}
            </code>
          </div>

          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
            Hanya anggota aktif departemen PIC atau pengunggah versi sebelumnya
            yang dapat mengirim dokumen baru untuk kebutuhan ini.
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteColsOpen}
        title="Hapus Template Kolom?"
        description="Seluruh kolom template CSV untuk kebutuhan data ini akan dihapus."
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteColsMut.isPending}
        onCancel={() => setDeleteColsOpen(false)}
        onConfirm={() => void handleDeleteColumns()}
      />

      <ConfirmDialog
        open={Boolean(deleteMethodTarget)}
        title="Hapus Metode Scoring?"
        description={`Metode "${deleteMethodTarget?.name ?? ''}" akan dihapus dari kebutuhan data ini.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMethodMut.isPending}
        onCancel={() => setDeleteMethodTarget(null)}
        onConfirm={() => {
          if (!deleteMethodTarget) return
          void deleteMethodMut
            .mutateAsync({ scoring_method_id: deleteMethodTarget.id })
            .then(() => setDeleteMethodTarget(null))
        }}
      />

      {columnsModalOpen && (
        <Suspense fallback={null}>
          <LazyRequirementColumnsModal
            isOpen={columnsModalOpen}
            requirementId={req.id}
            hasExistingColumns={columns.length > 0}
            onClose={() => setColumnsModalOpen(false)}
          />
        </Suspense>
      )}

      {methodModalOpen && (
        <Suspense fallback={null}>
          <LazyScoringMethodModal
            isOpen={methodModalOpen}
            editing={editingMethod}
            defaultRequirementId={req.id}
            onClose={() => {
              setMethodModalOpen(false)
              setEditingMethod(null)
            }}
          />
        </Suspense>
      )}
    </>
  )
}
