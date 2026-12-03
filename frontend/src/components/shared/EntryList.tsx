'use client'

import { useEffect, useState } from 'react'
import { Download, Eye, FileText, Lock, Unlock } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  useDownloadEntryMutation,
  useSetEntrySecretMutation,
} from '@/features/entries/use-entries'
import { canToggleEntrySecret } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import {
  base64ToBlob,
  formatFileSize,
  isSafePreviewMimeType,
  resolvePreviewMimeType,
  triggerBlobDownload,
} from '@/lib/api/download'
import { ApiError } from '@/lib/api/errors'
import type { DataEntry } from '@/lib/api/schemas/submission'

export function EntryList({
  submissionId,
  entry,
}: {
  submissionId: string
  entry?: DataEntry | null
}) {
  const { role } = useSession()
  const { showToast } = useToast()
  const canToggleSecret = canToggleEntrySecret(role)

  const downloadMut = useDownloadEntryMutation()
  const setSecretMut = useSetEntrySecretMutation(submissionId)

  const [secretDialogOpen, setSecretDialogOpen] = useState(false)
  const [previewState, setPreviewState] = useState<{
    url: string
    mimeType: string
    fileName: string
  } | null>(null)

  useEffect(() => {
    return () => {
      if (previewState?.url) {
        URL.revokeObjectURL(previewState.url)
      }
    }
  }, [previewState])

  if (!entry) {
    return (
      <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[12px] text-[#6E7E8A]">
        Tidak ada berkas entry yang terlampir pada submission ini.
      </div>
    )
  }

  const activeEntry = entry
  const canPreview = isSafePreviewMimeType(null, activeEntry.file_type)

  async function handleDownload() {
    try {
      const payload = await downloadMut.mutateAsync(activeEntry.id)
      const blob = base64ToBlob(
        payload.file_data_base64,
        payload.content_type || 'application/octet-stream',
      )
      triggerBlobDownload(blob, payload.file_name || activeEntry.file_name)
      showToast({
        variant: 'success',
        title: 'Unduhan dimulai',
        description: `Berkas ${payload.file_name || activeEntry.file_name} siap disimpan.`,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 403
            ? 'Berkas ini bersifat rahasia dan tidak dapat diunduh oleh akun Anda.'
            : err.status === 404
              ? 'Berkas tidak ditemukan di penyimpanan server.'
              : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      } else {
        showToast({
          variant: 'error',
          title: 'Gagal mengunduh berkas',
          description:
            err instanceof Error ? err.message : 'Terjadi kesalahan unduhan.',
        })
      }
    }
  }

  async function handlePreview() {
    try {
      const payload = await downloadMut.mutateAsync(activeEntry.id)
      if (!isSafePreviewMimeType(payload.content_type, payload.file_type)) {
        const blob = base64ToBlob(
          payload.file_data_base64,
          payload.content_type || 'application/octet-stream',
        )
        triggerBlobDownload(blob, payload.file_name || activeEntry.file_name)
        showToast({
          variant: 'info',
          title: 'Pratinjau tidak tersedia',
          description:
            'Hanya berkas PDF dan gambar yang dapat dipratinjau inline. Berkas diunduh langsung.',
        })
        return
      }
      const mimeType = resolvePreviewMimeType(
        payload.content_type,
        payload.file_type,
      )
      const blob = base64ToBlob(payload.file_data_base64, mimeType)
      const url = URL.createObjectURL(blob)
      setPreviewState({
        url,
        mimeType,
        fileName: payload.file_name || activeEntry.file_name,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 403
            ? 'Berkas ini bersifat rahasia dan tidak dapat diakses akun Anda.'
            : err.status === 404
              ? 'Berkas tidak ditemukan di penyimpanan server.'
              : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  async function handleToggleSecretConfirm() {
    const nextValue = !activeEntry.is_secret
    try {
      const res = await setSecretMut.mutateAsync({
        entry_id: activeEntry.id,
        is_secret: nextValue,
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      setSecretDialogOpen(false)
    } catch (err) {
      setSecretDialogOpen(false)
      if (err instanceof ApiError) {
        if (err.status === 409) {
          showToast({
            variant: 'info',
            title: 'Status tidak berubah',
            description:
              'Visibilitas rahasia sudah bernilai sama di server. Data disegarkan.',
          })
          return
        }
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  return (
    <>
      <div className="overflow-x-auto rounded-[8px] border border-border-default">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
              <th className="px-4 py-2.5">Nama file</th>
              <th className="px-4 py-2.5 whitespace-nowrap">Ukuran</th>
              <th className="px-4 py-2.5 whitespace-nowrap">Visibilitas</th>
              <th className="px-4 py-2.5 text-right whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-[12.5px] hover:bg-[#FAFDFE]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-2 font-semibold text-ink-primary">
                  <FileText
                    className="h-4 w-4 shrink-0 text-brand-deep"
                    aria-hidden="true"
                  />
                  <span>{activeEntry.file_name}</span>
                </div>
              </td>
              <td className="px-4 py-3 tabular-nums text-ink-secondary whitespace-nowrap">
                {formatFileSize(activeEntry.file_size_bytes)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {activeEntry.is_secret ? (
                  <span className="inline-flex items-center gap-1 rounded-[4px] border border-danger-border bg-danger-soft px-2 py-0.5 text-[10.5px] font-bold text-danger-text">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Rahasia
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-[4px] border border-border-default bg-surface-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary">
                    <Unlock className="h-3 w-3" aria-hidden="true" />
                    Internal
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                  {canPreview && (
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={downloadMut.isPending}
                      onClick={() => void handlePreview()}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Pratinjau
                    </Button>
                  )}
                  <Button
                    variant="action"
                    size="sm"
                    isLoading={downloadMut.isPending}
                    loadingText="Mengunduh..."
                    onClick={() => void handleDownload()}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Unduh
                  </Button>
                  {canToggleSecret && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSecretDialogOpen(true)}
                    >
                      {activeEntry.is_secret
                        ? 'Buka Rahasia'
                        : 'Tandai Rahasia'}
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 overflow-hidden rounded-[8px] border border-border-default">
        <div className="flex items-center justify-between bg-table-head px-4 py-2.5 text-[11.5px] font-bold text-ink-primary">
          <span className="truncate">
            {previewState?.fileName || activeEntry.file_name}
          </span>
          <div className="flex items-center gap-3">
            <span>Pratinjau</span>
            {previewState && (
              <button
                type="button"
                onClick={() => setPreviewState(null)}
                className="rounded border border-ink-primary/25 bg-white/75 px-2 py-0.5 text-[11px] font-semibold text-ink-primary hover:bg-white cursor-pointer"
              >
                Tutup
              </button>
            )}
          </div>
        </div>

        {previewState ? (
          <div className="bg-[#F8FBFD] p-3">
            {previewState.mimeType === 'application/pdf' ? (
              <iframe
                src={previewState.url}
                title={previewState.fileName}
                className="h-[520px] w-full rounded-[6px] border border-border-default bg-white"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewState.url}
                alt={previewState.fileName}
                className="mx-auto max-h-[520px] w-auto rounded-[6px] border border-border-default bg-white object-contain"
              />
            )}
          </div>
        ) : (
          <div className="flex min-h-[175px] flex-col items-center justify-center gap-1.5 bg-[#F8FBFD] p-6 text-center">
            <div className="text-[13px] font-bold text-ink-secondary">
              Area pratinjau dokumen
            </div>
            <div className="text-[11.5px] text-ink-subtle">
              {canPreview
                ? 'Klik tombol Pratinjau pada tabel di atas untuk memuat konten file secara aman di sini.'
                : 'Pratinjau inline hanya mendukung PDF dan gambar. Gunakan tombol Unduh untuk menyimpan file.'}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={secretDialogOpen}
        title={
          activeEntry.is_secret
            ? 'Buka Visibilitas Rahasia Entry'
            : 'Tandai Entry Sebagai Rahasia'
        }
        description={
          activeEntry.is_secret
            ? `Apakah Anda yakin ingin menonaktifkan flag rahasia untuk "${activeEntry.file_name}"? Pengguna terkait dapat melihat dan mengunduh berkas ini.`
            : `Apakah Anda yakin ingin menandai "${activeEntry.file_name}" sebagai rahasia? Berkas rahasia disembunyikan dari pengguna non-PIC dan non-reviewer.`
        }
        confirmLabel={
          activeEntry.is_secret ? 'Ya, Buka Rahasia' : 'Ya, Tandai Rahasia'
        }
        isLoading={setSecretMut.isPending}
        onConfirm={handleToggleSecretConfirm}
        onCancel={() => setSecretDialogOpen(false)}
      />
    </>
  )
}
