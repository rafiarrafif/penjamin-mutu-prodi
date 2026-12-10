const SAFE_PREVIEW_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
])

const BASE64_CHUNK_CHARS = 65_536 // Kelipatan 4 karakter untuk atob bertahap

export function base64ToBlob(
  base64Input: string,
  mimeType = 'application/octet-stream',
): Blob {
  const stripped = base64Input
    .replace(/^data:[^;]+;base64,/i, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const padLen = stripped.length % 4
  const cleaned = padLen === 0 ? stripped : stripped + '='.repeat(4 - padLen)
  const byteArrays: BlobPart[] = []

  for (let offset = 0; offset < cleaned.length; offset += BASE64_CHUNK_CHARS) {
    const chunk = cleaned.slice(offset, offset + BASE64_CHUNK_CHARS)
    const binary = atob(chunk)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    byteArrays.push(bytes)
  }

  return new Blob(byteArrays, {
    type: mimeType || 'application/octet-stream',
  })
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename || 'dokumen-simutu'
    anchor.rel = 'noopener noreferrer'
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }
}

export function isSafePreviewMimeType(
  contentType?: string | null,
  fileType?: string | null,
): boolean {
  const normalizedMime = (contentType || '').split(';')[0].trim().toLowerCase()
  if (normalizedMime === 'image/svg+xml' || normalizedMime === 'text/html') {
    return false
  }
  if (SAFE_PREVIEW_MIME_TYPES.has(normalizedMime)) {
    return true
  }
  const ext = (fileType || '').trim().toLowerCase()
  return ext === 'pdf' || ext === 'png' || ext === 'jpg' || ext === 'jpeg'
}

export function resolvePreviewMimeType(
  contentType?: string | null,
  fileType?: string | null,
): string {
  const normalizedMime = (contentType || '').split(';')[0].trim().toLowerCase()
  if (SAFE_PREVIEW_MIME_TYPES.has(normalizedMime)) return normalizedMime

  const ext = (fileType || '').trim().toLowerCase()
  if (ext === 'pdf') return 'application/pdf'
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'gif') return 'image/gif'
  return normalizedMime || 'application/octet-stream'
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function exportCsvRows(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines = [
    headers.map((h) => escapeCsvCell(String(h))).join(','),
    ...rows.map((row) =>
      row
        .map((cell) =>
          escapeCsvCell(
            cell === null || cell === undefined ? '' : String(cell),
          ),
        )
        .join(','),
    ),
  ]
  const csvWithBom = `\uFEFF${lines.join('\r\n')}`
  const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' })
  triggerBlobDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`)
}

export function formatFileSize(bytes?: number | null): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    return '-'
  }
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(2)} MB`
}
