'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Link2,
  Lock,
  LogIn,
} from 'lucide-react'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import { Skeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DangerBanner, InfoBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import { call } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import {
  SubmissionSchema,
  type Submission,
} from '@/lib/api/schemas/submission'
import { formatFileSize } from '@/lib/api/download'
import {
  copyTextToClipboard,
  getPublicSubmissionUrl,
} from '@/lib/public-links'

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—'
  return iso.slice(0, 16).replace('T', ' ')
}

function usePublicSubmissionQuery(submissionId: string) {
  return useQuery({
    queryKey: ['public-submission', submissionId],
    enabled: Boolean(submissionId),
    retry: false,
    queryFn: async (): Promise<Submission | null> => {
      const res = await call(
        '/submissions/getspecific',
        'READ',
        { submission_id: submissionId },
        {
          schema: SubmissionSchema,
          skipUnauthorizedEvent: true,
        },
      )
      return res.data[0] ?? null
    },
  })
}

export default function PublicSubmissionPage() {
  const params = useParams<{ id: string }>()
  const submissionId = params.id ?? ''
  const { showToast } = useToast()
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null)

  const query = usePublicSubmissionQuery(submissionId)
  const submission = query.data ?? null

  async function handleCopyLink() {
    const url = getPublicSubmissionUrl(submissionId)
    const ok = await copyTextToClipboard(url)
    if (ok) {
      setCopied(true)
      showToast({
        variant: 'success',
        title: 'Tautan publik disalin',
        description: url,
      })
      window.setTimeout(() => setCopied(false), 2000)
    } else {
      showToast({
        variant: 'error',
        title: 'Gagal menyalin tautan',
        description: 'Salin alamat halaman secara manual dari bilah browser.',
      })
    }
  }

  async function handleDownloadEntry() {
    const entry = submission?.entry
    if (!entry) return
    setDownloading(true)
    setDownloadNotice(null)
    try {
      const res = await fetch('/api/proxy/entries/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operationType: 'READ',
          entry_id: entry.id,
        }),
      })

      if (res.status === 401 || res.status === 403) {
        setDownloadNotice(
          'Unduh lampiran berkas memerlukan login akun SIMUTU. Silakan masuk terlebih dahulu atau buka Tautan Dokumen Asli jika tersedia.',
        )
        return
      }

      if (!res.ok) {
        setDownloadNotice(
          `Berkas belum dapat diunduh saat ini (HTTP ${res.status}).`,
        )
        return
      }

      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = entry.file_name || 'berkas-publik'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(objectUrl)
    } catch {
      setDownloadNotice(
        'Terjadi kendala jaringan saat mencoba mengunduh berkas.',
      )
    } finally {
      setDownloading(false)
    }
  }

  const errStatus =
    query.error instanceof ApiError ? query.error.status : undefined
  const isPrivateOrUnauthorized = errStatus === 401 || errStatus === 403
  const isNotFound = errStatus === 404 || (!query.isLoading && !query.error && !submission)

  const programLabel = submission
    ? [submission.program_code, submission.program_name]
        .filter(Boolean)
        .join(' — ') || '—'
    : '—'

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      <PublicNavbar />

      <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C4E6D3] bg-[#F2FBF6] px-3 py-1 text-[11px] font-bold text-[#157F4A]">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Akses Data Publik SIMUTU</span>
            </div>
            <h1 className="mt-2.5 text-[20px] font-bold tracking-[-0.02em] text-ink-primary sm:text-[26px]">
              Detail Data Publik
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              Halaman ini dapat diakses tanpa login untuk meninjau dokumen mutu
              yang dibagikan secara publik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyLink()}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Tautan Disalin</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Tautan</span>
                </>
              )}
            </Button>
            <Link to="/login">
              <Button variant="deep" size="sm">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Masuk SIMUTU</span>
              </Button>
            </Link>
          </div>
        </div>

        {query.isLoading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : isPrivateOrUnauthorized ? (
          <Card padding="lg" className="border-amber-200 bg-amber-50/40">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle>Data Bersifat Internal / Memerlukan Login</CardTitle>
                <CardDescription className="mt-1 leading-relaxed text-ink-secondary">
                  Data yang Anda buka tidak berstatus publik atau memerlukan
                  autentikasi akun SIMUTU untuk melihat isinya.
                </CardDescription>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Link to="/login">
                    <Button variant="deep" size="sm">
                      Masuk dengan Akun UNS
                    </Button>
                  </Link>
                  <Link to="/">
                    <Button variant="outline" size="sm">
                      Kembali ke Beranda
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        ) : isNotFound ? (
          <Card padding="lg">
            <CardTitle>Data Publik Tidak Ditemukan</CardTitle>
            <CardDescription className="mt-1">
              Tautan data mungkin tidak valid, sudah dihapus, atau tidak lagi
              tersedia.
            </CardDescription>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link to="/">
                <Button variant="outline" size="sm">
                  Kembali ke Beranda
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="deep" size="sm">
                  Masuk SIMUTU
                </Button>
              </Link>
            </div>
          </Card>
        ) : query.error ? (
          <DangerBanner title="Gagal memuat data publik">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0">
                {query.error instanceof ApiError
                  ? query.error.description
                  : 'Terjadi kendala saat menghubungi server.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void query.refetch()}
              >
                Coba Lagi
              </Button>
            </div>
          </DangerBanner>
        ) : submission ? (
          <>
            <Card padding="lg">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="break-words">
                    {submission.entry?.file_name || `Submission ${submission.id}`}
                  </CardTitle>
                  <CardDescription className="mt-1 font-mono text-[11.5px]">
                    ID: {submission.id}
                  </CardDescription>
                </div>
                <StatusBadge status={submission.status} />
              </div>

              <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E9EFF4] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                    Program Studi
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold text-brand-teal">
                    {programLabel}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                    Visibilitas
                  </dt>
                  <dd className="mt-1 text-[12.5px]">
                    {submission.is_public ? (
                      <span className="inline-flex items-center rounded-[4px] border border-[#C4E6D3] bg-[#F2FBF6] px-2 py-0.5 text-[11px] font-bold text-[#157F4A]">
                        Publik
                      </span>
                    ) : (
                      <span className="text-ink-secondary">Internal</span>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                    Tanggal Pengajuan
                  </dt>
                  <dd className="mt-1 text-[12.5px] text-ink-secondary tabular-nums">
                    {formatTimestamp(submission.created_at)}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                    Direview Pada
                  </dt>
                  <dd className="mt-1 text-[12.5px] text-ink-secondary tabular-nums">
                    {formatTimestamp(submission.reviewed_at)}
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                    Catatan Reviewer
                  </dt>
                  <dd className="mt-1 text-[12.5px] leading-relaxed text-ink-primary">
                    {submission.reviewer_message || '—'}
                  </dd>
                </div>

                {submission.proof_link && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                      Tautan Dokumen Asli (Proof Link)
                    </dt>
                    <dd className="mt-1.5">
                      <a
                        href={submission.proof_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1.5 break-all rounded-[6px] border border-[#C2DDEC] bg-surface-tinted px-3 py-2 text-[12.5px] font-semibold text-brand-deep no-underline transition-colors hover:border-brand-teal"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="break-all">{submission.proof_link}</span>
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </Card>

            <Card padding="lg">
              <CardTitle>Lampiran Berkas</CardTitle>
              <CardDescription className="mt-0.5 mb-4">
                Informasi berkas bukti yang terlampir pada pengajuan ini.
              </CardDescription>

              {!submission.entry ? (
                <p className="text-[12.5px] text-ink-muted">
                  Tidak ada berkas lampiran pada pengajuan ini.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-border-default bg-surface-subtle p-3.5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#DCE7EF] bg-surface text-brand-deep">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="break-all text-[13px] font-bold text-ink-primary">
                          {submission.entry.file_name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-muted">
                          <span>{submission.entry.file_type || 'Dokumen'}</span>
                          <span>&middot;</span>
                          <span className="tabular-nums">
                            {formatFileSize(submission.entry.file_size_bytes)}
                          </span>
                          {submission.entry.is_secret && (
                            <span className="inline-flex items-center gap-1 rounded border border-danger-border bg-danger-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-danger-text">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Rahasia
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!submission.entry.is_secret && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={downloading}
                        loadingText="Mengunduh..."
                        onClick={() => void handleDownloadEntry()}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Unduh Berkas</span>
                      </Button>
                    )}
                  </div>

                  {downloadNotice && (
                    <InfoBanner title="Informasi Unduh Berkas">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>{downloadNotice}</span>
                        <Link
                          to="/login"
                          className="font-semibold text-brand-deep underline"
                        >
                          Masuk ke SIMUTU
                        </Link>
                      </div>
                    </InfoBanner>
                  )}
                </div>
              )}
            </Card>
          </>
        ) : null}
      </main>

      <PublicFooter />
    </div>
  )
}
