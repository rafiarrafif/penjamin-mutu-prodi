'use client'

import { useMemo, useState } from 'react'
import { Calculator, Database, Filter, Sparkles } from 'lucide-react'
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

  const rowsQuery = useMiniworldRowsQuery({
    ...(table ? { miniworld_table: table } : {}),
    ...(programId ? { program_study_id: programId } : {}),
    ...(periodId ? { period_id: periodId } : {}),
    ...(cohortYear ? { cohort_year: cohortYear } : {}),
    ...(reqId ? { data_requirement_id: reqId } : {}),
  })
  const calcViewMut = useCalculateMiniworldViewMutation()

  const rows = useMemo(() => rowsQuery.data ?? [], [rowsQuery.data])
  const availableCohortYears = useMemo(() => {
    const set = new Set<string>()
    for (const r of rows) {
      if (r.cohort_year) set.add(r.cohort_year)
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [rows])

  const sampleColumns = useMemo(() => {
    const cols = new Set<string>()
    for (const r of rows.slice(0, 10)) {
      for (const k of Object.keys(r.data ?? {})) cols.add(k)
    }
    return Array.from(cols)
  }, [rows])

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
              Setiap baris data CSV yang diunggah otomatis tersimpan rapi di
              sini. Saring berdasarkan program studi, periode, atau tahun
              angkatan untuk menghitung capaian indikator AMI.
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
            <CardTitle className="text-[14px]">
              Pratinjau Baris Data Tersimpan ({rows.length} baris)
            </CardTitle>
            <span className="text-[11.5px] text-ink-muted">
              Menampilkan hingga 50 baris terbaru dalam format tabel
            </span>
          </div>
          {rows.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-border-default p-6 text-center text-[12.5px] text-ink-muted">
              Belum ada data tersimpan pada filter ini. Unggah file CSV melalui
              menu <strong>Unggah Dokumen</strong> agar setiap barisnya otomatis
              masuk ke sini.
            </div>
          ) : (
            <div className="max-h-80 overflow-auto rounded-[8px] border border-border-default">
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead>
                  <tr className="bg-table-head font-bold text-ink-primary">
                    <th className="whitespace-nowrap px-3 py-2">Prodi</th>
                    <th className="whitespace-nowrap px-3 py-2">Tahun / Angkatan</th>
                    {sampleColumns.slice(0, 8).map((col) => (
                      <th key={col} className="whitespace-nowrap px-3 py-2">
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                    >
                      <td className="whitespace-nowrap px-3 py-2 font-semibold text-brand-teal">
                        {r.program_code || r.program_study_id?.slice(0, 8) || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                        {r.cohort_year || '—'}
                      </td>
                      {sampleColumns.slice(0, 8).map((col) => (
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
          )}
        </CardContent>
      </Card>
    </div>
  )
}
