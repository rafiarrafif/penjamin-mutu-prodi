'use client'

import { useState, type FormEvent } from 'react'
import { ActionModal } from '@/components/shared/ActionModal'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { useToast } from '@/components/ui/toast'
import { useUploadRequirementColumnsMutation } from '@/features/documents/use-documents'
import { normalizeApiError } from '@/lib/adapters/payload'
import { ApiError } from '@/lib/api/errors'
import type { ColumnDataType } from '@/lib/api/schemas/document'
import {
  buildColumnsCsvFile,
  formatDelimiterLabel,
  isReservedMathWord,
  isValidMathSymbol,
  parseCsvFile,
  toValidColumnSymbol,
  type CsvDelimiter,
} from '@/lib/csv/csv-parser'

export interface RequirementColumnsModalProps {
  isOpen: boolean
  requirementId: string
  hasExistingColumns: boolean
  onClose: () => void
}

interface DraftColumnItem {
  originalName: string
  name: string
  data_type: ColumnDataType | ''
}

export default function RequirementColumnsModal({
  isOpen,
  requirementId,
  hasExistingColumns,
  onClose,
}: RequirementColumnsModalProps) {
  const { showToast } = useToast()
  const uploadMut = useUploadRequirementColumnsMutation(requirementId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [draftColumns, setDraftColumns] = useState<DraftColumnItem[]>([])
  const [delimiter, setDelimiter] = useState<CsvDelimiter | null>(null)

  async function parseWithDelimiter(
    file: File,
    explicitDelimiter?: CsvDelimiter,
  ) {
    try {
      const parsed = await parseCsvFile(file, explicitDelimiter)
      setDelimiter(parsed.delimiter)
      if (parsed.headers.length === 0) {
        setFileError('File CSV tidak memiliki baris header kolom.')
        return
      }
      const secondRow = parsed.rows[0] ?? []
      setDraftColumns(
        parsed.headers.map((name, idx) => {
          const rawType = (secondRow[idx] ?? '').trim().toLowerCase()
          const validType: ColumnDataType | '' =
            rawType === 'string' || rawType === 'number' || rawType === 'boolean'
              ? rawType
              : ''
          return {
            originalName: name,
            name: toValidColumnSymbol(name),
            data_type: validType,
          }
        }),
      )
    } catch {
      setFileError('Gagal membaca header dari file CSV.')
    }
  }

  async function handleFileSelect(file: File | null) {
    setSelectedFile(file)
    setFileError(null)
    setDraftColumns([])
    setDelimiter(null)
    if (!file) return
    await parseWithDelimiter(file)
  }

  function handleTypeChange(index: number, nextType: ColumnDataType | '') {
    setDraftColumns((prev) =>
      prev.map((col, idx) =>
        idx === index ? { ...col, data_type: nextType } : col,
      ),
    )
    setFileError(null)
  }

  function handleNameChange(index: number, nextName: string) {
    setDraftColumns((prev) =>
      prev.map((col, idx) =>
        idx === index ? { ...col, name: nextName } : col,
      ),
    )
    setFileError(null)
  }

  const allTypesSelected =
    draftColumns.length > 0 &&
    draftColumns.every(
      (c) =>
        isValidMathSymbol(c.name) &&
        (c.data_type === 'string' ||
          c.data_type === 'number' ||
          c.data_type === 'boolean'),
    )

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!selectedFile) {
      setFileError('Pilih file CSV template kolom terlebih dahulu.')
      return
    }
    if (!allTypesSelected) {
      setFileError(
        'Seluruh kolom wajib dipilih tipe datanya (string, number, atau boolean) sebelum dikirim.',
      )
      return
    }
    try {
      const normalizedColumns = draftColumns.map((c) => ({
        name: c.name,
        data_type: c.data_type as ColumnDataType,
      }))
      const normalizedCsvFile = buildColumnsCsvFile(
        normalizedColumns,
        selectedFile.name,
      )
      const res = await uploadMut.mutateAsync({
        file: normalizedCsvFile,
        mode: hasExistingColumns ? 'edit' : 'create',
        columns: normalizedColumns,
      })
      showToast({
        variant: 'success',
        title: res.message.title || 'Template kolom disimpan',
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        const normalized = normalizeApiError(err)
        setFileError(normalized.description)
        showToast({
          variant: 'error',
          title: normalized.title,
          description: normalized.description,
        })
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={uploadMut.isPending}
      onReset={() => {
        setSelectedFile(null)
        setFileError(null)
        setDraftColumns([])
      }}
      title={
        hasExistingColumns
          ? 'Ganti Template Kolom (CSV)'
          : 'Unggah Template Kolom (CSV)'
      }
      description="Nama kolom terbaca otomatis dari file CSV; pilih tipe data (string, number, boolean) untuk setiap kolom sebelum disimpan."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <FileDropzone
          file={selectedFile}
          onFileSelect={(f) => void handleFileSelect(f)}
          onClientError={(msg) => setFileError(msg)}
          error={fileError ?? undefined}
        />

        {draftColumns.length > 0 && (
          <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.03em] text-brand-teal">
                Konfigurasi Kolom &amp; Tipe Data ({draftColumns.length})
              </span>
              <div className="flex items-center gap-2">
                {delimiter && selectedFile && (
                  <div className="w-48">
                    <SearchableSelect
                      aria-label="Separator CSV"
                      value={delimiter}
                      onChange={(e) =>
                        void parseWithDelimiter(
                          selectedFile,
                          e.target.value as CsvDelimiter,
                        )
                      }
                      className="h-[30px] text-[11px]"
                      options={[
                        { value: ';', label: `Separator: ${formatDelimiterLabel(';')}` },
                        { value: ',', label: `Separator: ${formatDelimiterLabel(',')}` },
                        { value: '\t', label: `Separator: ${formatDelimiterLabel('\t')}` },
                        { value: '|', label: `Separator: ${formatDelimiterLabel('|')}` },
                      ]}
                    />
                  </div>
                )}
                {!allTypesSelected && (
                  <span className="text-[11px] font-semibold text-danger-text">
                    Lengkapi tipe data semua kolom
                  </span>
                )}
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-[6px] border border-[#C7E3F0] bg-surface">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="bg-table-head text-[11px] font-bold text-ink-primary">
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Nama Kolom (Simbol mathjs) *</th>
                    <th className="px-3 py-2">Tipe Data *</th>
                  </tr>
                </thead>
                <tbody>
                  {draftColumns.map((col, idx) => {
                    const validSym = isValidMathSymbol(col.name)
                    return (
                      <tr
                        key={`${col.originalName}-${idx}`}
                        className="border-b border-[#E9EFF4] last:border-b-0"
                      >
                        <td className="px-3 py-2 tabular-nums text-ink-muted">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label={`Nama simbol kolom ${idx + 1}`}
                            value={col.name}
                            disabled={uploadMut.isPending}
                            onChange={(e) =>
                              handleNameChange(idx, e.target.value)
                            }
                            className={`h-[32px] w-full rounded-[5px] border bg-surface px-2 font-mono text-[11.5px] font-semibold outline-none focus:border-brand-teal ${
                              validSym
                                ? 'border-border-default text-brand-deep'
                                : 'border-danger-text text-danger-text'
                            }`}
                          />
                          {col.originalName !== col.name && (
                            <div className="mt-0.5 text-[10px] text-ink-muted">
                              Asal CSV: {col.originalName}
                              {isReservedMathWord(col.originalName.trim()) &&
                                ' (otomatis diawali col_ karena kata tercadang mathjs)'}
                            </div>
                          )}
                          {!validSym && isReservedMathWord(col.name) && (
                            <div className="mt-0.5 text-[10px] font-semibold text-danger-text">
                              Nama "{col.name}" adalah kata tercadang/built-in mathjs. Gunakan nama lain (mis. col_{col.name}).
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <SearchableSelect
                            aria-label={`Tipe data untuk ${col.name}`}
                            placeholder="— Pilih tipe data —"
                            value={col.data_type}
                            disabled={uploadMut.isPending}
                            hasError={col.data_type === ''}
                            onChange={(e) =>
                              handleTypeChange(
                                idx,
                                e.target.value as ColumnDataType | '',
                              )
                            }
                            className="h-[32px] text-[11.5px]"
                            options={[
                              { value: 'string', label: 'string' },
                              { value: 'number', label: 'number' },
                              { value: 'boolean', label: 'boolean' },
                            ]}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-1 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={uploadMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            disabled={draftColumns.length > 0 && !allTypesSelected}
            isLoading={uploadMut.isPending}
            loadingText="Mengunggah..."
          >
            {hasExistingColumns ? 'Ganti Template' : 'Simpan Template'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
