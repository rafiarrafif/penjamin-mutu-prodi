'use client'

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, FileSpreadsheet, Search } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useDownloadEntryMutation } from '@/features/entries/use-entries'
import { useSubmissionDetailQuery } from '@/features/submissions/use-submissions'
import { base64ToBlob, formatFileSize, triggerBlobDownload } from '@/lib/api/download'
import { ApiError } from '@/lib/api/errors'
import { parseCsvFile, type ParsedCsvResult } from '@/lib/csv/csv-parser'

export interface SubmissionDataModalProps {
  isOpen: boolean
  submissionId: string
  methodName?: string
  requirementName?: string
  periodLabel?: string
  resultValue?: string | null
  onClose: () => void
}

export default function SubmissionDataModal({
  isOpen,
  submissionId,
  methodName,
  requirementName,
  periodLabel,
  resultValue,
  onClose,
}: SubmissionDataModalProps) {
  const detailQuery = useSubmissionDetailQuery(isOpen ? submissionId : '')
  const downloadMut = useDownloadEntryMutation()

  const [parsedCsv, setParsedCsv] = useState<ParsedCsvResult | null>(null)
  const [rawBlob, setRawBlob] = useState<{
    blob: Blob
    fileName: string
  } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const submission = detailQuery.data
  const entry = submission?.entry

  useEffect(() => {
    if (!isOpen) {
      setParsedCsv(null)
      setRawBlob(null)
      setLoadError(null)
      setSearchQuery('')
      return
    }
  }, [isOpen, submissionId])

  useEffect(() => {
    if (!isOpen || !entry?.id) return
    let active = true
    setIsLoadingFile(true)
    setLoadError(null)
    setParsedCsv(null)
    setRawBlob(null)

    void downloadMut
      .mutateAsync(entry.id)
      .then(async (payload) => {
        if (!active) return
        const fileName = payload.file_name || entry.file_name
        const contentType = payload.content_type || 'application/octet-stream'
        const blob = base64ToBlob(payload.file_data_base64, contentType)
        setRawBlob({ blob, fileName })

        const isCsv =
          fileName.toLowerCase().endsWith('.csv') ||
          entry.file_type.toLowerCase() === 'csv' ||
          contentType.toLowerCase().includes('csv')

        if (isCsv) {
          const csvFile = new File([blob], fileName, { type: 'text/csv' })
          const parsed = await parseCsvFile(csvFile)
          if (active) setParsedCsv(parsed)
        }
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError) {
          setLoadError(
            err.status === 403
              ? 'Berkas ini bersifat rahasia dan tidak dapat dibuka oleh akun Anda.'
              : err.description,
          )
        } else {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat isi berkas submission.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoadingFile(false)
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, entry?.id])

  const filteredRows = useMemo(() => {
    if (!parsedCsv) return []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return parsedCsv.rows
    return parsedCsv.rows.filter((row) =>
      row.some((cell) => cell.toLowerCase().includes(q)),
    )
  }, [parsedCsv, searchQuery])

  const displayedRows = filteredRows.slice(0, 300)

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={requirementName || 'Isi Data Submission'}
      description={[
        periodLabel ? `Periode: ${periodLabel}` : null,
        methodName ? `Metode: ${methodName}` : null,
        resultValue !== null && resultValue !== undefined
          ? `Hasil Skor: ${resultValue}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')}
    >
      <div className="flex flex-col gap-3.5">
        {entry && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-border-default bg-surface-subtle px-3.5 py-2.5 text-[12px]">
            <div className="flex items-center gap-2 min-w-0">
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-brand-teal" />
              <span className="truncate font-semibold text-ink-primary">
                {entry.file_name}
              </span>
              <span className="text-ink-muted">
                ({formatFileSize(entry.file_size_bytes)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {rawBlob && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    triggerBlobDownload(rawBlob.blob, rawBlob.fileName)
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh</span>
                </Button>
              )}
              <Link to={`/submissions/${submissionId}`}>
                <Button size="sm" variant="ghost">
                  <span>Detail</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        )}

        {detailQuery.isLoading || isLoadingFile ? (
          <div className="rounded-[8px] border border-border-default bg-surface-subtle px-4 py-8 text-center text-[12.5px] text-ink-muted">
            Memuat isi data submission...
          </div>
        ) : loadError ? (
          <DangerBanner title="Tidak dapat menampilkan isi berkas">
            {loadError}
          </DangerBanner>
        ) : parsedCsv ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari isi data (misal: angkatan, prodi, NIM, nilai)..."
                  className="h-[36px] w-full rounded-[6px] border border-border-default bg-surface pr-3 pl-8 text-[12.5px] text-ink-primary outline-none focus:border-brand-teal"
                />
              </div>
              <span className="text-[11.5px] font-semibold text-ink-muted tabular-nums">
                {filteredRows.length} dari {parsedCsv.rows.length} baris
                {filteredRows.length > 300 ? ' (ditampilkan 300 pertama)' : ''}
              </span>
            </div>

            {parsedCsv.headers.length === 0 ? (
              <div className="rounded-[8px] border border-border-default bg-surface-subtle px-4 py-6 text-center text-[12.5px] text-ink-muted">
                Berkas CSV kosong atau tidak memiliki header.
              </div>
            ) : (
              <div className="max-h-[420px] overflow-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead className="sticky top-0 z-10 bg-table-head">
                    <tr className="border-b border-border-default text-[11px] font-bold text-ink-primary">
                      <th className="px-3 py-2 text-ink-subtle">#</th>
                      {parsedCsv.headers.map((h, i) => (
                        <th key={`${h}-${i}`} className="px-3 py-2 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {displayedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={parsedCsv.headers.length + 1}
                          className="px-3 py-6 text-center text-ink-muted"
                        >
                          Tidak ada baris yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      displayedRows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-3 py-2 text-ink-subtle tabular-nums">
                            {rIdx + 1}
                          </td>
                          {parsedCsv.headers.map((_, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3 py-2 text-ink-secondary whitespace-nowrap"
                            >
                              {row[cIdx] ?? '—'}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : entry ? (
          <div className="rounded-[8px] border border-border-default bg-surface-subtle px-4 py-6 text-center text-[12.5px] text-ink-secondary">
            Berkas bertipe <strong>{entry.file_type.toUpperCase()}</strong> bukan
            CSV tabel. Gunakan tombol <strong>Unduh</strong> atau{' '}
            <strong>Detail</strong> di atas untuk melihat isinya.
          </div>
        ) : (
          <div className="rounded-[8px] border border-border-default bg-surface-subtle px-4 py-6 text-center text-[12.5px] text-ink-muted">
            Submission ini belum memiliki berkas lampiran.
          </div>
        )}
      </div>
    </ActionModal>
  )
}
