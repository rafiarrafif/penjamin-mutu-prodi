'use client'

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { TasklistWidget } from '@/components/dashboard/TasklistWidget'
import { PageHeader } from '@/components/shared/PageHeader'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DangerBanner, InfoBanner } from '@/components/ui/alert-banner'
import { exportCsvRows } from '@/lib/api/download'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import {
  countSubmissionsByStatus,
  filterPeriodsByFrequency,
  getActivePeriods,
} from '@/features/derived/use-derived'
import { useDepartmentsQuery } from '@/features/departments/use-departments'
import {
  useCategoriesQuery,
  useFrequenciesQuery,
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import {
  canCrudMasterData,
  canManageAccounts,
  canUploadSubmissions,
  canViewReviewQueue,
  formatRoleLabel,
} from '@/features/session/rbac'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { useSession } from '@/features/session/session-context'
import { useMyDepartmentScopeQuery } from '@/features/session/use-my-scope'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import { ApiError } from '@/lib/api/errors'
import type { Submission } from '@/lib/api/schemas/submission'

export default function DashboardPage() {
  const { account, role, refetchSession } = useSession()
  const [activeTab, setActiveTab] = useState<
    'matrix' | 'departments' | 'categories'
  >('matrix')
  const [matrixFreq, setMatrixFreq] = useState('')

  const deptsQuery = useDepartmentsQuery()
  const catsQuery = useCategoriesQuery()
  const freqsQuery = useFrequenciesQuery()
  const reqsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const submissionsQuery = useSubmissionsQuery()

  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()
  const connectedIds = useMemo(
    () => new Set(scopeQuery.data?.connectedRequirementIds ?? []),
    [scopeQuery.data],
  )

  const queriesOk = (q: {
    error: unknown
    isLoading: boolean
  }): boolean => !isForbiddenError(q.error)

  const deptsAvailable = queriesOk(deptsQuery)
  const catsAvailable = queriesOk(catsQuery)
  const reqsAvailable = queriesOk(reqsQuery)
  const periodsAvailable = queriesOk(periodsQuery)
  const submissionsAvailable = queriesOk(submissionsQuery)
  const matrixAvailable =
    reqsAvailable && periodsAvailable && submissionsAvailable
  const matrixCardAvailable =
    matrixAvailable || deptsAvailable || catsAvailable

  useEffect(() => {
    if (activeTab === 'matrix' && !matrixAvailable) {
      setActiveTab(deptsAvailable ? 'departments' : 'categories')
    }
  }, [activeTab, matrixAvailable, deptsAvailable])

  const isLoading =
    (deptsAvailable && deptsQuery.isLoading) ||
    (catsAvailable && catsQuery.isLoading) ||
    (reqsAvailable && reqsQuery.isLoading) ||
    (periodsAvailable && periodsQuery.isLoading) ||
    (submissionsAvailable && submissionsQuery.isLoading)

  const firstError = [
    deptsAvailable ? deptsQuery.error : null,
    catsAvailable ? catsQuery.error : null,
    reqsAvailable ? reqsQuery.error : null,
    periodsAvailable ? periodsQuery.error : null,
    submissionsAvailable ? submissionsQuery.error : null,
  ].find((err): err is NonNullable<typeof err> => Boolean(err)) ?? null

  const departments = deptsQuery.data ?? []
  const categories = catsQuery.data ?? []
  const frequencies = useMemo(() => freqsQuery.data ?? [], [freqsQuery.data])
  const requirements = useMemo(() => {
    const all = reqsQuery.data ?? []
    if (!isLecturer) return all
    return all.filter((r) => connectedIds.has(r.id))
  }, [reqsQuery.data, isLecturer, connectedIds])
  const periods = useMemo(() => periodsQuery.data ?? [], [periodsQuery.data])
  const submissions = useMemo(() => {
    const all = submissionsQuery.data ?? []
    if (!isLecturer || scopeQuery.isLoading || scopeQuery.data?.scopeBlocked) {
      return all
    }
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    return all.filter((s) => allowed.has(s.data_requirement_id))
  }, [submissionsQuery.data, isLecturer, scopeQuery.isLoading, scopeQuery.data])

  const taskRequirements = useMemo(() => {
    if (!isLecturer || scopeQuery.isLoading || scopeQuery.data?.scopeBlocked) {
      return requirements
    }
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    return requirements.filter((r) => allowed.has(r.id))
  }, [requirements, isLecturer, scopeQuery.isLoading, scopeQuery.data])

  const statusCounts = useMemo(
    () => countSubmissionsByStatus(submissions),
    [submissions],
  )
  const activePeriods = useMemo(() => getActivePeriods(periods), [periods])

  const effectiveFreq =
    matrixFreq || frequencies[0]?.code || requirements[0]?.frequencyCode || ''

  const matrixRequirements = useMemo(
    () =>
      effectiveFreq
        ? requirements.filter((r) => r.frequencyCode === effectiveFreq)
        : requirements,
    [requirements, effectiveFreq],
  )
  const matrixPeriods = useMemo(
    () => filterPeriodsByFrequency(periods, effectiveFreq).slice(0, 6),
    [periods, effectiveFreq],
  )

  const submissionLookup = useMemo(() => {
    const map = new Map<string, Submission>()
    for (const sub of submissions) {
      map.set(`${sub.data_requirement_id}:${sub.period_id}`, sub)
    }
    return map
  }, [submissions])

  const matrixStats = useMemo(() => {
    const totalCells = matrixRequirements.length * matrixPeriods.length
    let acceptedCells = 0
    for (const req of matrixRequirements) {
      for (const period of matrixPeriods) {
        const sub = submissionLookup.get(`${req.id}:${period.id}`)
        if (sub?.status === 'accept') {
          acceptedCells += 1
        }
      }
    }
    const percent =
      totalCells > 0 ? Math.round((acceptedCells / totalCells) * 10000) / 100 : 0
    return { totalCells, acceptedCells, percent }
  }, [matrixRequirements, matrixPeriods, submissionLookup])

  const quickLinks = [
    {
      title: 'Unggah Dokumen',
      description: 'Kirim berkas bukti pemenuhan kebutuhan dokumen.',
      href: '/submissions/new',
      visible: canUploadSubmissions(role),
    },
    {
      title: 'Daftar Submissions',
      description: 'Pantau seluruh pengajuan, status review, dan unduh berkas.',
      href: '/submissions',
      visible: true,
    },
    {
      title: 'Antrian Review',
      description: 'Tinjau pengajuan berstatus menunggu review.',
      href: '/review',
      visible: canViewReviewQueue(role),
    },
    {
      title: 'Departemen & PIC',
      description: 'Kelola departemen, anggota, dan penugasan PIC.',
      href: '/departments',
      visible: true,
    },
    {
      title: 'Master Kebutuhan Data',
      description: 'Atur kategori, kebutuhan dokumen, dan frekuensi.',
      href: '/master/requirements',
      visible: true,
    },
    {
      title: 'Akun & Provisi',
      description: 'Kelola akun pengguna dan persetujuan provisi Direktur.',
      href: '/accounts',
      visible: canManageAccounts(role),
    },
  ].filter((item) => item.visible)

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Monitoring kelengkapan bukti"
        description="Pantau progres pengumpulan, keputusan verifikasi dokumen, dan matriks kepatuhan program studi."
        actions={
          <>
            <Button
              variant="outline"
              isLoading={isLoading}
              onClick={() => {
                void Promise.all([
                  refetchSession(),
                  deptsQuery.refetch(),
                  catsQuery.refetch(),
                  freqsQuery.refetch(),
                  reqsQuery.refetch(),
                  periodsQuery.refetch(),
                  submissionsQuery.refetch(),
                ])
              }}
            >
              Segarkan Data
            </Button>
            {canUploadSubmissions(role) && (
              <Link to="/submissions/new">
                <Button variant="deep">+ Unggah Dokumen</Button>
              </Link>
            )}
          </>
        }
      />

      {firstError && !isForbiddenError(firstError) && (
        <DangerBanner
          title={
            firstError instanceof ApiError
              ? firstError.title
              : 'Gagal memuat data'
          }
        >
          {firstError instanceof ApiError
            ? firstError.description
            : 'Tidak dapat memuat sebagian data dari server.'}
        </DangerBanner>
      )}

      {(() => {
        const todayMs = Date.parse(new Date().toISOString().slice(0, 10))
        const soonPeriods = activePeriods.filter((p) => {
          const endMs = Date.parse(p.endDate.slice(0, 10))
          const diffDays = Math.ceil((endMs - todayMs) / 86_400_000)
          return Number.isFinite(diffDays) && diffDays >= 0 && diffDays <= 7
        })
        if (soonPeriods.length === 0) return null
        return (
          <InfoBanner title="Pengingat Tenggat Periode Aktif (H-7)">
            Periode berikut akan berakhir dalam 7 hari ke depan:{' '}
            <strong>
              {soonPeriods
                .map((p) => `${p.label} (${p.endDate.slice(0, 10)})`)
                .join(', ')}
            </strong>
            . Pastikan dokumen bukti yang diperlukan sudah diunggah.
          </InfoBanner>
        )
      })()}

      {matrixAvailable && (
      <div className="rounded-[8px] border border-border-default bg-surface px-6 py-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 text-[12px] font-bold text-ink-secondary">
              Bukti diterima / total kombinasi matriks ({effectiveFreq || 'Semua'})
            </div>
            <div className="text-[28px] font-extrabold leading-[1.1] text-ink-primary tabular-nums">
              {matrixStats.percent.toFixed(2).replace('.', ',')}%
            </div>
          </div>
          <div className="text-[12px] font-semibold text-[#64727D] tabular-nums">
            {matrixStats.acceptedCells} dari {matrixStats.totalCells} kebutuhan
            &times; periode
          </div>
        </div>
        <div className="my-3 h-[10px] w-full overflow-hidden rounded-full bg-[#E5EDF2]">
          <div
            className="h-full rounded-full bg-[#20A464] transition-all duration-300"
            style={{ width: `${Math.min(100, matrixStats.percent)}%` }}
          />
        </div>
        <div className="text-[10.5px] text-[#8795A1]">
          Proporsi dihitung berdasarkan pasangan kebutuhan dan periode dengan
          bukti terbaru berstatus Diterima.
        </div>
      </div>
      )}

      {submissionsAvailable && (
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-5">
        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Total submission
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-[1.15] text-ink-primary tabular-nums sm:text-[26px]">
            {submissionsQuery.isLoading ? '...' : statusCounts.total}
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Menunggu review
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-[1.15] text-ink-primary tabular-nums sm:text-[26px]">
            {submissionsQuery.isLoading ? '...' : statusCounts.hold}
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Diterima
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-[1.15] text-ink-primary tabular-nums sm:text-[26px]">
            {submissionsQuery.isLoading ? '...' : statusCounts.accept}
          </div>
        </div>

        <div className="rounded-[8px] border border-border-default bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Perlu revisi
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-[1.15] text-ink-primary tabular-nums sm:text-[26px]">
            {submissionsQuery.isLoading ? '...' : statusCounts.revision}
          </div>
        </div>

        <div className="col-span-2 rounded-[8px] border border-border-default bg-surface px-4 py-3.5 sm:px-5 sm:py-4 lg:col-span-1">
          <div className="text-[11px] font-semibold text-ink-subtle">
            Ditolak
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-[1.15] text-ink-primary tabular-nums sm:text-[26px]">
            {submissionsQuery.isLoading ? '...' : statusCounts.reject}
          </div>
        </div>
      </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          {isLecturer && (
            <Card padding="lg">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>Departemen &amp; Tugas PIC Saya</CardTitle>
                  <CardDescription className="mt-0.5">
                    Unit departemen tempat Anda terdaftar aktif beserta
                    kebutuhan data yang menjadi tanggung jawab Anda.
                  </CardDescription>
                </div>
                <Link to="/departments">
                  <Button variant="outline" size="sm">
                    Lihat Departemen
                  </Button>
                </Link>
              </div>

              {scopeQuery.isLoading ? (
                <div className="mt-3 text-[12.5px] text-ink-muted">
                  Memuat data departemen dan penugasan PIC...
                </div>
              ) : (scopeQuery.data?.activeDepartments.length ?? 0) === 0 ? (
                <div className="mt-3 rounded-[6px] border border-border-default bg-surface-subtle px-3.5 py-2.5 text-[12.5px] text-ink-secondary">
                  Anda belum terhubung sebagai anggota aktif departemen mana
                  pun.
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                      Departemen Aktif ({scopeQuery.data?.activeDepartments.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {scopeQuery.data?.activeDepartments.map((d) => (
                        <Link
                          key={d.id}
                          to={`/departments/${d.id}`}
                          className="inline-flex items-center rounded-[6px] border border-[#DCE7EF] bg-surface-tinted px-3 py-1.5 text-[12.5px] font-bold text-brand-deep no-underline hover:border-brand-teal"
                        >
                          {d.name}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                      Tugas Kebutuhan Data PIC (
                      {scopeQuery.data?.connectedRequirements.length ?? 0})
                    </div>
                    {(scopeQuery.data?.connectedRequirements.length ?? 0) ===
                    0 ? (
                      <div className="mt-1.5 text-[12.5px] text-ink-muted">
                        Belum ada kebutuhan data PIC yang ditetapkan untuk
                        departemen Anda.
                      </div>
                    ) : (
                      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                        {scopeQuery.data?.connectedRequirements.map((req) => (
                          <div
                            key={req.id}
                            className="flex items-center justify-between gap-2 rounded-[6px] border border-border-default bg-surface-subtle px-3 py-2"
                          >
                            <Link
                              to={`/master/requirements/${req.id}`}
                              className="truncate text-[12.5px] font-semibold text-ink-primary no-underline hover:text-brand-deep hover:underline"
                            >
                              {req.name}
                            </Link>
                            <Link
                              to={`/submissions/new?requirement_id=${encodeURIComponent(req.id)}`}
                            >
                              <Button variant="outline" size="sm">
                                Unggah
                              </Button>
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>
          )}
          <TasklistWidget
            requirements={taskRequirements}
            activePeriods={activePeriods}
            submissions={submissions}
            isDataLoading={isLoading || (isLecturer && scopeQuery.isLoading)}
          />
          {isLoading ? (
            <TableSkeleton rows={5} />
          ) : matrixCardAvailable ? (
            <Card padding="none" className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default px-6 py-4">
                <div>
                  <CardTitle>Matriks Kepatuhan &amp; Data Sistem</CardTitle>
                  <CardDescription className="mt-0.5">
                    Status submission terbaru per kebutuhan data dan periode.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'matrix' &&
                    matrixRequirements.length > 0 &&
                    matrixPeriods.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          exportCsvRows(
                            `matriks-kepatuhan-${effectiveFreq || 'semua'}-${new Date().toISOString().slice(0, 10)}.csv`,
                            [
                              'Kebutuhan Data',
                              ...matrixPeriods.map((p) => `${p.label} (${p.year})`),
                            ],
                            matrixRequirements.map((req) => [
                              req.name,
                              ...matrixPeriods.map((period) => {
                                const sub = submissionLookup.get(
                                  `${req.id}:${period.id}`,
                                )
                                return sub ? sub.status : 'belum_ada'
                              }),
                            ]),
                          )
                        }}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ekspor CSV</span>
                      </Button>
                    )}
                  <RefreshButton
                    label="Muat Ulang Bagian Ini"
                    isRefreshing={
                      activeTab === 'matrix'
                        ? reqsQuery.isFetching ||
                          periodsQuery.isFetching ||
                          submissionsQuery.isFetching
                        : activeTab === 'departments'
                          ? deptsQuery.isFetching
                          : catsQuery.isFetching
                    }
                    onRefresh={() => {
                      if (activeTab === 'matrix') {
                        return Promise.all([
                          reqsQuery.refetch(),
                          periodsQuery.refetch(),
                          submissionsQuery.refetch(),
                        ])
                      }
                      if (activeTab === 'departments') {
                        return deptsQuery.refetch()
                      }
                      return catsQuery.refetch()
                    }}
                  />
                  <SegmentedTabs
                  value={activeTab}
                  onChange={setActiveTab}
                  items={[
                    ...(matrixAvailable
                      ? [{ id: 'matrix' as const, label: 'Matriks Kepatuhan' }]
                      : []),
                    ...(deptsAvailable
                      ? [
                          {
                            id: 'departments' as const,
                            label: `Departemen (${departments.length})`,
                          },
                        ]
                      : []),
                    ...(catsAvailable
                      ? [
                          {
                            id: 'categories' as const,
                            label: `Kategori (${categories.length})`,
                          },
                        ]
                      : []),
                  ]}
                />
                </div>
              </div>

              {activeTab === 'matrix' ? (
                <div className="flex flex-col gap-3.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="w-60">
                      <SearchableSelect
                        aria-label="Filter frekuensi matriks"
                        value={effectiveFreq}
                        onChange={(e) => setMatrixFreq(e.target.value)}
                        placeholder={
                          frequencies.length === 0 ? 'Semua Frekuensi' : undefined
                        }
                        options={frequencies.map((f) => ({
                          value: f.code,
                          label: `${f.label} (${f.code})`,
                        }))}
                      />
                    </div>
                    <span className="text-[11.5px] text-ink-subtle">
                      Menampilkan {matrixRequirements.length} kebutuhan &times;{' '}
                      {matrixPeriods.length} periode
                    </span>
                  </div>

                  {matrixRequirements.length === 0 ||
                  matrixPeriods.length === 0 ? (
                    <div className="py-4 text-[12.5px] text-ink-subtle">
                      Belum ada kombinasi kebutuhan data dan periode pada
                      frekuensi ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-[8px] border border-border-default">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                            <th className="px-4 py-3">Kebutuhan Data</th>
                            {matrixPeriods.map((p) => (
                              <th
                                key={p.id}
                                className="px-4 py-3 whitespace-nowrap"
                              >
                                {p.label} ({p.year})
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {matrixRequirements.map((req) => (
                            <tr
                              key={req.id}
                              className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                            >
                              <td className="px-4 py-3 font-semibold text-ink-primary">
                                <Link
                                  to={`/master/requirements/${req.id}`}
                                  className="text-brand-deep no-underline hover:underline"
                                >
                                  {req.name}
                                </Link>
                              </td>
                              {matrixPeriods.map((period) => {
                                const sub = submissionLookup.get(
                                  `${req.id}:${period.id}`,
                                )
                                return (
                                  <td
                                    key={period.id}
                                    className="px-4 py-3 whitespace-nowrap"
                                  >
                                    {sub ? (
                                      <Link
                                        to={`/submissions/${sub.id}`}
                                        className="no-underline"
                                      >
                                        <StatusBadge
                                          status={sub.status}
                                          compact
                                        />
                                      </Link>
                                    ) : canUploadSubmissions(role) ? (
                                      <Link
                                        to={`/submissions/new?requirement_id=${encodeURIComponent(
                                          req.id,
                                        )}&period_id=${encodeURIComponent(
                                          period.id,
                                        )}`}
                                        className="inline-flex items-center rounded-[4px] border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-muted no-underline hover:border-brand-teal hover:text-brand-deep"
                                      >
                                        Belum ada / rahasia
                                      </Link>
                                    ) : (
                                      <span className="inline-flex items-center rounded-[4px] border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-muted">
                                        Belum ada / rahasia
                                      </span>
                                    )}
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-2.5 text-[11px] leading-relaxed text-[#6E7E8A]">
                    <strong className="mr-1 font-bold text-ink-secondary">
                      Keterangan sel kosong:
                    </strong>
                    Sel bertanda <strong>Belum ada / rahasia</strong> berarti
                    dokumen belum diunggah atau ditandai rahasia oleh unit lain.
                  </div>
                </div>
              ) : activeTab === 'departments' ? (
                departments.length === 0 ? (
                  <div className="px-6 py-6 text-[12.5px] text-ink-subtle">
                    Belum ada departemen yang dapat ditampilkan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                          <th className="px-4 py-3">Nama Departemen</th>
                          <th className="px-4 py-3">Anggota</th>
                          <th className="px-4 py-3">PIC</th>
                        </tr>
                      </thead>
                      <tbody>
                        {departments.slice(0, 6).map((d) => (
                          <tr
                            key={d.id}
                            className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                          >
                            <td className="px-4 py-3 font-semibold text-ink-primary">
                              <Link
                                to={`/departments/${d.id}`}
                                className="text-brand-deep no-underline hover:underline"
                              >
                                {d.name}
                              </Link>
                            </td>
                            <td className="px-4 py-3 tabular-nums text-ink-secondary">
                              {d.active_member_count ?? 0}
                            </td>
                            <td className="px-4 py-3 tabular-nums text-ink-secondary">
                              {d.active_pic_assignment_count ?? 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : categories.length === 0 ? (
                <div className="px-6 py-6 text-[12.5px] text-ink-subtle">
                  Belum ada kategori data.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                        <th className="px-4 py-3">Nama Kategori</th>
                        <th className="px-4 py-3">Slug</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.slice(0, 6).map((c) => (
                        <tr
                          key={c.id}
                          className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-3 font-semibold text-ink-primary">
                            <Link
                              to={`/master/categories/${c.id}`}
                              className="text-brand-deep no-underline hover:underline"
                            >
                              {c.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-mono text-[12px] text-ink-muted">
                            {c.slug}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5">
          <Card padding="lg">
            <CardTitle>Informasi akun</CardTitle>
            <CardDescription className="mt-0.5 mb-3">
              {formatRoleLabel(role)} &middot;{' '}
              {canCrudMasterData(role) ? 'Kelola Data' : 'Baca Saja'}
            </CardDescription>
            <dl className="flex flex-col gap-2.5 text-[12px]">
              <div className="flex justify-between gap-2 border-b border-[#E9EFF4] pb-2">
                <dt className="text-ink-subtle">Nama</dt>
                <dd className="text-right font-bold text-ink-primary">
                  {account?.fullname ?? '-'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-subtle">Email</dt>
                <dd className="truncate text-right font-medium text-ink-secondary">
                  {account?.email ?? '-'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card padding="lg">
            <CardTitle>Periode berjalan</CardTitle>
            <CardDescription className="mt-0.5">
              Berdasarkan rentang tanggal mulai dan selesai.
            </CardDescription>
            {activePeriods.length === 0 ? (
              <p className="mt-3 text-[12px] text-ink-subtle">
                Tidak ada periode yang aktif hari ini.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {activePeriods.map((p) => (
                  <li
                    key={p.id}
                    className="rounded-[6px] border border-[#DCE7EF] bg-surface-tinted px-3.5 py-2.5 text-[12px]"
                  >
                    <div className="font-bold text-ink-primary">
                      {p.label} ({p.year})
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">
                      {p.frequencyCode} &middot; {p.startDate.slice(0, 10)} s.d.{' '}
                      {p.endDate.slice(0, 10)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="lg">
            <CardTitle>Navigasi cepat</CardTitle>
            <div className="mt-3 flex flex-col gap-2">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="group rounded-[6px] border border-border-default bg-surface px-3.5 py-2.5 no-underline transition-colors hover:border-brand-teal hover:bg-surface-tinted"
                >
                  <div className="flex items-center justify-between text-[12.5px] font-bold text-ink-primary group-hover:text-brand-deep">
                    <span>{item.title}</span>
                    <span className="text-brand-teal">&rarr;</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-subtle">
                    {item.description}
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </>
  )
}
