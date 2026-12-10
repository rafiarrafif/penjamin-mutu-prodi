'use client'

import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { DangerBanner, InfoBanner, SuccessBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useCreateAccountMutation } from '@/features/accounts/use-accounts'
import { triggerBlobDownload } from '@/lib/api/download'
import { ApiError } from '@/lib/api/errors'
import {
  CreateAccountFormSchema,
  type CreateAccountFormValues,
} from '@/lib/api/schemas/account'
import { parseCsvFile } from '@/lib/csv/csv-parser'

const TEMPLATE_HEADERS = [
  'fullname',
  'nip',
  'email',
  'role',
  'sex',
  'phone_no',
  'address',
] as const

const REQUIRED_HEADERS = ['fullname', 'email', 'role', 'sex'] as const

const TEMPLATE_CSV_CONTENT = [
  TEMPLATE_HEADERS.join(','),
  'Dr. Budi Santoso,198801012015041001,budi.santoso@staff.uns.ac.id,lecturer,male,081234567890,Surakarta',
  'Siti Aminah,199002022018032001,siti.aminah@staff.uns.ac.id,verificator,female,081298765432,Surakarta',
].join('\n')

interface ParsedAccountRow {
  rowNumber: number
  raw: Record<string, string>
  valid: boolean
  parsed?: CreateAccountFormValues
  error?: string
  submitStatus?: 'success' | 'error'
  submitMessage?: string
}

export interface BulkCreateAccountsModalProps {
  isOpen: boolean
  onClose: () => void
  onCompleted?: (createdEmails: string[]) => void
}

export default function BulkCreateAccountsModal({
  isOpen,
  onClose,
  onCompleted,
}: BulkCreateAccountsModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateAccountMutation()

  const [fileName, setFileName] = useState('')
  const [headerError, setHeaderError] = useState<string | null>(null)
  const [rows, setRows] = useState<ParsedAccountRow[]>([])
  const [isImporting, setIsImporting] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [summary, setSummary] = useState<{ ok: number; fail: number } | null>(null)

  function resetState() {
    setFileName('')
    setHeaderError(null)
    setRows([])
    setIsImporting(false)
    setProgress(null)
    setSummary(null)
  }

  function handleDownloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV_CONTENT], {
      type: 'text/csv;charset=utf-8;',
    })
    triggerBlobDownload(blob, 'template_buat_akun.csv')
    showToast({
      variant: 'info',
      title: 'Template CSV diunduh',
      description: 'Isi data akun sesuai kolom template tanpa mengubah nama header.',
    })
  }

  async function handleFileChange(file: File | null) {
    if (!file) return
    setFileName(file.name)
    setHeaderError(null)
    setRows([])
    setSummary(null)

    try {
      const parsed = await parseCsvFile(file)
      const normalizedHeaders = parsed.headers.map((h) => h.trim().toLowerCase())

      if (normalizedHeaders.length === 0) {
        setHeaderError('File CSV kosong atau tidak memiliki baris header.')
        return
      }

      const missing = REQUIRED_HEADERS.filter(
        (req) => !normalizedHeaders.includes(req),
      )
      const allowedSet = new Set<string>(TEMPLATE_HEADERS)
      const unknown = normalizedHeaders.filter((h) => h && !allowedSet.has(h))

      if (missing.length > 0 || unknown.length > 0) {
        const parts: string[] = []
        if (missing.length > 0) {
          parts.push(`Kolom wajib belum ada: ${missing.join(', ')}`)
        }
        if (unknown.length > 0) {
          parts.push(`Kolom tidak sesuai template: ${unknown.join(', ')}`)
        }
        setHeaderError(
          `${parts.join('. ')}. Gunakan header: ${TEMPLATE_HEADERS.join(', ')}.`,
        )
        return
      }

      const nextRows: ParsedAccountRow[] = parsed.rows.map((cells, idx) => {
        const raw: Record<string, string> = {}
        normalizedHeaders.forEach((h, cIdx) => {
          raw[h] = (cells[cIdx] ?? '').trim()
        })

        const candidate = {
          fullname: raw.fullname ?? '',
          nip: raw.nip ?? '',
          email: raw.email ?? '',
          role: (raw.role ?? '').toLowerCase(),
          sex: (raw.sex ?? '').toLowerCase(),
          phone_no: raw.phone_no ?? '',
          address: raw.address ?? '',
        }

        const result = CreateAccountFormSchema.safeParse(candidate)
        if (!result.success) {
          const msg = result.error.issues
            .map((iss) => `${iss.path.join('.') || 'field'}: ${iss.message}`)
            .join('; ')
          return {
            rowNumber: idx + 2,
            raw,
            valid: false,
            error: msg,
          }
        }

        return {
          rowNumber: idx + 2,
          raw,
          valid: true,
          parsed: result.data,
        }
      })

      setRows(nextRows)
    } catch {
      setHeaderError('Gagal membaca file CSV. Pastikan format file valid.')
    }
  }

  const validRows = rows.filter((r) => r.valid && r.parsed)
  const invalidCount = rows.length - validRows.length

  async function handleBulkCreate() {
    if (validRows.length === 0 || isImporting || headerError) return
    setIsImporting(true)
    setSummary(null)
    setProgress({ done: 0, total: validRows.length })

    const createdEmails: string[] = []
    let ok = 0
    let fail = 0
    const updatedRows = [...rows]

    for (let i = 0; i < updatedRows.length; i += 1) {
      const row = updatedRows[i]
      if (!row.valid || !row.parsed) continue

      try {
        await createMut.mutateAsync({
          fullname: row.parsed.fullname,
          email: row.parsed.email,
          role: row.parsed.role,
          sex: row.parsed.sex,
          ...(row.parsed.nip ? { nip: row.parsed.nip } : {}),
          ...(row.parsed.phone_no ? { phone_no: row.parsed.phone_no } : {}),
          ...(row.parsed.address ? { address: row.parsed.address } : {}),
        })
        ok += 1
        createdEmails.push(row.parsed.email)
        updatedRows[i] = {
          ...row,
          submitStatus: 'success',
          submitMessage: 'Berhasil dibuat',
        }
      } catch (err) {
        fail += 1
        const msg =
          err instanceof ApiError
            ? err.description
            : 'Gagal membuat akun.'
        updatedRows[i] = {
          ...row,
          submitStatus: 'error',
          submitMessage: msg,
        }
      }

      setProgress({ done: ok + fail, total: validRows.length })
      setRows([...updatedRows])
    }

    setIsImporting(false)
    setSummary({ ok, fail })

    if (ok > 0) {
      onCompleted?.(createdEmails)
      showToast({
        variant: fail > 0 ? 'info' : 'success',
        title: `Impor akun selesai (${ok} berhasil, ${fail} gagal)`,
        description:
          fail > 0
            ? 'Periksa status error per baris pada tabel pratinjau.'
            : 'Seluruh akun valid berhasil dibuat.',
      })
    } else {
      showToast({
        variant: 'error',
        title: 'Impor akun gagal',
        description: 'Tidak ada akun yang berhasil dibuat.',
      })
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isImporting}
      onReset={resetState}
      title="Buat Akun Massal (CSV)"
      description="Unggah file CSV sesuai template resmi untuk membuat banyak akun sekaligus."
    >
      <div className="flex flex-col gap-4">
        <InfoBanner title="Ketentuan Template CSV">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Kolom wajib: <code>fullname</code>, <code>email</code>,{' '}
              <code>role</code> (<code>lecturer</code>/<code>verificator</code>/
              <code>admin</code>/<code>director</code>), <code>sex</code> (
              <code>male</code>/<code>female</code>). Opsional: <code>nip</code>{' '}
              (18 digit), <code>phone_no</code>, <code>address</code>.
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleDownloadTemplate}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Template CSV</span>
            </Button>
          </div>
        </InfoBanner>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[8px] border-2 border-dashed border-border-default bg-surface-subtle px-4 py-6 text-center transition-colors hover:border-brand-teal">
          <Upload className="h-6 w-6 text-brand-teal" aria-hidden="true" />
          <div className="text-[13px] font-semibold text-ink-primary">
            {fileName || 'Pilih file CSV akun (.csv)'}
          </div>
          <div className="text-[11.5px] text-ink-muted">
            Mendukung pemisah koma (,), titik koma (;), atau tab.
          </div>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={isImporting}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              void handleFileChange(f)
              e.target.value = ''
            }}
          />
        </label>

        {headerError && (
          <DangerBanner title="Format template CSV tidak sesuai">
            {headerError}
          </DangerBanner>
        )}

        {summary && (
          <SuccessBanner title="Ringkasan Impor Akun">
            {summary.ok} akun berhasil dibuat, {summary.fail} gagal.
          </SuccessBanner>
        )}

        {rows.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                <FileSpreadsheet className="h-4 w-4 text-brand-teal" />
                <span>
                  Pratinjau Data ({rows.length} baris · {validRows.length} valid
                  {invalidCount > 0 ? ` · ${invalidCount} invalid` : ''})
                </span>
              </div>
              {progress && (
                <span className="font-semibold text-brand-teal tabular-nums">
                  Memproses {progress.done} / {progress.total}
                </span>
              )}
            </div>

            <div className="max-h-[280px] overflow-auto rounded-[8px] border border-border-default">
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead className="sticky top-0 bg-table-head">
                  <tr className="border-b border-border-default font-bold text-ink-primary">
                    <th className="px-3 py-2">Baris</th>
                    <th className="px-3 py-2">Nama</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.rowNumber}
                      className="border-b border-[#E9EFF4] last:border-b-0"
                    >
                      <td className="px-3 py-2 tabular-nums text-ink-subtle">
                        {r.rowNumber}
                      </td>
                      <td className="px-3 py-2 font-semibold text-ink-primary">
                        {r.raw.fullname || '—'}
                      </td>
                      <td className="px-3 py-2 font-mono text-ink-secondary">
                        {r.raw.email || '—'}
                      </td>
                      <td className="px-3 py-2 text-ink-secondary">
                        {r.raw.role || '—'}
                      </td>
                      <td className="px-3 py-2">
                        {r.submitStatus === 'success' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#20A464]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{r.submitMessage}</span>
                          </span>
                        ) : r.submitStatus === 'error' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-danger-text">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>{r.submitMessage}</span>
                          </span>
                        ) : r.valid ? (
                          <span className="font-semibold text-[#20A464]">
                            Siap impor
                          </span>
                        ) : (
                          <span className="text-danger-text">{r.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={isImporting}
            onClick={onClose}
          >
            Tutup
          </Button>
          <Button
            type="button"
            variant="action"
            disabled={validRows.length === 0 || Boolean(headerError) || isImporting}
            isLoading={isImporting}
            loadingText="Mengimpor..."
            onClick={() => void handleBulkCreate()}
          >
            Buat {validRows.length} Akun Valid
          </Button>
        </div>
      </div>
    </ActionModal>
  )
}
