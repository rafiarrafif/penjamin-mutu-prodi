'use client'

import { useMemo, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { parseCsvText, readFileAsText } from '@/lib/csv/csv-parser'
import { triggerBlobDownload } from '@/lib/api/download'

export interface BulkImportRowResult {
  row: number
  label: string
  ok: boolean
  message: string
}

export interface BulkImportModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description: string
  templateFilename: string
  templateCsv: string
  expectedColumnsHelp: string
  presetActions?: Array<{ label: string; csv: string }>
  onImportRow: (
    rowObj: Record<string, string>,
    rowIndex: number,
  ) => Promise<{ label: string; message?: string }>
  onComplete?: (successCount: number) => void
}

export function BulkImportModal({
  isOpen,
  onClose,
  title,
  description,
  templateFilename,
  templateCsv,
  expectedColumnsHelp,
  presetActions,
  onImportRow,
  onComplete,
}: BulkImportModalProps) {
  const [rawText, setRawText] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const [results, setResults] = useState<BulkImportRowResult[] | null>(null)

  const parsedPreview = useMemo(() => {
    if (!rawText.trim()) return null
    const parsed = parseCsvText(rawText)
    const rowObjects = parsed.rows.map((cells) => {
      const obj: Record<string, string> = {}
      parsed.headers.forEach((h, idx) => {
        obj[h.trim().toLowerCase()] = (cells[idx] ?? '').trim()
      })
      return obj
    })
    return { headers: parsed.headers, rows: rowObjects }
  }, [rawText])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await readFileAsText(file)
    setRawText(text)
    setResults(null)
  }

  function handleDownloadTemplate() {
    const blob = new Blob([templateCsv], { type: 'text/csv;charset=utf-8' })
    triggerBlobDownload(blob, templateFilename)
  }

  async function handleRunImport() {
    if (!parsedPreview || parsedPreview.rows.length === 0 || isRunning) return
    setIsRunning(true)
    setResults(null)
    const nextResults: BulkImportRowResult[] = []
    let successCount = 0

    for (let i = 0; i < parsedPreview.rows.length; i++) {
      const rowObj = parsedPreview.rows[i]
      try {
        const res = await onImportRow(rowObj, i)
        successCount++
        nextResults.push({
          row: i + 1,
          label: res.label,
          ok: true,
          message: res.message || 'Berhasil disimpan',
        })
      } catch (err) {
        nextResults.push({
          row: i + 1,
          label:
            Object.values(rowObj).find(Boolean) || `Baris ${i + 1}`,
          ok: false,
          message:
            err instanceof Error ? err.message : 'Gagal menyimpan baris ini',
        })
      }
    }

    setResults(nextResults)
    setIsRunning(false)
    if (successCount > 0) {
      onComplete?.(successCount)
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isRunning}
      onReset={() => {
        setRawText('')
        setResults(null)
      }}
      title={title}
      description={description}
    >
      <div className="flex flex-col gap-3.5 text-[12.5px]">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3">
          <div className="text-[11.5px] text-ink-secondary">
            <strong>Format Kolom:</strong>{' '}
            <code className="font-mono text-[11px]">{expectedColumnsHelp}</code>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {presetActions?.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setRawText(preset.csv)
                  setResults(null)
                }}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleDownloadTemplate}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Unduh Template CSV
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-border-default bg-surface px-3 py-1.5 text-[12px] font-semibold text-ink-primary hover:border-brand-teal">
            <Upload className="h-3.5 w-3.5 text-brand-teal" />
            <span>Pilih File CSV / TSV</span>
            <input
              type="file"
              accept=".csv,.tsv,.txt,text/csv"
              className="sr-only"
              onChange={(e) => void handleFileChange(e)}
            />
          </label>
          <span className="text-[11.5px] text-ink-muted">
            atau tempel isi CSV langsung di bawah ini:
          </span>
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value)
            setResults(null)
          }}
          placeholder={templateCsv}
          className="w-full rounded-[8px] border border-border-default bg-surface p-3 font-mono text-[11.5px] text-ink-primary outline-none focus:border-brand-teal"
        />

        {parsedPreview && parsedPreview.rows.length > 0 && (
          <div className="rounded-[6px] border border-[#C4E6D3] bg-[#F2FBF6] px-3 py-2 text-[11.5px] text-[#157F4A]">
            Terbaca <strong>{parsedPreview.rows.length}</strong> baris data
            dengan {parsedPreview.headers.length} kolom (
            {parsedPreview.headers.join(', ')}).
          </div>
        )}

        {results && (
          <div className="max-h-44 overflow-y-auto rounded-[8px] border border-border-default bg-surface p-2.5 text-[11.5px]">
            <div className="mb-1.5 font-bold text-ink-primary">
              Hasil Impor ({results.filter((r) => r.ok).length}/{results.length}{' '}
              berhasil)
            </div>
            <div className="space-y-1">
              {results.map((r) => (
                <div
                  key={`${r.row}-${r.label}`}
                  className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${
                    r.ok
                      ? 'bg-[#F2FBF6] text-[#157F4A]'
                      : 'bg-[#FFF5F5] text-danger-text'
                  }`}
                >
                  <span className="truncate font-semibold">
                    #{r.row} · {r.label}
                  </span>
                  <span className="shrink-0">{r.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-border-default pt-3">
          <Button
            type="button"
            variant="ghost"
            disabled={isRunning}
            onClick={onClose}
          >
            Tutup
          </Button>
          <Button
            type="button"
            variant="action"
            disabled={!parsedPreview || parsedPreview.rows.length === 0}
            isLoading={isRunning}
            loadingText="Mengimpor..."
            onClick={() => void handleRunImport()}
          >
            Impor {parsedPreview?.rows.length ?? 0} Baris
          </Button>
        </div>
      </div>
    </ActionModal>
  )
}
