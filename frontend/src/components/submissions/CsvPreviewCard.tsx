'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Calculator, CheckCircle2, Download, FileSpreadsheet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useRequirementColumnsQuery } from '@/features/documents/use-documents'
import { useScoringMethodsQuery } from '@/features/scoring/use-scoring'
import { getRequirementColumnName } from '@/lib/api/schemas/document'
import {
  analyzeCsvConversionNeeds,
  formatDelimiterLabel,
  normalizeSubmissionCsvFile,
  parseCsvFile,
  validateCsvColumns,
  type CsvDelimiter,
  type ParsedCsvResult,
} from '@/lib/csv/csv-parser'
import { triggerBlobDownload } from '@/lib/api/download'
import { evaluateScoringFormula } from '@/lib/scoring/formula-engine'
import {
  formatScoringTarget,
  getSavedTargetUnit,
} from '@/lib/scoring/target-unit'

export interface CsvPreviewCardProps {
  file: File
  requirementId: string
}

export default function CsvPreviewCard({
  file,
  requirementId,
}: CsvPreviewCardProps) {
  const [parsed, setParsed] = useState<ParsedCsvResult | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)
  const [manualDelimiter, setManualDelimiter] = useState<
    CsvDelimiter | undefined
  >(undefined)

  const columnsQuery = useRequirementColumnsQuery(requirementId)
  const methodsQuery = useScoringMethodsQuery(requirementId || undefined)

  useEffect(() => {
    setManualDelimiter(undefined)
  }, [file])

  useEffect(() => {
    let active = true
    setParseError(null)
    void parseCsvFile(file, manualDelimiter)
      .then((res) => {
        if (active) setParsed(res)
      })
      .catch(() => {
        if (active) setParseError('Gagal mem-parsing isi file CSV.')
      })
    return () => {
      active = false
    }
  }, [file, manualDelimiter])

  const expectedColumnNames = useMemo(
    () => (columnsQuery.data ?? []).map(getRequirementColumnName),
    [columnsQuery.data],
  )

  const validation = useMemo(() => {
    if (!parsed) return null
    return validateCsvColumns(parsed.headers, expectedColumnNames)
  }, [parsed, expectedColumnNames])

  const conversionInfo = useMemo(() => {
    if (!parsed) return null
    return analyzeCsvConversionNeeds(parsed, expectedColumnNames)
  }, [parsed, expectedColumnNames])

  async function handleDownloadNormalized() {
    const normalized = await normalizeSubmissionCsvFile(
      file,
      expectedColumnNames,
      manualDelimiter ?? undefined,
    )
    triggerBlobDownload(normalized, `normalized-${normalized.name}`)
  }

  const scorePreviews = useMemo(() => {
    if (!parsed || !requirementId) return []
    const methods = (methodsQuery.data ?? []).filter(
      (m) => m.data_requirements_objective === requirementId,
    )
    return methods.map((m) => ({
      id: m.id,
      name: m.name,
      formula: m.formula,
      successRate: m.success_rate ?? null,
      targetUnit:
        m.target_unit ??
        getSavedTargetUnit(
          m.id,
          `${m.data_requirements_objective || requirementId}::${m.name}`,
        ),
      result: evaluateScoringFormula(m.formula, parsed.columnData),
    }))
  }, [parsed, requirementId, methodsQuery.data])

  if (parseError) {
    return (
      <div className="rounded-[8px] border border-[#F3C6C6] bg-[#FFF5F5] px-4 py-3 text-[12px] text-danger-text">
        {parseError}
      </div>
    )
  }

  if (!parsed) {
    return (
      <div className="h-[110px] animate-pulse rounded-[8px] border border-border-default bg-surface-subtle" />
    )
  }

  const previewRows = parsed.rows.slice(0, 5)

  return (
    <Card padding="lg" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-1.5">
            <FileSpreadsheet className="h-4 w-4 text-brand-teal" />
            <span>Preview &amp; Validasi Data CSV</span>
          </CardTitle>
          <CardDescription className="mt-0.5">
            Terbaca {parsed.headers.length} kolom dan {parsed.totalRows} baris
            data dari <strong>{file.name}</strong>.
          </CardDescription>
        </div>
        <div className="w-48">
          <SearchableSelect
            aria-label="Separator CSV submission"
            value={parsed.delimiter}
            onChange={(e) => setManualDelimiter(e.target.value as CsvDelimiter)}
            className="h-[32px] text-[11px]"
            options={[
              { value: ';', label: `Separator: ${formatDelimiterLabel(';')}` },
              { value: ',', label: `Separator: ${formatDelimiterLabel(',')}` },
              { value: '\t', label: `Separator: ${formatDelimiterLabel('\t')}` },
              { value: '|', label: `Separator: ${formatDelimiterLabel('|')}` },
            ]}
          />
        </div>
      </div>

      {conversionInfo?.needsConversion && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#BEE0F0] bg-[#EEF8FD] px-3 py-2 text-[11.5px] text-[#0E5A7A]">
          <div>
            <strong>Auto-Convert Aktif:</strong>{' '}
            {conversionInfo.needsDelimiterConversion && (
              <span>
                Pemisah{' '}
                <strong>
                  {formatDelimiterLabel(conversionInfo.detectedDelimiter)}
                </strong>{' '}
                akan dikonversi ke <strong>Koma (,)</strong>
                {conversionInfo.headerRenames.length > 0 ? ' · ' : '.'}
              </span>
            )}
            {conversionInfo.headerRenames.length > 0 && (
              <span>
                {conversionInfo.headerRenames.length} header akan disesuaikan ke
                format template (mis.{' '}
                <code>{conversionInfo.headerRenames[0].from}</code> &rarr;{' '}
                <code>{conversionInfo.headerRenames[0].to}</code>).
              </span>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleDownloadNormalized()}
          >
            <Download className="mr-1 h-3 w-3" />
            Unduh CSV Terkonversi
          </Button>
        </div>
      )}

      {validation && expectedColumnNames.length > 0 && (
        <div
          className={`rounded-[6px] border px-3 py-2 text-[12px] ${
            validation.isValid
              ? 'border-[#C4E6D3] bg-[#F2FBF6] text-[#157F4A]'
              : 'border-[#F3D7A4] bg-[#FFF9EB] text-[#9A6700]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {validation.isValid ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>
              {validation.isValid
                ? `Seluruh ${validation.matched.length} kolom template cocok.`
                : `Kolom template belum lengkap — kurang: ${validation.missing.join(', ')}`}
            </span>
          </div>
          {validation.extra.length > 0 && (
            <div className="mt-1 text-[11px] text-ink-muted">
              Kolom tambahan di CSV: {validation.extra.join(', ')}
            </div>
          )}
        </div>
      )}

      {parsed.headers.length > 0 && (
        <div className="overflow-x-auto rounded-[8px] border border-border-default">
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="bg-table-head font-bold text-ink-primary">
                {parsed.headers.map((h, i) => (
                  <th key={`${h}-${i}`} className="px-3 py-2 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={parsed.headers.length}
                    className="px-3 py-3 text-center text-ink-muted"
                  >
                    File CSV hanya berisi header (belum ada baris data).
                  </td>
                </tr>
              ) : (
                previewRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b border-[#E9EFF4] last:border-b-0"
                  >
                    {parsed.headers.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-1.5 text-ink-secondary whitespace-nowrap"
                      >
                        {row[cIdx] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {parsed.totalRows > 5 && (
            <div className="border-t border-border-default bg-surface-subtle px-3 py-1.5 text-[11px] text-ink-muted">
              Menampilkan 5 dari {parsed.totalRows} baris.
            </div>
          )}
        </div>
      )}

      {scorePreviews.length > 0 && (
        <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.03em] text-brand-teal">
            <Calculator className="h-3.5 w-3.5" />
            <span>Estimasi Kalkulasi Skor (mathjs) dari CSV</span>
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {scorePreviews.map((sp) => (
              <div
                key={sp.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#DCE7EF] bg-surface px-3 py-2 text-[12px]"
              >
                <div>
                  <div className="font-bold text-ink-primary">{sp.name}</div>
                  <code className="font-mono text-[10.5px] text-ink-muted">
                    {sp.formula}
                  </code>
                </div>
                <div className="text-right">
                  <span className="font-mono text-[13px] font-extrabold text-brand-deep">
                    {sp.result.ok ? String(sp.result.value) : sp.result.error}
                  </span>
                  {sp.successRate !== null && sp.successRate !== undefined && (
                    <div className="text-[10.5px] text-ink-muted">
                      Target: {formatScoringTarget(sp.successRate, sp.targetUnit)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
