'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, FileSpreadsheet, Trash2, Upload, XCircle } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import {
  requirementColumnsKey,
  saveLocalColumnTypes,
} from '@/features/documents/use-documents'
import { callMultipart } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import type {
  ColumnDataType,
  DataRequirement,
} from '@/lib/api/schemas/document'
import {
  buildColumnsCsvFile,
  isValidMathSymbol,
  parseCsvFile,
  toValidColumnSymbol,
} from '@/lib/csv/csv-parser'

export interface BulkTemplateUploadModalProps {
  isOpen: boolean
  requirements: DataRequirement[]
  onClose: () => void
}

interface ParsedTemplateEntry {
  id: string
  file: File
  requirementId: string
  columns: Array<{ name: string; data_type: ColumnDataType }>
  inferredCount: number
  parseError: string | null
  status: 'idle' | 'uploading' | 'success' | 'error'
  message?: string
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/\.csv$/i, '')
    .replace(/^\d+[\._-]\d+[\._-]?/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function guessRequirementId(
  fileName: string,
  requirements: DataRequirement[],
): string {
  const normFile = normalizeForMatch(fileName)
  if (!normFile) return ''
  const fileTokens = new Set(normFile.split(' ').filter((w) => w.length >= 2))

  let bestId = ''
  let bestScore = 0
  for (const req of requirements) {
    const normReq = normalizeForMatch(req.name)
    if (normReq === normFile) return req.id
    if (normReq.includes(normFile) || normFile.includes(normReq)) {
      const score = Math.min(normReq.length, normFile.length) + 10
      if (score > bestScore) {
        bestScore = score
        bestId = req.id
      }
      continue
    }
    const reqTokens = normReq.split(' ').filter((w) => w.length >= 2)
    let overlap = 0
    for (const t of reqTokens) {
      if (fileTokens.has(t)) overlap++
    }
    if (overlap >= 2 && overlap > bestScore) {
      bestScore = overlap
      bestId = req.id
    }
  }
  return bestId
}

export default function BulkTemplateUploadModal({
  isOpen,
  requirements,
  onClose,
}: BulkTemplateUploadModalProps) {
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [entries, setEntries] = useState<ParsedTemplateEntry[]>([])
  const [isUploading, setIsUploading] = useState(false)

  async function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return
    const parsedList: ParsedTemplateEntry[] = []

    for (const file of Array.from(files)) {
      const id = `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      try {
        const parsed = await parseCsvFile(file)
        if (parsed.headers.length === 0) {
          parsedList.push({
            id,
            file,
            requirementId: guessRequirementId(file.name, requirements),
            columns: [],
            inferredCount: 0,
            parseError: 'CSV tidak memiliki baris header kolom.',
            status: 'error',
            message: 'Header kosong',
          })
          continue
        }

        const secondRow = parsed.rows[0] ?? []
        let inferredCount = 0
        const columns = parsed.headers.map((rawName, idx) => {
          const rawType = (secondRow[idx] ?? '').trim().toLowerCase()
          let dataType: ColumnDataType = 'string'
          if (
            rawType === 'string' ||
            rawType === 'number' ||
            rawType === 'boolean'
          ) {
            dataType = rawType
          } else {
            inferredCount++
          }
          return {
            name: toValidColumnSymbol(rawName),
            data_type: dataType,
          }
        })

        const invalidCol = columns.find((c) => !isValidMathSymbol(c.name))
        parsedList.push({
          id,
          file,
          requirementId: guessRequirementId(file.name, requirements),
          columns,
          inferredCount,
          parseError: invalidCol
            ? `Nama kolom "${invalidCol.name}" tidak valid.`
            : null,
          status: invalidCol ? 'error' : 'idle',
          message: invalidCol
            ? `Nama kolom "${invalidCol.name}" tidak valid.`
            : undefined,
        })
      } catch {
        parsedList.push({
          id,
          file,
          requirementId: guessRequirementId(file.name, requirements),
          columns: [],
          inferredCount: 0,
          parseError: 'Gagal membaca file CSV.',
          status: 'error',
          message: 'Gagal membaca file CSV.',
        })
      }
    }

    setEntries((prev) => [...prev, ...parsedList])
  }

  function updateRequirement(entryId: string, requirementId: string) {
    setEntries((prev) =>
      prev.map((e) => (e.id === entryId ? { ...e, requirementId } : e)),
    )
  }

  function removeEntry(entryId: string) {
    setEntries((prev) => prev.filter((e) => e.id !== entryId))
  }

  const readyEntries = entries.filter(
    (e) =>
      !e.parseError &&
      e.columns.length > 0 &&
      Boolean(e.requirementId) &&
      e.status !== 'success',
  )

  async function handleUploadAll() {
    if (readyEntries.length === 0) return
    setIsUploading(true)
    let okCount = 0
    let failCount = 0

    for (const item of readyEntries) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === item.id ? { ...e, status: 'uploading', message: undefined } : e,
        ),
      )

      try {
        const csvFile = buildColumnsCsvFile(item.columns, item.file.name)
        const send = async (mode: 'create' | 'edit') => {
          const fd = new FormData()
          fd.append('operationType', mode === 'edit' ? 'UPDATE' : 'CREATE')
          fd.append('data_requirement_id', item.requirementId)
          fd.append('file', csvFile)
          const path =
            mode === 'edit'
              ? '/documents/requirements/columns/edit'
              : '/documents/requirements/columns/'
          return callMultipart(path, fd)
        }

        try {
          await send('create')
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            await send('edit')
          } else {
            throw err
          }
        }

        saveLocalColumnTypes(item.requirementId, item.columns)
        void queryClient.invalidateQueries({
          queryKey: requirementColumnsKey(item.requirementId),
        })

        okCount++
        setEntries((prev) =>
          prev.map((e) =>
            e.id === item.id
              ? {
                  ...e,
                  status: 'success',
                  message: `${item.columns.length} kolom tersimpan`,
                }
              : e,
          ),
        )
      } catch (err) {
        failCount++
        const msg =
          err instanceof ApiError
            ? err.description || err.title
            : err instanceof Error
              ? err.message
              : 'Gagal mengunggah template'
        setEntries((prev) =>
          prev.map((e) =>
            e.id === item.id ? { ...e, status: 'error', message: msg } : e,
          ),
        )
      }
    }

    setIsUploading(false)
    showToast({
      variant: failCount === 0 ? 'success' : okCount > 0 ? 'info' : 'error',
      title: `Upload Bulk Template Selesai (${okCount} berhasil, ${failCount} gagal)`,
      description:
        failCount === 0
          ? 'Semua template kolom CSV berhasil diterapkan.'
          : 'Periksa pesan error pada file yang gagal.',
    })
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isUploading}
      onReset={() => setEntries([])}
      title="Upload Bulk Template Kolom (Multi-CSV)"
      description="Pilih beberapa file CSV template sekaligus. Baris ke-1 dibaca sebagai nama kolom dan baris ke-2 sebagai tipe data (string / number / boolean)."
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-[8px] border border-dashed border-[#B7CFE0] bg-[#F7FBFD] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-bold text-ink-primary">
                Pilih Beberapa File CSV Template
              </div>
              <p className="mt-0.5 text-[11.5px] text-ink-muted">
                Format per file: baris 1 = nama kolom, baris 2 = tipe data
                (<code className="font-mono">string</code>,{' '}
                <code className="font-mono">number</code>,{' '}
                <code className="font-mono">boolean</code>). Pemisah koma/titik
                koma otomatis terdeteksi.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-brand-deep px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-brand-deep-hover">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pilih File CSV</span>
              <input
                type="file"
                multiple
                accept=".csv,text/csv"
                disabled={isUploading}
                className="hidden"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="flex max-h-[380px] flex-col gap-2.5 overflow-y-auto pr-1">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-[8px] border border-border-default bg-surface p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileSpreadsheet
                      className="h-4 w-4 shrink-0 text-brand-teal"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-bold text-ink-primary">
                        {entry.file.name}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {entry.columns.length} kolom terdeteksi
                        {entry.inferredCount > 0 &&
                          ` (${entry.inferredCount} kolom default ke string)`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {entry.status === 'success' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-bold text-[#157F4A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {entry.message || 'Tersimpan'}
                      </span>
                    )}
                    {entry.status === 'error' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger-text">
                        <XCircle className="h-3.5 w-3.5" />
                        {entry.message || 'Gagal'}
                      </span>
                    )}
                    {entry.status === 'uploading' && (
                      <span className="text-[11px] font-semibold text-brand-teal">
                        Mengunggah...
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => removeEntry(entry.id)}
                      aria-label="Hapus dari daftar"
                      className="rounded p-1 text-ink-muted hover:bg-surface-subtle hover:text-danger-text cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-center">
                  <div>
                    <SearchableSelect
                      aria-label={`Target kebutuhan data untuk ${entry.file.name}`}
                      placeholder="— Pilih Kebutuhan Data Target —"
                      value={entry.requirementId}
                      disabled={isUploading || entry.status === 'success'}
                      onChange={(e) =>
                        updateRequirement(entry.id, e.target.value)
                      }
                      options={requirements.map((r) => ({
                        value: r.id,
                        label: `${r.name} (${r.frequencyCode})`,
                      }))}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {entry.columns.slice(0, 6).map((c) => (
                      <span
                        key={c.name}
                        className="rounded border border-[#DCE7EF] bg-[#F8FBFD] px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                      >
                        {c.name}:{' '}
                        <strong className="text-brand-teal">
                          {c.data_type}
                        </strong>
                      </span>
                    ))}
                    {entry.columns.length > 6 && (
                      <span className="text-[10px] text-ink-muted">
                        +{entry.columns.length - 6} kolom lagi
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF3F7] pt-3">
          <span className="text-[11.5px] text-ink-muted">
            {readyEntries.length} dari {entries.length} file siap diunggah
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={onClose}
            >
              Tutup
            </Button>
            <Button
              type="button"
              variant="deep"
              isLoading={isUploading}
              loadingText="Mengunggah Template..."
              disabled={readyEntries.length === 0}
              onClick={() => void handleUploadAll()}
            >
              Unggah {readyEntries.length > 0 ? `${readyEntries.length} ` : ''}
              Template
            </Button>
          </div>
        </div>
      </div>
    </ActionModal>
  )
}
