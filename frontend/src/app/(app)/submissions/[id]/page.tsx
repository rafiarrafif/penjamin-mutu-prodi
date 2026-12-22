'use client'

import { Suspense, lazy, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, ExternalLink, Link2 } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EntryList } from '@/components/shared/EntryList'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/shared/Skeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DangerBanner, InfoBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { SelectField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  usePeriodsQuery,
  useRequirementColumnsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { useProgramsQuery } from '@/features/programs/use-programs'
import {
  useScoringFailureLogsQuery,
  useScoringMethodsQuery,
  useScoringResultsQuery,
} from '@/features/scoring/use-scoring'
import { Badge } from '@/components/ui/badge'
import { isSubmissionLate } from '@/features/derived/use-derived'
import { canReviewSubmissions, canUploadSubmissions, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import {
  useDeleteSubmissionMutation,
  useEditSubmissionMutation,
  useReviewSubmissionMutation,
  useSubmissionDetailQuery,
  useSubmissionHistoryQuery,
  useSubmissionStatusHistoryQuery,
  useSubmissionsQuery,
} from '@/features/submissions/use-submissions'
import { getRequirementColumnName } from '@/lib/api/schemas/document'
import { isCsvFile, normalizeSubmissionCsvFile } from '@/lib/csv/csv-parser'
import {
  copyTextToClipboard,
  getPublicSubmissionPath,
  getPublicSubmissionUrl,
} from '@/lib/public-links'
import { FormField } from '@/components/ui/form-field'
import { ApiError } from '@/lib/api/errors'
import {
  ReviewSubmissionFormSchema,
  type ReviewSubmissionFormValues,
} from '@/lib/api/schemas/submission'

const LazySubmissionDataModal = lazy(
  () => import('@/components/scoring/SubmissionDataModal'),
)

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '-'
  return iso.slice(0, 19).replace('T', ' ')
}

export default function SubmissionDetailPage() {
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  const submissionId = typeof params?.id === 'string' ? params.id : ''
  const { role } = useSession()
  const { showToast } = useToast()

  const [reviewFormExpanded, setReviewFormExpanded] = useState(false)
  const [dataModalOpen, setDataModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editFile, setEditFile] = useState<File | null>(null)
  const [editFileError, setEditFileError] = useState<string | null>(null)
  const [editProofLink, setEditProofLink] = useState('')
  const [editIsSecret, setEditIsSecret] = useState(false)
  const [editIsPublic, setEditIsPublic] = useState(false)
  const [copiedPublicLink, setCopiedPublicLink] = useState(false)

  async function handleCopyPublicLink(targetId: string) {
    const url = getPublicSubmissionUrl(targetId)
    const ok = await copyTextToClipboard(url)
    if (ok) {
      setCopiedPublicLink(true)
      showToast({
        variant: 'success',
        title: 'Link publik disalin',
        description: url,
      })
      window.setTimeout(() => setCopiedPublicLink(false), 2000)
    } else {
      showToast({
        variant: 'error',
        title: 'Gagal menyalin link publik',
        description: 'Silakan salin tautan secara manual.',
      })
    }
  }

  const detailQuery = useSubmissionDetailQuery(submissionId)
  const submission = detailQuery.data

  const historyQuery = useSubmissionHistoryQuery(
    submission?.data_requirement_id,
    submission?.period_id,
  )
  const statusHistoryQuery = useSubmissionStatusHistoryQuery({
    submission_id: submission?.id,
    requirement_id: submission?.data_requirement_id,
    period_id: submission?.period_id,
    program_id: submission?.program_id ?? undefined,
  })
  const scoringResultsQuery = useScoringResultsQuery(
    submissionId ? { submission_id: submissionId } : undefined,
  )
  const scoringMethodsQuery = useScoringMethodsQuery()
  const failureLogsQuery = useScoringFailureLogsQuery(Boolean(submissionId))
  const requirementsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const programsQuery = useProgramsQuery()
  const allSubmissionsQuery = useSubmissionsQuery()
  const reqColumnsQuery = useRequirementColumnsQuery(
    submission?.data_requirement_id ?? '',
  )

  const reviewMut = useReviewSubmissionMutation()
  const editMut = useEditSubmissionMutation()
  const deleteMut = useDeleteSubmissionMutation()

  const reviewForm = useForm<ReviewSubmissionFormValues>({
    resolver: zodResolver(ReviewSubmissionFormSchema),
    defaultValues: {
      status: 'accept',
      reviewer_message: '',
    },
  })

  if (detailQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail Verifikasi & Dokumen"
          backHref="/submissions"
          backLabel="Kembali ke Daftar Submissions"
        />
        <Skeleton className="h-56 w-full" />
      </div>
    )
  }

  const err = detailQuery.error
  if (err instanceof ApiError && err.status === 403) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Akses Dokumen Ditolak"
          backHref="/submissions"
          backLabel="Kembali ke Daftar Submissions"
        />
        <Card padding="lg" className="max-w-[600px]">
          <span className="inline-flex rounded-[4px] border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold text-danger-text">
            403 &middot; Dokumen Rahasia
          </span>
          <CardTitle className="mt-3 text-[18px]">
            Dokumen rahasia, tidak dapat diakses akun ini
          </CardTitle>
          <CardDescription className="mt-1">
            Submission ini ditandai sebagai rahasia dan Anda tidak terdaftar
            sebagai PIC kebutuhan data terkait, Verifikator, Admin, maupun
            Direktur.
          </CardDescription>
        </Card>
      </div>
    )
  }

  if ((err instanceof ApiError && err.status === 404) || !submission) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Submission Tidak Ditemukan"
          backHref="/submissions"
          backLabel="Kembali ke Daftar Submissions"
        />
        <DangerBanner title="Data tidak ditemukan (404)">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {err instanceof Error
                ? err.message
                : 'Submission mungkin sudah dihapus atau ID tidak valid.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => detailQuery.refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      </div>
    )
  }

  const activeSub = submission
  const req = requirementsQuery.data?.find(
    (r) => r.id === activeSub.data_requirement_id,
  )
  const period = periodsQuery.data?.find((p) => p.id === activeSub.period_id)
  const listFallbackSub = (allSubmissionsQuery.data ?? []).find(
    (s) => s.id === activeSub.id,
  )
  const progId =
    activeSub.program_study_id ||
    activeSub.program_id ||
    listFallbackSub?.program_study_id ||
    listFallbackSub?.program_id ||
    ''
  const studyFallback = activeSub.program_study ?? listFallbackSub?.program_study
  const program = (programsQuery.data ?? []).find((p) => p.id === progId)
  const programLabel =
    program
      ? `${program.code} — ${program.name}`
      : studyFallback?.name
        ? `${studyFallback.sortname ? `${studyFallback.sortname} — ` : ''}${studyFallback.name}`
        : activeSub.program_name ||
          listFallbackSub?.program_name ||
          activeSub.program_code ||
          listFallbackSub?.program_code ||
          progId ||
          '—'

  const canEditOrDelete =
    canUploadSubmissions(role) || canReviewSubmissions(role)

  function openEditModal() {
    setEditFile(null)
    setEditFileError(null)
    setEditProofLink(activeSub.proof_link ?? '')
    setEditIsSecret(Boolean(activeSub.entry?.is_secret))
    setEditIsPublic(Boolean(activeSub.is_public))
    setEditModalOpen(true)
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editFileError) return
    try {
      const expectedColumns = (reqColumnsQuery.data ?? []).map(
        getRequirementColumnName,
      )
      const fileToUpload =
        editFile && isCsvFile(editFile)
          ? await normalizeSubmissionCsvFile(editFile, expectedColumns)
          : editFile
      await editMut.mutateAsync({
        submission_id: activeSub.id,
        file: fileToUpload,
        proof_link: editProofLink.trim() || null,
        is_secret: editIsSecret,
        is_public: editIsPublic,
      })
      showToast({
        variant: 'success',
        title: 'Submission diperbarui',
        description: fileToUpload
          ? 'Berkas & metadata submission berhasil diperbarui.'
          : 'Metadata submission berhasil diperbarui.',
      })
      setEditModalOpen(false)
    } catch (editErr) {
      const msg =
        editErr instanceof ApiError
          ? editErr.description || editErr.title
          : 'Gagal memperbarui submission.'
      showToast({ variant: 'error', title: 'Gagal memperbarui', description: msg })
    }
  }

  async function handleDeleteConfirm() {
    try {
      await deleteMut.mutateAsync(activeSub.id)
      showToast({
        variant: 'success',
        title: 'Submission dihapus',
        description: 'Data submission berhasil dihapus.',
      })
      navigate('/submissions', { replace: true })
    } catch (delErr) {
      const msg =
        delErr instanceof ApiError
          ? delErr.description || delErr.title
          : 'Gagal menghapus submission.'
      showToast({ variant: 'error', title: 'Gagal menghapus', description: msg })
    }
  }

  const historyList = historyQuery.data ?? []
  const latestVersionId = historyList[0]?.id ?? activeSub.id
  const isLatestVersion = latestVersionId === activeSub.id
  const canReviewThis =
    canReviewSubmissions(role) && activeSub.status === 'hold' && isLatestVersion
  const canUploadRevision =
    canUploadSubmissions(role) &&
    (activeSub.status === 'revision' || activeSub.status === 'reject')

  async function onReviewSubmit(values: ReviewSubmissionFormValues) {
    try {
      const res = await reviewMut.mutateAsync({
        submission_id: activeSub.id,
        status: values.status,
        reviewer_message: values.reviewer_message?.trim() || undefined,
        data_requirement_id: activeSub.data_requirement_id,
        period_id: activeSub.period_id,
      })
      showToast({
        variant: 'success',
        title: res.message.title || 'Review tersimpan',
        description:
          res.message.description ||
          'Keputusan review submission berhasil dicatat.',
      })
      setReviewFormExpanded(false)
    } catch (reviewErr) {
      if (reviewErr instanceof ApiError) {
        const desc =
          reviewErr.status === 409
            ? 'Submission sudah direview atau bukan versi terbaru.'
            : reviewErr.description
        showToast({
          variant: 'error',
          title: reviewErr.title,
          description: desc,
        })
        if (reviewErr.status === 409) {
          setReviewFormExpanded(false)
          void detailQuery.refetch()
          void historyQuery.refetch()
        }
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Detail Submission & Verifikasi"
        description={`${req?.name ?? activeSub.data_requirement_id} · ${
          period ? `${period.label} (${period.year})` : activeSub.period_id
        }`}
        backHref="/submissions"
        backLabel="Kembali ke Daftar Submissions"
        subbarLeft={
          <>
            Periode pelaporan:{' '}
            <strong className="font-bold text-ink-primary">
              {period ? `${period.label} (${period.year})` : activeSub.period_id}
            </strong>
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeSub.is_public && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleCopyPublicLink(activeSub.id)}
              >
                {copiedPublicLink ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>Link Disalin</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Salin Link Publik</span>
                  </>
                )}
              </Button>
            )}
            {activeSub.entry && (
              <Button variant="outline" onClick={() => setDataModalOpen(true)}>
                Lihat Isi Data
              </Button>
            )}
            {canEditOrDelete && (
              <>
                <Button variant="outline" onClick={openEditModal}>
                  Edit Submission
                </Button>
                <Button
                  variant="danger-outline"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Hapus
                </Button>
              </>
            )}
            {canUploadRevision && (
              <Link
                to={`/submissions/new?requirement_id=${encodeURIComponent(
                  activeSub.data_requirement_id,
                )}&period_id=${encodeURIComponent(activeSub.period_id)}`}
              >
                <Button variant="action">Buat Versi Revisi</Button>
              </Link>
            )}
          </div>
        }
      />

      {!isLatestVersion && (
        <InfoBanner title="Bukan Versi Terbaru">
          Anda sedang melihat versi submission terdahulu. Versi terbaru dapat
          dibuka pada{' '}
          <Link
            to={`/submissions/${latestVersionId}`}
            className="font-semibold text-brand-deep underline"
          >
            halaman versi terbaru
          </Link>
          .
        </InfoBanner>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card padding="lg">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Metadata pengajuan</CardTitle>
                <CardDescription className="mt-0.5">
                  Informasi kebutuhan data, periode, dan catatan verifikasi.
                </CardDescription>
              </div>
              <StatusBadge
                status={activeSub.status}
                isLate={isSubmissionLate(activeSub.created_at, period?.endDate)}
              />
            </div>

            <dl className="mt-4 grid gap-4 border-t border-[#E9EFF4] pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Kebutuhan Data
                </dt>
                <dd className="mt-1 text-[13px] font-bold text-ink-primary">
                  <Link
                    to={`/master/requirements/${activeSub.data_requirement_id}`}
                    className="text-brand-deep no-underline hover:underline"
                  >
                    {req?.name ?? activeSub.data_requirement_id}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Periode Pelaporan
                </dt>
                <dd className="mt-1 text-[13px] font-medium text-ink-secondary">
                  {period
                    ? `${period.label} (${period.year})`
                    : activeSub.period_id}
                </dd>
              </div>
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
                  Tanggal Pengajuan
                </dt>
                <dd className="mt-1 text-[12.5px] text-ink-secondary tabular-nums">
                  {formatTimestamp(activeSub.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Direview Pada
                </dt>
                <dd className="mt-1 text-[12.5px] text-ink-secondary tabular-nums">
                  {formatTimestamp(activeSub.reviewed_at)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Catatan Reviewer
                </dt>
                <dd className="mt-1 text-[12.5px] leading-relaxed text-ink-primary">
                  {activeSub.reviewer_message || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Visibilitas Publik
                </dt>
                <dd className="mt-1 text-[12.5px]">
                  {activeSub.is_public ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-[4px] border border-[#C4E6D3] bg-[#F2FBF6] px-2 py-0.5 text-[11px] font-bold text-[#157F4A]">
                        Publik (dapat dicek tanpa login)
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyPublicLink(activeSub.id)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-border-default bg-surface px-2 py-0.5 text-[11px] font-semibold text-brand-deep transition-colors hover:bg-surface-subtle cursor-pointer"
                      >
                        <Link2 className="h-3 w-3" aria-hidden="true" />
                        <span>{copiedPublicLink ? 'Disalin' : 'Salin Link'}</span>
                      </button>
                      <a
                        href={getPublicSubmissionPath(activeSub.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-teal no-underline hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span>Buka</span>
                      </a>
                    </div>
                  ) : (
                    <span className="text-ink-secondary">
                      Internal (perlu login)
                    </span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Tautan Dokumen Asli (Proof Link)
                </dt>
                <dd className="mt-1 text-[12.5px]">
                  {activeSub.proof_link ? (
                    <a
                      href={activeSub.proof_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all font-medium text-brand-deep underline hover:text-brand-teal"
                    >
                      {activeSub.proof_link}
                    </a>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card padding="lg">
            <CardTitle>Lampiran bukti</CardTitle>
            <CardDescription className="mt-0.5 mb-3.5">
              Pilih Pratinjau untuk membuka file PDF/gambar atau Unduh untuk
              menyimpan berkas.
            </CardDescription>
            <EntryList submissionId={activeSub.id} entry={activeSub.entry} />
          </Card>

          <Card padding="lg">
            <CardTitle>Riwayat versi &amp; keputusan</CardTitle>
            <CardDescription className="mt-0.5 mb-4">
              Versi terdahulu tidak ditimpa. Review hanya berlaku pada versi
              terbaru berstatus Menunggu review.
            </CardDescription>

            {historyQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : historyList.length === 0 ? (
              <p className="text-[12.5px] text-ink-subtle">
                Belum ada riwayat tambahan.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                      <th className="px-4 py-2.5">Versi</th>
                      <th className="px-4 py-2.5">Waktu</th>
                      <th className="px-4 py-2.5">Berkas</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyList.map((item, idx) => {
                      const isCurrentRow = item.id === activeSub.id
                      const isNewest = idx === 0
                      return (
                        <tr
                          key={item.id}
                          className={`border-b border-[#E9EFF4] text-[12px] last:border-b-0 ${
                            isCurrentRow ? 'bg-surface-tinted' : 'hover:bg-[#FAFDFE]'
                          }`}
                        >
                          <td className="px-4 py-2.5 font-bold text-ink-primary whitespace-nowrap">
                            v{historyList.length - idx}{' '}
                            {isNewest && (
                              <span className="ml-1 rounded bg-brand-deep px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                Terbaru
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-ink-secondary whitespace-nowrap">
                            {formatTimestamp(item.created_at)}
                          </td>
                          <td className="px-4 py-2.5 text-ink-secondary">
                            <div>{item.entry?.file_name ?? '-'}</div>
                            {item.reviewer_message && (
                              <div className="mt-0.5 text-[11px] text-ink-subtle">
                                Catatan: {item.reviewer_message}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <StatusBadge status={item.status} compact />
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <Link to={`/submissions/${item.id}`}>
                              <Button variant="outline" size="sm">
                                {isCurrentRow ? 'Sedang dibuka' : 'Lihat'}
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          {canReviewThis ? (
            <Card padding="lg">
              <CardTitle>Keputusan verifikasi</CardTitle>
              <CardDescription className="mt-0.5">
                Tinjau bukti sebelum mengonfirmasi keputusan.
              </CardDescription>

              {!reviewFormExpanded ? (
                <div className="mt-4 flex flex-col gap-3">
                  <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-3 text-[11.5px] leading-relaxed text-[#6E7E8A]">
                    Submission versi terbaru ini berstatus{' '}
                    <strong className="text-ink-primary">Menunggu review</strong>
                    . Pilih tombol di bawah untuk memberikan keputusan.
                  </div>
                  <Button
                    variant="deep"
                    onClick={() => {
                      reviewForm.reset({
                        status: 'accept',
                        reviewer_message: '',
                      })
                      setReviewFormExpanded(true)
                    }}
                  >
                    Review Submission
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={reviewForm.handleSubmit(onReviewSubmit)}
                  className="mt-4 flex flex-col gap-3.5"
                >
                  <SelectField
                    label="Keputusan Verifikasi"
                    required
                    options={[
                      { value: 'accept', label: 'Diterima (accept)' },
                      { value: 'revision', label: 'Perlu revisi (revision)' },
                      { value: 'reject', label: 'Ditolak (reject)' },
                    ]}
                    error={reviewForm.formState.errors.status?.message}
                    {...reviewForm.register('status')}
                  />

                  <TextareaField
                    label="Catatan Verifikasi"
                    placeholder="Wajib diisi jika Ditolak atau Perlu Revisi (maks. 255 karakter)"
                    error={reviewForm.formState.errors.reviewer_message?.message}
                    {...reviewForm.register('reviewer_message')}
                  />

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="submit"
                      variant="action"
                      isLoading={reviewMut.isPending}
                    >
                      Simpan Keputusan
                    </Button>
                    <Button
                      variant="outline"
                      disabled={reviewMut.isPending}
                      onClick={() => setReviewFormExpanded(false)}
                    >
                      Batal
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          ) : (
            <Card padding="lg">
              <CardTitle>Status peninjauan</CardTitle>
              <div className="mt-2.5">
                <StatusBadge
                status={activeSub.status}
                isLate={isSubmissionLate(activeSub.created_at, period?.endDate)}
              />
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-ink-muted">
                {activeSub.reviewer_message ||
                  (activeSub.status === 'hold'
                    ? 'Dokumen sedang menunggu peninjauan oleh Admin atau Direktur.'
                    : 'Keputusan verifikasi telah tercatat pada riwayat.')}
              </p>
              {canUploadRevision && (
                <div className="mt-4">
                  <Link
                    to={`/submissions/new?requirement_id=${encodeURIComponent(
                      activeSub.data_requirement_id,
                    )}&period_id=${encodeURIComponent(activeSub.period_id)}`}
                  >
                    <Button variant="action" className="w-full">
                      Buat Versi Revisi
                    </Button>
                  </Link>
                </div>
              )}
            </Card>
          )}

          <InfoBanner title="Akses bukti & aturan versi">
            Dokumen rahasia hanya dapat dilihat PIC terkait, Verifikator,
            Admin, dan Direktur. Mengunggah ulang akan membuat versi baru tanpa
            menghapus riwayat sebelumnya.
          </InfoBanner>

          <Card padding="lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle>Hasil Penilaian (Scoring)</CardTitle>
                <CardDescription className="mt-0.5">
                  Ringkasan hasil kalkulasi &amp; skor manual dokumen ini.
                </CardDescription>
              </div>
              <Link
                to={`/scoring?tab=results&submission_id=${encodeURIComponent(activeSub.id)}`}
                className="shrink-0 text-[11.5px] font-semibold text-brand-teal hover:underline"
              >
                Kelola &rarr;
              </Link>
            </div>
            {scoringResultsQuery.isLoading ? (
              <div className="mt-3 text-[12px] text-ink-muted">
                Memuat hasil scoring...
              </div>
            ) : (scoringResultsQuery.data ?? []).length === 0 ? (
              <div className="mt-3 rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-3 text-[12px] text-ink-muted">
                Belum ada hasil kalkulasi untuk submission ini.{' '}
                <Link
                  to={`/scoring?tab=results&submission_id=${encodeURIComponent(activeSub.id)}`}
                  className="font-semibold text-brand-teal hover:underline"
                >
                  Buka Halaman Scoring &rarr;
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {(scoringResultsQuery.data ?? []).map((sr) => {
                  const mId = sr.scoring_method_id || sr.scoringMethodId || ''
                  const methodObj = (scoringMethodsQuery.data ?? []).find(
                    (m) => m.id === mId,
                  )
                  const finalVal = sr.final_score ?? sr.score
                  const displayVal =
                    finalVal !== null && finalVal !== undefined
                      ? String(finalVal)
                      : sr.result !== undefined && sr.result !== null
                        ? String(sr.result)
                        : '—'
                  const statusLower = String(sr.status || '').toLowerCase()
                  const errMsg =
                    statusLower === 'failed'
                      ? sr.error_message ||
                        (failureLogsQuery.data ?? {})[`${activeSub.id}:${mId}`] ||
                        'Kalkulasi gagal.'
                      : null
                  return (
                    <div
                      key={sr.id || `${mId}-${activeSub.id}`}
                      className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1E252B]">
                          {methodObj?.name ?? mId}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            statusLower === 'failed'
                              ? 'bg-danger-soft text-danger-text'
                              : statusLower === 'loading'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-surface-tinted text-brand-teal'
                          }`}
                        >
                          {sr.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="text-[15px] font-extrabold tabular-nums text-brand-deep">
                          {displayVal}
                        </span>
                        {sr.source && (
                          <Badge variant="outline" className="text-[10px]">
                            {sr.source}
                          </Badge>
                        )}
                      </div>
                      {(sr.description || sr.manual_reason) && (
                        <div className="mt-1 text-[11px] text-[#3A4752]">
                          {sr.description || sr.manual_reason}
                        </div>
                      )}
                      {errMsg && (
                        <div className="mt-1 text-[11px] text-danger-text">
                          {errMsg}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card padding="lg">
            <CardTitle>Changelog Submission (action_logs)</CardTitle>
            <CardDescription className="mt-0.5">
              Riwayat aktivitas &amp; perubahan status dari action_logs.
            </CardDescription>
            <div className="mt-3 space-y-2">
              {(statusHistoryQuery.data ?? []).map((item) => (
                <div
                  key={item.id}
                  className="rounded-[6px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5 text-[12px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1E252B]">
                      {item.action ||
                        `${item.from_status ? `${item.from_status} → ` : ''}${item.to_status ?? ''}`}
                    </span>
                    <span className="text-[10.5px] text-ink-muted">
                      {formatTimestamp(item.created_at)}
                    </span>
                  </div>
                  {(item.description || item.note) && (
                    <div className="mt-1 text-[#3A4752]">
                      {item.description || item.note}
                    </div>
                  )}
                  <div className="mt-0.5 text-[10.5px] text-ink-muted">
                    Oleh:{' '}
                    {item.actor_name ||
                      item.account_id_related ||
                      item.actor_id ||
                      '-'}
                    {item.is_backfill ? ' (Backfill)' : ''}
                  </div>
                </div>
              ))}
              {(statusHistoryQuery.data ?? []).length === 0 && (
                <div className="text-[12px] text-ink-muted">
                  Belum ada catatan riwayat status tambahan.
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>

      {dataModalOpen && (
        <Suspense fallback={null}>
          <LazySubmissionDataModal
            isOpen={dataModalOpen}
            submissionId={activeSub.id}
            requirementName={req?.name ?? activeSub.data_requirement_id}
            periodLabel={
              period ? `${period.label} (${period.year})` : activeSub.period_id
            }
            onClose={() => setDataModalOpen(false)}
          />
        </Suspense>
      )}

      <ActionModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        isSubmitting={editMut.isPending}
        title="Edit Submission"
        description="Ganti berkas (CSV otomatis dikonversi ke format server) atau perbarui tautan bukti & visibilitas."
      >
        <form onSubmit={(e) => void handleEditSubmit(e)} className="flex flex-col gap-3.5">
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-ink-secondary">
              Ganti Berkas (Opsional)
            </label>
            <FileDropzone
              file={editFile}
              error={editFileError ?? undefined}
              onClientError={(msg) => setEditFileError(msg)}
              onFileSelect={(f) => {
                setEditFile(f)
                if (f) setEditFileError(null)
              }}
            />
          </div>
          <FormField
            label="Tautan Bukti (Opsional)"
            type="url"
            placeholder="https://drive.google.com/..."
            value={editProofLink}
            onChange={(e) => setEditProofLink(e.target.value)}
          />
          <div className="flex flex-wrap gap-4 text-[12.5px]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editIsSecret}
                onChange={(e) => setEditIsSecret(e.target.checked)}
              />
              <span>Dokumen Rahasia</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editIsPublic}
                onChange={(e) => setEditIsPublic(e.target.checked)}
              />
              <span>Publik</span>
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={editMut.isPending}
              onClick={() => setEditModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="action"
              isLoading={editMut.isPending}
              disabled={Boolean(editFileError)}
            >
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </ActionModal>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Hapus submission ini?"
        description="Submission beserta berkas terkait akan dihapus dari sistem."
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </>
  )
}
