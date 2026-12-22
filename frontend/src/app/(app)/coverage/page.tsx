'use client'

import { useMemo, useState } from 'react'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useCoverageQuery,
  useProgramsQuery,
} from '@/features/programs/use-programs'
import {
  usePeriodsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { useSubmissionsQuery } from '@/features/submissions/use-submissions'
import { canSendCoverageReminder } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import type { CoverageItem } from '@/lib/api/schemas/program'

const STATUS_STYLE: Record<
  string,
  { label: string; badgeClass: string; cellClass: string }
> = {
  belum: {
    label: 'Belum',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    cellClass: 'bg-slate-50 text-slate-600',
  },
  menunggu_review: {
    label: 'Menunggu',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    cellClass: 'bg-amber-50 text-amber-800',
  },
  accept: {
    label: 'Diterima',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    cellClass: 'bg-emerald-50 text-emerald-800',
  },
  revision: {
    label: 'Revisi',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    cellClass: 'bg-orange-50 text-orange-800',
  },
  reject: {
    label: 'Ditolak',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    cellClass: 'bg-rose-50 text-rose-800',
  },
}

export default function CoveragePage() {
  const { role } = useSession()
  const canRemind = canSendCoverageReminder(role)

  const programsQuery = useProgramsQuery()
  const periodsQuery = usePeriodsQuery()
  const requirementsQuery = useRequirementsQuery()
  const submissionsQuery = useSubmissionsQuery()

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('')
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [reqSearch, setReqSearch] = useState<string>('')
  const [reminderMessage, setReminderMessage] = useState<string | null>(null)

  const periods = periodsQuery.data ?? []
  const activePeriodId = selectedPeriodId || periods[0]?.id || ''
  const programs = (programsQuery.data ?? []).filter((p) => p.is_active)
  const requirements = requirementsQuery.data ?? []
  const submissions = submissionsQuery.data ?? []

  const serverCoverageQuery = useCoverageQuery({
    ...(activePeriodId ? { period_id: activePeriodId } : {}),
  })

  // Compute coverage across ALL active programs so summary cards always show real totals
  const allCoverageItems = useMemo<CoverageItem[]>(() => {
    if ((serverCoverageQuery.data ?? []).length > 0) {
      return serverCoverageQuery.data ?? []
    }
    const items: CoverageItem[] = []
    const activePeriod = periods.find((p) => p.id === activePeriodId)

    for (const prog of programs) {
      for (const req of requirements) {
        if (!activePeriodId) continue
        const matching = submissions
          .filter((s) => {
            const subProgramId = s.program_study_id || s.program_id
            return (
              s.data_requirement_id === req.id &&
              s.period_id === activePeriodId &&
              Boolean(subProgramId) &&
              subProgramId === prog.id
            )
          })
          .sort((a, b) => (b.version ?? 1) - (a.version ?? 1))
        const latest = matching[0]
        const status = !latest
          ? 'belum'
          : latest.status === 'hold'
            ? 'menunggu_review'
            : latest.status
        items.push({
          program_id: prog.id,
          program_code: prog.sortname || prog.code || prog.slug || undefined,
          program_name: prog.name,
          requirement_id: req.id,
          requirement_name: req.name,
          period_id: activePeriodId,
          period_label: activePeriod?.label,
          end_date:
            typeof activePeriod?.end_date === 'string'
              ? activePeriod.end_date
              : null,
          submission_id: latest?.id ?? null,
          version: latest?.version ?? null,
          is_late: latest?.is_late ?? false,
          coverage_status: status,
        })
      }
    }
    return items
  }, [
    serverCoverageQuery.data,
    periods,
    activePeriodId,
    programs,
    requirements,
    submissions,
  ])

  const coverageItems = useMemo<CoverageItem[]>(() => {
    if (!selectedProgramId) return allCoverageItems
    return allCoverageItems.filter((c) => c.program_id === selectedProgramId)
  }, [allCoverageItems, selectedProgramId])

  const progressByProgram = useMemo(() => {
    return programs.map((prog) => {
      const rows = allCoverageItems.filter((c) => c.program_id === prog.id)
      const total = rows.length
      const submitted = rows.filter((r) => r.coverage_status !== 'belum').length
      const onTime = rows.filter(
        (r) => r.coverage_status !== 'belum' && !r.is_late,
      ).length
      const pct = total > 0 ? Math.round((submitted / total) * 100) : 0
      const onTimePct = submitted > 0 ? Math.round((onTime / submitted) * 100) : 0
      return { program: prog, total, submitted, onTime, pct, onTimePct }
    })
  }, [programs, allCoverageItems])

  const missingRows = useMemo(
    () => coverageItems.filter((c) => c.coverage_status === 'belum'),
    [coverageItems],
  )

  const filteredRequirements = useMemo(() => {
    const q = reqSearch.trim().toLowerCase()
    return requirements.filter((req) => {
      if (q && !req.name.toLowerCase().includes(q)) return false
      if (selectedStatus) {
        const hasMatch = programs.some((p) => {
          const cell = coverageItems.find(
            (c) => c.program_id === p.id && c.requirement_id === req.id,
          )
          return (cell?.coverage_status || 'belum') === selectedStatus
        })
        if (!hasMatch) return false
      }
      return true
    })
  }, [requirements, reqSearch, selectedStatus, programs, coverageItems])

  const handleExportCsv = () => {
    const header = [
      'Kode Prodi',
      'Program Studi',
      'Kebutuhan Data',
      'Periode',
      'Batas Waktu',
      'Status',
    ]
    const rows = missingRows.map((r) => [
      r.program_code || '',
      r.program_name,
      r.requirement_name,
      r.period_label || r.period_id,
      r.end_date || '',
      r.coverage_status,
    ])
    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
      )
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `coverage-belum-mengumpulkan-${activePeriodId || 'all'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleSendReminder = (item: CoverageItem) => {
    setReminderMessage(
      `Pengingat terkirim ke PIC ${item.program_name} (${item.program_code || item.program_id}) untuk kebutuhan "${item.requirement_name}".`,
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E252B]">
            Monitoring Kepatuhan (Coverage) Multi-Prodi
          </h1>
          <p className="text-[13px] text-ink-muted">
            Matriks kepatuhan pengumpulan data per program studi dan daftar prodi yang belum mengumpulkan.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="w-full sm:w-48">
            <SearchableSelect
              aria-label="Filter Periode"
              value={activePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periods.map((per) => ({
                value: per.id,
                label: per.label,
              }))}
            />
          </div>
          <div className="w-full sm:w-56">
            <SearchableSelect
              aria-label="Filter Program Studi"
              placeholder="Semua Prodi"
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              options={programs.map((p) => ({
                value: p.id,
                label: `${p.code} — ${p.name}`,
              }))}
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableSelect
              aria-label="Filter Status Kepatuhan"
              placeholder="Semua Status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              options={[
                { value: 'belum', label: 'Belum Mengumpulkan' },
                { value: 'menunggu_review', label: 'Menunggu Review' },
                { value: 'accept', label: 'Diterima' },
                { value: 'revision', label: 'Perlu Revisi' },
                { value: 'reject', label: 'Ditolak' },
              ]}
            />
          </div>
          <input
            type="search"
            aria-label="Cari Kebutuhan Data"
            placeholder="Cari kebutuhan data..."
            value={reqSearch}
            onChange={(e) => setReqSearch(e.target.value)}
            className="h-[38px] w-full rounded-[6px] border border-border-default bg-surface px-3 text-[12.5px] outline-none focus:border-brand-teal sm:w-48"
          />
          <RefreshButton
            label="Muat Ulang Coverage"
            isRefreshing={
              serverCoverageQuery.isFetching ||
              submissionsQuery.isFetching ||
              programsQuery.isFetching
            }
            onRefresh={() =>
              Promise.all([
                serverCoverageQuery.refetch(),
                submissionsQuery.refetch(),
                programsQuery.refetch(),
              ])
            }
          />
        </div>
      </div>

      {reminderMessage && (
        <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
          {reminderMessage}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {progressByProgram.map(({ program, total, submitted, pct, onTimePct }) => {
          const isFocused = selectedProgramId === program.id
          return (
          <Card
            key={program.id}
            onClick={() =>
              setSelectedProgramId(isFocused ? '' : program.id)
            }
            className={`cursor-pointer transition-all hover:border-brand-teal ${
              isFocused
                ? 'border-brand-teal bg-[#F0F8FC] ring-2 ring-brand-teal/30'
                : ''
            }`}
          >
            <CardContent className="pt-4">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[12px] font-bold text-brand-teal">
                  {program.code}
                </span>
                <div className="flex items-center gap-1">
                  {isFocused && (
                    <span className="rounded bg-brand-teal px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Difilter
                    </span>
                  )}
                  <Badge variant="outline">{program.level}</Badge>
                </div>
              </div>
              <div className="mt-1 truncate text-[14px] font-semibold text-[#1E252B]">
                {program.name}
              </div>
              <div className="mt-3 flex items-baseline justify-between text-[12px]">
                <span className="font-bold text-[#1E252B]">
                  {submitted} / {total} terkumpul ({pct}%)
                </span>
                <span className="text-ink-muted">Tepat waktu: {onTimePct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-brand-teal transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[10.5px] text-ink-muted">
                {isFocused
                  ? 'Klik lagi untuk menampilkan semua prodi'
                  : 'Klik kartu untuk fokus ke prodi ini'}
              </div>
            </CardContent>
          </Card>
          )
        })}
      </div>

      {selectedProgramId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#BEE0F0] bg-[#EEF8FD] px-4 py-2.5 text-[12.5px] text-[#0E5A7A]">
          <span>
            Menampilkan kepatuhan khusus Program Studi:{' '}
            <strong>
              {programs.find((p) => p.id === selectedProgramId)?.code} —{' '}
              {programs.find((p) => p.id === selectedProgramId)?.name}
            </strong>
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSelectedProgramId('')}
          >
            Tampilkan Semua Prodi
          </Button>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            Matriks Prodi × Kebutuhan Data
          </CardTitle>
          <span className="text-[11px] font-medium text-ink-subtle md:hidden">
            Geser ke samping untuk melihat semua prodi &rarr;
          </span>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {programs.length === 0 || requirements.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-ink-muted">
              Belum ada data prodi atau kebutuhan data untuk ditampilkan.
            </div>
          ) : (
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#E8EEF3] bg-[#F8FBFD] text-left">
                  <th className="sticky left-0 z-10 bg-[#F8FBFD] p-2.5 font-semibold text-[#1E252B] shadow-[2px_0_4px_rgba(16,42,67,0.04)]">
                    Kebutuhan Data
                  </th>
                  {(selectedProgramId
                    ? programs.filter((p) => p.id === selectedProgramId)
                    : programs
                  ).map((p) => (
                    <th
                      key={p.id}
                      className="border-l border-[#DCE7EF] p-2.5 text-center font-semibold"
                    >
                      <div className="font-mono text-[12px] font-bold text-brand-teal">
                        {p.code}
                      </div>
                      <div className="max-w-[140px] truncate text-[10.5px] font-normal text-ink-muted">
                        {p.name}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EEF3]">
                {filteredRequirements.slice(0, 35).map((req) => (
                  <tr key={req.id}>
                    <td className="sticky left-0 z-10 max-w-[180px] truncate bg-surface p-2.5 font-medium text-[#1E252B] shadow-[2px_0_4px_rgba(16,42,67,0.04)] sm:max-w-[260px]">
                      {req.name}
                    </td>
                    {(selectedProgramId
                      ? programs.filter((p) => p.id === selectedProgramId)
                      : programs
                    ).map((p) => {
                      const cell = coverageItems.find(
                        (c) =>
                          c.program_id === p.id && c.requirement_id === req.id,
                      )
                      const status = cell?.coverage_status || 'belum'
                      const style = STATUS_STYLE[status] || STATUS_STYLE.belum
                      return (
                        <td
                          key={p.id}
                          className={`border-l border-[#E8EEF3] p-2 text-center ${style.cellClass}`}
                        >
                          <span>{style.label}</span>
                          {cell?.is_late && (
                            <span className="ml-1 rounded bg-rose-200 px-1 text-[10px] text-rose-900">
                              Terlambat
                            </span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            Daftar Belum Mengumpulkan ({missingRows.length})
          </CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            disabled={missingRows.length === 0}
          >
            Ekspor CSV
          </Button>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-[#E8EEF3] rounded-[8px] border border-[#E8EEF3]">
            {missingRows.slice(0, 50).map((item) => (
              <div
                key={`${item.program_id}-${item.requirement_id}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
              >
                <div>
                  <span className="mr-2 font-mono text-[12px] font-bold text-brand-teal">
                    {item.program_code || item.program_name}
                  </span>
                  <span className="font-medium text-[#1E252B]">
                    {item.requirement_name}
                  </span>
                  {item.end_date && (
                    <span className="ml-2 text-[11px] text-ink-muted">
                      Batas: {item.end_date}
                    </span>
                  )}
                </div>
                {canRemind && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSendReminder(item)}
                  >
                    Kirim Pengingat
                  </Button>
                )}
              </div>
            ))}
            {missingRows.length === 0 && (
              <div className="p-4 text-center text-[13px] text-ink-muted">
                Seluruh program studi telah mengumpulkan data pada periode ini.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
