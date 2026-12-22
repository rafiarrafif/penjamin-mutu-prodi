'use client'

import { useMemo, useState } from 'react'
import {
  Calculator,
  Database,
  Download,
  Filter,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { RefreshButton } from '@/components/shared/RefreshButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  MINIWORLD_TABLES,
  MINIWORLD_VIEWS,
  useCalculateMiniworldViewMutation,
  useMiniworldRowsQuery,
  type MiniworldViewCalcResult,
} from '@/features/miniworld/use-miniworld'
import { exportCsvRows } from '@/lib/api/download'
import type { Period, DataRequirement } from '@/lib/api/schemas/document'
import type { ProgramStudy } from '@/lib/api/schemas/program'
import type { ScoringMethod } from '@/lib/api/schemas/scoring'

export interface MiniworldViewScoringPanelProps {
  programs: ProgramStudy[]
  periods: Period[]
  requirements: DataRequirement[]
  methods: ScoringMethod[]
}

export default function MiniworldViewScoringPanel({
  programs,
  periods,
  requirements,
  methods,
}: MiniworldViewScoringPanelProps) {
  const [table, setTable] = useState('')
  const [programId, setProgramId] = useState('')
  const [periodId, setPeriodId] = useState('')
  const [cohortYear, setCohortYear] = useState('')
  const [reqId, setReqId] = useState('')
  const [selectedView, setSelectedView] = useState<string>('vw_all_rows')
  const [selectedMethodId, setSelectedMethodId] = useState<string>('')
  const [customFormula, setCustomFormula] = useState<string>('count(submission_id)')
  const [viewResult, setViewResult] = useState<MiniworldViewCalcResult | null>(
    null,
  )
  const [rowSearch, setRowSearch] = useState('')
  const [whereCol, setWhereCol] = useState('')
  const [whereOp, setWhereOp] = useState<
    'contains' | 'eq' | 'neq' | 'gte' | 'lte' | 'gt' | 'lt'
  >('contains')
  const [whereVal, setWhereVal] = useState('')
  const [sortCol, setSortCol] = useState<string>('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const pageSize = 25

  const rowsQuery = useMiniworldRowsQuery({
    ...(table ? { miniworld_table: table } : {}),
    ...(programId ? { program_study_id: programId } : {}),
    ...(periodId ? { period_id: periodId } : {}),
    ...(cohortYear ? { cohort_year: cohortYear } : {}),
    ...(reqId ? { data_requirement_id: reqId } : {}),
  })
  const calcViewMut = useCalculateMiniworldViewMutation()

  const rows = useMemo(() => rowsQuery.data ?? [], [rowsQuery.data])
  const reqNameMap = useMemo(
    () => new Map(requirements.map((req) => [req.id, req.name])),
    [requirements],
  )
  const getRowRequirementName = (r: (typeof rows)[number]) =>
    r.requirement_name ||
    (r.data_requirement_id ? reqNameMap.get(r.data_requirement_id) : '') ||
    '—'
  const availableCohortYears = useMemo(() => {
    const set = new Set<string>()
    for (const r of rows) {
      if (r.cohort_year) set.add(r.cohort_year)
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [rows])

  const sampleColumns = useMemo(() => {
    const cols = new Set<string>()
    for (const r of rows.slice(0, 50)) {
      for (const k of Object.keys(r.data ?? {})) cols.add(k)
    }
    return Array.from(cols)
  }, [rows])

  const queriedRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase()
    const wv = whereVal.trim()
    const wvLower = wv.toLowerCase()
    const wvNum = Number(wv)

    const filtered = rows.filter((r) => {
      if (q) {
        const hay = [
          getRowRequirementName(r),
          r.program_code ?? '',
          r.cohort_year ?? '',
          r.period_label ?? '',
          ...Object.values(r.data ?? {}).map((v) => String(v ?? '')),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }

      if (whereCol && wv !== '') {
        const rawCell =
          whereCol === '__requirement_name'
            ? getRowRequirementName(r)
            : whereCol === '__program_code'
              ? r.program_code ?? ''
              : whereCol === '__cohort_year'
                ? r.cohort_year ?? ''
                : r.data?.[whereCol] ?? ''
        const cellStr = String(rawCell).trim()
        const cellLower = cellStr.toLowerCase()
        const cellNum = Number(cellStr)

        switch (whereOp) {
          case 'contains':
            if (!cellLower.includes(wvLower)) return false
            break
          case 'eq':
            if (cellLower !== wvLower) return false
            break
          case 'neq':
            if (cellLower === wvLower) return false
            break
          case 'gte':
            if (!Number.isFinite(cellNum) || !Number.isFinite(wvNum) || cellNum < wvNum)
              return false
            break
          case 'lte':
            if (!Number.isFinite(cellNum) || !Number.isFinite(wvNum) || cellNum > wvNum)
              return false
            break
          case 'gt':
            if (!Number.isFinite(cellNum) || !Number.isFinite(wvNum) || cellNum <= wvNum)
              return false
            break
          case 'lt':
            if (!Number.isFinite(cellNum) || !Number.isFinite(wvNum) || cellNum >= wvNum)
              return false
            break
        }
      }
      return true
    })

    if (!sortCol) return filtered
    return [...filtered].sort((a, b) => {
      const av =
        sortCol === '__requirement_name'
          ? getRowRequirementName(a)
          : sortCol === '__program_code'
            ? a.program_code ?? ''
            : sortCol === '__cohort_year'
              ? a.cohort_year ?? ''
              : a.data?.[sortCol] ?? ''
      const bv =
        sortCol === '__requirement_name'
          ? getRowRequirementName(b)
          : sortCol === '__program_code'
            ? b.program_code ?? ''
            : sortCol === '__cohort_year'
              ? b.cohort_year ?? ''
              : b.data?.[sortCol] ?? ''
      const an = Number(av)
      const bn = Number(bv)
      if (Number.isFinite(an) && Number.isFinite(bn) && av !== '' && bv !== '') {
        return sortDir === 'asc' ? an - bn : bn - an
      }
      const cmp = String(av).localeCompare(String(bv), 'id', { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [rows, rowSearch, whereCol, whereOp, whereVal, sortCol, sortDir])

  const totalPages = Math.max(1, Math.ceil(queriedRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visibleRows = queriedRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  )

  function toggleSort(colKey: string) {
    if (sortCol === colKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(colKey)
      setSortDir('asc')
    }
  }

  async function handleRunViewScoring() {
    const res = await calcViewMut.mutateAsync({
      view_name: selectedView,
      ...(table ? { miniworld_table: table } : {}),
      ...(reqId ? { data_requirement_id: reqId } : {}),
      ...(programId ? { program_study_id: programId } : {}),
      ...(periodId ? { period_id: periodId } : {}),
      ...(cohortYear ? { cohort_year: cohortYear } : {}),
      formula: customFormula,
    })
    setViewResult(res.data[0] ?? null)
  }

  return (
    <div className="space-y-4">
      <Card padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              <Database className="h-4 w-4 text-brand-teal" />
              <span>Rekap Data &amp; Pengolahan Penilaian (Miniworld)</span>
              <Badge variant="outline" className="text-[10.5px] font-medium">
                Penyimpanan Otomatis Aktif
              </Badge>
            </CardTitle>
            <CardDescription className="mt-0.5">
              Di backend (<code className="font-mono text-[11px]">server2</code>), setiap baris CSV otomatis tersimpan ke tabel internal{' '}
              <code className="font-mono text-[11px]">submission_population</code> (akses database/engine). Panel ini menyimpan cerminan baris yang diunggah lewat web agar Anda tetap bisa mencari, memfilter (WHERE), dan mengevaluasi rumus langsung dari browser.
            </CardDescription>
          </div>
          <RefreshButton
            label="Muat Ulang Data"
            isRefreshing={rowsQuery.isFetching}
            onRefresh={() => rowsQuery.refetch()}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Tabel Miniworld
            </div>
            <SearchableSelect
              aria-label="Filter Tabel Miniworld"
              value={table}
              onChange={(e) => setTable(e.target.value)}
              options={MINIWORLD_TABLES.map((t) => ({
                value: t.value,
                label: t.label,
              }))}
            />
          </div>

          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Program Studi
            </div>
            <SearchableSelect
              aria-label="Filter Prodi Miniworld"
              placeholder="Semua Prodi"
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              options={programs.map((p) => ({
                value: p.id,
                label: `${p.code} — ${p.name}`,
              }))}
            />
          </div>

          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Periode
            </div>
            <SearchableSelect
              aria-label="Filter Periode Miniworld"
              placeholder="Semua Periode"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              options={periods.map((p) => ({
                value: p.id,
                label: `${p.label} (${p.year})`,
              }))}
            />
          </div>

          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Tahun Angkatan / Tahun Data
            </div>
            <SearchableSelect
              aria-label="Filter Tahun Angkatan Miniworld"
              placeholder="Semua Tahun"
              value={cohortYear}
              onChange={(e) => setCohortYear(e.target.value)}
              options={availableCohortYears.map((y) => ({
                value: y,
                label: `Tahun ${y}`,
              }))}
            />
          </div>

          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Kebutuhan Data
            </div>
            <SearchableSelect
              aria-label="Filter Kebutuhan Data Miniworld"
              placeholder="Semua Kebutuhan"
              value={reqId}
              onChange={(e) => setReqId(e.target.value)}
              options={requirements.map((r) => ({
                value: r.id,
                label: r.name,
              }))}
            />
          </div>
        </div>
      </Card>

      <Card padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-brand-deep" />
            <CardTitle>Kalkulasi View Database &amp; Metode Skoring</CardTitle>
          </div>
          <Badge variant="outline" className="text-[11px]">
            <Filter className="mr-1 h-3 w-3" />
            {rows.length} baris cocok dengan filter
          </Badge>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Pilih Database View
            </div>
            <SearchableSelect
              aria-label="Pilih Database View"
              value={selectedView}
              onChange={(e) => {
                const v = MINIWORLD_VIEWS.find((x) => x.value === e.target.value)
                setSelectedView(e.target.value)
                if (v) {
                  if (v.table) setTable(v.table)
                  if (!selectedMethodId) setCustomFormula(v.defaultFormula)
                }
              }}
              options={MINIWORLD_VIEWS.map((v) => ({
                value: v.value,
                label: v.label,
              }))}
            />
          </div>

          <div>
            <div className="mb-1 text-[11px] font-bold text-ink-secondary">
              Terapkan Metode Skoring Tersimpan (Opsional)
            </div>
            <SearchableSelect
              aria-label="Pilih Metode Skoring untuk View"
              placeholder="— Pilih metode atau tulis formula manual —"
              value={selectedMethodId}
              onChange={(e) => {
                const id = e.target.value
                setSelectedMethodId(id)
                const m = methods.find((item) => item.id === id)
                if (m) {
                  setCustomFormula(m.formula)
                  if (m.data_requirements_objective) {
                    setReqId(m.data_requirements_objective)
                  }
                }
              }}
              options={methods.map((m) => ({
                value: m.id,
                label: m.name,
              }))}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="miniworld-view-formula"
              className="mb-1 block text-[11px] font-bold text-ink-secondary"
            >
              Formula View (mathjs)
            </label>
            <input
              id="miniworld-view-formula"
              type="text"
              value={customFormula}
              onChange={(e) => setCustomFormula(e.target.value)}
              placeholder="Contoh: mean(Nilai_EAP) atau count(NIM)"
              className="h-[38px] w-full rounded-[6px] border border-border-strong bg-surface px-3 font-mono text-[12px] text-ink-primary outline-none focus:border-brand-teal"
            />
          </div>
          <Button
            type="button"
            variant="action"
            isLoading={calcViewMut.isPending}
            onClick={() => void handleRunViewScoring()}
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Hitung View Sekarang
          </Button>
        </div>

        {sampleColumns.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-ink-muted">
              Kolom tersedia di slice ini:
            </span>
            {sampleColumns.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() =>
                  setCustomFormula((prev) => (prev ? `${prev} ${col}` : col))
                }
                className="cursor-pointer rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-brand-teal hover:bg-[#E7F4FA]"
              >
                {col}
              </button>
            ))}
          </div>
        )}

        {viewResult && (
          <div
            className={`mt-4 rounded-[8px] border p-3.5 text-[12.5px] ${
              viewResult.ok
                ? 'border-[#C4E6D3] bg-[#F2FBF6]'
                : 'border-danger-border bg-danger-soft'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase text-ink-muted">
                  Hasil Kalkulasi {viewResult.view_name} ({viewResult.row_count}{' '}
                  baris)
                </div>
                <div className="mt-0.5 text-2xl font-extrabold tabular-nums text-brand-deep">
                  {viewResult.ok
                    ? String(viewResult.value ?? '—')
                    : viewResult.error || 'Formula gagal dievaluasi'}
                </div>
              </div>
              {viewResult.cohort_years.length > 0 && (
                <div className="text-[11.5px] text-ink-secondary">
                  Tahun tercakup:{' '}
                  <strong>{viewResult.cohort_years.join(', ')}</strong>
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardContent className="pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-[14px]">
                Query &amp; Eksplorasi Baris Data Tersimpan ({queriedRows.length}{' '}
                {queriedRows.length !== rows.length
                  ? `dari ${rows.length} baris`
                  : 'baris'}
                )
              </CardTitle>
              <p className="mt-0.5 text-[11.5px] text-ink-muted">
                Cari teks di semua kolom, saring kondisi kolom (WHERE), urutkan
                dengan klik header, atau ekspor hasil query ke CSV.
              </p>
            </div>
            {queriedRows.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const headers = [
                    'Kebutuhan_Data',
                    'Prodi',
                    'Tahun_Angkatan',
                    ...sampleColumns,
                  ]
                  const csvRows = queriedRows.map((r) => [
                    getRowRequirementName(r),
                    r.program_code || r.program_study_id || '',
                    r.cohort_year || '',
                    ...sampleColumns.map((c) =>
                      r.data?.[c] !== undefined && r.data?.[c] !== null
                        ? String(r.data[c])
                        : '',
                    ),
                  ])
                  exportCsvRows(
                    `query-miniworld-${new Date().toISOString().slice(0, 10)}.csv`,
                    headers,
                    csvRows,
                  )
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ekspor Hasil Query (CSV)</span>
              </Button>
            )}
          </div>

          {rows.length > 0 && (
            <div className="mb-3 grid grid-cols-1 gap-2 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="relative lg:col-span-4">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  aria-label="Cari di semua kolom data tersimpan"
                  placeholder="Cari di semua kolom (NIM, nama, nilai...)"
                  value={rowSearch}
                  onChange={(e) => {
                    setRowSearch(e.target.value)
                    setPage(1)
                  }}
                  className="h-9 w-full rounded-[6px] border border-border-default bg-surface pl-8 pr-3 text-[12px] text-ink-primary outline-none focus:border-brand-teal"
                />
              </div>

              <div className="lg:col-span-3">
                <SearchableSelect
                  aria-label="Kolom filter kondisi WHERE"
                  placeholder="Filter Kolom (WHERE)..."
                  className="h-9 text-[12px]"
                  value={whereCol}
                  onChange={(e) => {
                    setWhereCol(e.target.value)
                    setPage(1)
                  }}
                  options={[
                    { value: '__requirement_name', label: 'Kebutuhan Data' },
                    { value: '__program_code', label: 'Prodi' },
                    { value: '__cohort_year', label: 'Tahun / Angkatan' },
                    ...sampleColumns.map((c) => ({
                      value: c,
                      label: c.replace(/_/g, ' '),
                    })),
                  ]}
                />
              </div>

              <div className="lg:col-span-2">
                <SearchableSelect
                  aria-label="Operator filter kondisi"
                  className="h-9 text-[12px]"
                  value={whereOp}
                  onChange={(e) => {
                    setWhereOp(
                      e.target.value as
                        | 'contains'
                        | 'eq'
                        | 'neq'
                        | 'gte'
                        | 'lte'
                        | 'gt'
                        | 'lt',
                    )
                    setPage(1)
                  }}
                  options={[
                    { value: 'contains', label: 'Mengandung' },
                    { value: 'eq', label: 'Sama (=)' },
                    { value: 'neq', label: 'Tidak Sama (!=)' },
                    { value: 'gte', label: 'Lebih/Sama (>=)' },
                    { value: 'lte', label: 'Kurang/Sama (<=)' },
                    { value: 'gt', label: 'Lebih Dari (>)' },
                    { value: 'lt', label: 'Kurang Dari (<)' },
                  ]}
                />
              </div>

              <div className="flex items-center gap-1.5 lg:col-span-3">
                <input
                  type="text"
                  aria-label="Nilai filter kondisi"
                  placeholder="Nilai filter..."
                  value={whereVal}
                  onChange={(e) => {
                    setWhereVal(e.target.value)
                    setPage(1)
                  }}
                  className="h-9 min-w-0 flex-1 rounded-[6px] border border-border-default bg-surface px-2.5 text-[12px] text-ink-primary outline-none focus:border-brand-teal"
                />
                {(rowSearch || whereCol || whereVal || sortCol) && (
                  <button
                    type="button"
                    title="Reset filter query"
                    onClick={() => {
                      setRowSearch('')
                      setWhereCol('')
                      setWhereOp('contains')
                      setWhereVal('')
                      setSortCol('')
                      setPage(1)
                    }}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-border-default bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          {rows.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-border-default p-6 text-center text-[12.5px] text-ink-muted">
              Belum ada data tersimpan pada filter ini. Unggah file CSV melalui
              menu <strong>Unggah Dokumen</strong> agar setiap barisnya otomatis
              masuk ke sini.
            </div>
          ) : queriedRows.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-border-default p-6 text-center text-[12.5px] text-ink-muted">
              Tidak ada baris data yang cocok dengan kriteria pencarian / filter
              kolom Anda.
            </div>
          ) : (
            <>
              <div className="max-h-96 overflow-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left text-[11.5px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-table-head font-bold text-ink-primary">
                      <th className="whitespace-nowrap px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleSort('__requirement_name')}
                          className="inline-flex items-center gap-1 font-bold hover:opacity-80 cursor-pointer"
                        >
                          <span>Kebutuhan Data</span>
                          {sortCol === '__requirement_name' && (
                            <span>{sortDir === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </button>
                      </th>
                      <th className="whitespace-nowrap px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleSort('__program_code')}
                          className="inline-flex items-center gap-1 font-bold hover:opacity-80 cursor-pointer"
                        >
                          <span>Prodi</span>
                          {sortCol === '__program_code' && (
                            <span>{sortDir === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </button>
                      </th>
                      <th className="whitespace-nowrap px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleSort('__cohort_year')}
                          className="inline-flex items-center gap-1 font-bold hover:opacity-80 cursor-pointer"
                        >
                          <span>Tahun / Angkatan</span>
                          {sortCol === '__cohort_year' && (
                            <span>{sortDir === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </button>
                      </th>
                      {sampleColumns.map((col) => (
                        <th key={col} className="whitespace-nowrap px-3 py-2">
                          <button
                            type="button"
                            onClick={() => toggleSort(col)}
                            className="inline-flex items-center gap-1 font-bold hover:opacity-80 cursor-pointer"
                          >
                            <span>{col.replace(/_/g, ' ')}</span>
                            {sortCol === col && (
                              <span>{sortDir === 'asc' ? '↑' : '↓'}</span>
                            )}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((r) => (
                      <tr
                        key={r.id}
                        className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                      >
                        <td
                          className="max-w-[200px] truncate px-3 py-2 font-medium text-ink-primary"
                          title={getRowRequirementName(r)}
                        >
                          {getRowRequirementName(r)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-semibold text-brand-teal">
                          {r.program_code || r.program_study_id?.slice(0, 8) || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                          {r.cohort_year || '—'}
                        </td>
                        {sampleColumns.map((col) => (
                          <td
                            key={col}
                            className="max-w-[220px] truncate px-3 py-2 text-ink-secondary"
                            title={String(r.data?.[col] ?? '')}
                          >
                            {r.data?.[col] !== undefined && r.data?.[col] !== ''
                              ? String(r.data[col])
                              : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-subtle">
                  <span className="tabular-nums">
                    Menampilkan {(safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, queriedRows.length)} dari{' '}
                    {queriedRows.length} baris
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      &lsaquo; Sebelumnya
                    </Button>
                    <span className="px-2 font-semibold text-ink-primary tabular-nums">
                      Hal {safePage} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Berikutnya &rsaquo;
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
