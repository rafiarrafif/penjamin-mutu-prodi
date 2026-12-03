'use client'

import { useRef, useState, type DragEvent } from 'react'
import { FileUp, X } from 'lucide-react'
import { formatFileSize } from '@/lib/api/download'
import { MAX_FILE_SIZE_BYTES } from '@/lib/api/schemas/submission'
import { cn } from '@/lib/utils'

export interface FileDropzoneProps {
  file: File | null
  onFileSelect: (file: File | null) => void
  disabled?: boolean
  error?: string
  onClientError?: (message: string | null) => void
}

export function FileDropzone({
  file,
  onFileSelect,
  disabled = false,
  error,
  onClientError,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [sizeError, setSizeError] = useState<string | null>(null)

  function handleCandidate(candidate: File | null) {
    if (!candidate) {
      setSizeError(null)
      onClientError?.(null)
      onFileSelect(null)
      return
    }
    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      const msg = `Ukuran file "${candidate.name}" (${formatFileSize(candidate.size)}) melebihi batas maksimum 10 MB (10.485.760 byte).`
      setSizeError(msg)
      onClientError?.(msg)
      onFileSelect(null)
      return
    }
    setSizeError(null)
    onClientError?.(null)
    onFileSelect(candidate)
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return
    const dropped = e.dataTransfer.files?.[0] ?? null
    handleCandidate(dropped)
  }

  const displayedError = sizeError || error

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Pilih atau seret file dokumen"
        onClick={() => {
          if (!disabled) inputRef.current?.click()
        }}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center rounded-[8px] border-2 border-dashed px-4 py-6 text-center transition-colors',
          disabled
            ? 'cursor-not-allowed border-border-default bg-surface-readonly opacity-60'
            : isDragging
              ? 'cursor-pointer border-brand-teal bg-surface-tinted'
              : 'cursor-pointer border-border-strong bg-[#FAFDFE] hover:border-brand-teal hover:bg-surface-tinted/60',
          displayedError && 'border-danger-text bg-danger-soft/40',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          disabled={disabled}
          className="sr-only"
          aria-label="Unggah berkas"
          onChange={(e) => {
            const chosen = e.target.files?.[0] ?? null
            handleCandidate(chosen)
            e.target.value = ''
          }}
        />
        <FileUp
          className="mb-2 h-7 w-7 text-brand-deep"
          aria-hidden="true"
        />
        <p className="m-0 text-[13px] font-semibold text-ink-primary">
          Klik untuk memilih berkas atau seret ke sini
        </p>
        <p className="mt-1 text-[11.5px] text-ink-muted">
          Batas ukuran maksimum: 10 MB (10.485.760 byte). Jenis ekstensi
          divalidasi oleh server saat unggah.
        </p>
      </div>

      {file && (
        <div className="flex items-center justify-between gap-3 rounded-[6px] border border-border-default bg-surface-tinted px-3 py-2">
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-semibold text-ink-primary">
              {file.name}
            </div>
            <div className="text-[11px] text-ink-muted">
              {formatFileSize(file.size)}
            </div>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={() => handleCandidate(null)}
              aria-label="Hapus berkas terpilih"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-surface hover:text-ink-primary cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {displayedError && (
        <p
          role="alert"
          className="flex items-start gap-1 text-[11.5px] font-medium text-danger-text"
        >
          <span aria-hidden="true" className="font-bold">
            !
          </span>
          <span>{displayedError}</span>
        </p>
      )}
    </div>
  )
}
