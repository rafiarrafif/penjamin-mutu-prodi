'use client'

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/shared/Skeleton'
import { UploadProgress } from '@/components/shared/UploadProgress'
import { DangerBanner, InfoBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  filterPeriodsByFrequency,
  isPeriodPast,
} from '@/features/derived/use-derived'
import {
  useDownloadRequirementTemplateMutation,
  usePeriodsQuery,
  useRequirementColumnsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import { base64ToBlob, triggerBlobDownload } from '@/lib/api/download'
import {
  useProgramMembersQuery,
  useProgramsQuery,
} from '@/features/programs/use-programs'
import { canUploadSubmissions, formatRoleLabel } from '@/features/session/rbac'
import { isForbiddenError } from '@/features/session/use-capabilities'
import { useSession } from '@/features/session/session-context'
import {
  useMyDepartmentScopeQuery,
} from '@/features/session/use-my-scope'
import { useUploadSubmissionMutation } from '@/features/submissions/use-submissions'
import { ApiError } from '@/lib/api/errors'
import { getRequirementColumnName } from '@/lib/api/schemas/document'
import {
  isCsvFile,
  normalizeSubmissionCsvFile,
} from '@/lib/csv/csv-parser'
import {
  CreateSubmissionFormSchema,
  type CreateSubmissionFormValues,
} from '@/lib/api/schemas/submission'

const LazyCsvPreviewCard = lazy(
  () => import('@/components/submissions/CsvPreviewCard'),
)

type CreateSubmissionFormInput = z.input<typeof CreateSubmissionFormSchema>

function UploadSubmissionForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { account, role, isLoading: sessionLoading } = useSession()
  const { showToast } = useToast()
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  const scopeQuery = useMyDepartmentScopeQuery()

  // Guard: redirect hanya setelah session selesai loading, dan hanya jika role tidak boleh upload
  useEffect(() => {
    if (sessionLoading) return
    if (role && canUploadSubmissions(role)) return
    navigate('/submissions', { replace: true })
  }, [role, sessionLoading, navigate])

  const prefillReqId = searchParams.get('requirement_id') ?? ''
  const prefillPeriodId = searchParams.get('period_id') ?? ''
  const prefillProgramId = searchParams.get('program_id') ?? ''

  const requirementsQuery = useRequirementsQuery()
  const periodsQuery = usePeriodsQuery()
  const programsQuery = useProgramsQuery()
  const membersQuery = useProgramMembersQuery(undefined, account?.id)
  const uploadMut = useUploadSubmissionMutation()

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [submitBanner, setSubmitBanner] = useState<{
    title: string
    description: string
  } | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const form = useForm<
    CreateSubmissionFormInput,
    unknown,
    CreateSubmissionFormValues
  >({
    resolver: zodResolver(CreateSubmissionFormSchema),
    defaultValues: {
      data_requirement_id: prefillReqId,
      period_id: prefillPeriodId,
      program_id: prefillProgramId,
      proof_link: '',
      is_secret: false,
      is_public: false,
    },
  })

  const availablePrograms = useMemo(() => {
    const all = (programsQuery.data ?? []).filter((p) => p.is_active)
    const memberIds = new Set((membersQuery.data ?? []).map((m) => m.program_id))
    if (memberIds.size > 0) {
      const filtered = all.filter((p) => memberIds.has(p.id))
      if (filtered.length > 0) return filtered
    }
    return all
  }, [programsQuery.data, membersQuery.data])

  const isSingleProgramLocked = availablePrograms.length === 1

  useEffect(() => {
    if (prefillReqId) {
      form.setValue('data_requirement_id', prefillReqId)
    }
    if (prefillPeriodId) {
      form.setValue('period_id', prefillPeriodId)
    }
    if (prefillProgramId) {
      form.setValue('program_id', prefillProgramId)
    } else if (availablePrograms.length === 1 && availablePrograms[0]) {
      form.setValue('program_id', availablePrograms[0].id)
    } else if (!form.getValues('program_id') && availablePrograms[0]) {
      form.setValue('program_id', availablePrograms[0].id)
    }
  }, [prefillReqId, prefillPeriodId, prefillProgramId, availablePrograms, form])

  const requirementsBlocked = isForbiddenError(requirementsQuery.error)
  const periodsBlocked = isForbiddenError(periodsQuery.error)
  const scopeLoading = isLecturer && scopeQuery.isLoading
  const requirements = useMemo(() => {
    const all = requirementsQuery.data ?? []
    if (!isLecturer) return all
    const allowed = new Set(scopeQuery.data?.connectedRequirementIds ?? [])
    if (allowed.size > 0) {
      const filtered = all.filter((r) => allowed.has(r.id))
      if (filtered.length > 0 || !requirementsBlocked) return filtered
    }
    if (scopeQuery.data?.scopeBlocked) {
      return all
    }
    // Fallback: endpoint master kebutuhan data ditolak untuk role ini —
    // gunakan ringkasan penugasan PIC dari departemen aktif.
    return (scopeQuery.data?.connectedRequirements ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      frequencyCode: '',
      dataCategoryId: '',
    }))
  }, [requirementsQuery.data, isLecturer, scopeQuery.data, requirementsBlocked])

  const allPeriods = useMemo(
    () => periodsQuery.data ?? [],
    [periodsQuery.data],
  )

  const watchedReqId = form.watch('data_requirement_id')
  const watchedPeriodId = form.watch('period_id')
  const reqColumnsQuery = useRequirementColumnsQuery(watchedReqId)
  const downloadTemplateMut = useDownloadRequirementTemplateMutation()

  async function handleDownloadTemplate() {
    if (!watchedReqId) return
    try {
      const item = await downloadTemplateMut.mutateAsync(watchedReqId)
      const base64 = item?.file_data_base64 || item?.csv_base64
      if (base64) {
        const blob = base64ToBlob(base64, 'text/csv')
        triggerBlobDownload(
          blob,
          item.file_name || item.fileName || 'template-kebutuhan.csv',
        )
      } else if (item?.content) {
        const blob = new Blob([item.content], {
          type: 'text/csv;charset=utf-8',
        })
        triggerBlobDownload(
          blob,
          item.file_name || item.fileName || 'template-kebutuhan.csv',
        )
      } else {
        const cols = (reqColumnsQuery.data ?? []).map(getRequirementColumnName)
        if (cols.length > 0) {
          const blob = new Blob([`${cols.join(',')}\n`], {
            type: 'text/csv;charset=utf-8',
          })
          triggerBlobDownload(blob, 'template-kebutuhan.csv')
        }
      }
    } catch {
      const cols = (reqColumnsQuery.data ?? []).map(getRequirementColumnName)
      if (cols.length > 0) {
        const blob = new Blob([`${cols.join(',')}\n`], {
          type: 'text/csv;charset=utf-8',
        })
        triggerBlobDownload(blob, 'template-kebutuhan.csv')
      } else {
        showToast({
          variant: 'error',
          title: 'Template belum tersedia',
          description: 'Kebutuhan data ini belum memiliki template kolom CSV.',
        })
      }
    }
  }

  const selectedRequirement = useMemo(
    () => requirements.find((r) => r.id === watchedReqId) ?? null,
    [requirements, watchedReqId],
  )

  const compatiblePeriods = useMemo(
    () =>
      selectedRequirement
        ? filterPeriodsByFrequency(
            allPeriods,
            selectedRequirement.frequencyCode,
          )
        : allPeriods,
    [allPeriods, selectedRequirement],
  )

  const selectedPeriod = useMemo(
    () => allPeriods.find((p) => p.id === watchedPeriodId) ?? null,
    [allPeriods, watchedPeriodId],
  )

  useEffect(() => {
    const currentPeriodId = form.getValues('period_id')
    if (
      currentPeriodId &&
      selectedRequirement &&
      !compatiblePeriods.some((p) => p.id === currentPeriodId)
    ) {
      form.setValue('period_id', '')
    }
  }, [compatiblePeriods, selectedRequirement, form])

  async function onSubmit(values: CreateSubmissionFormValues) {
    setSubmitBanner(null)
    if (!selectedFile) {
      setFileError('Berkas dokumen wajib dipilih sebelum mengunggah.')
      return
    }
    if (uploadMut.isPending) return

    const controller = new AbortController()
    abortControllerRef.current = controller
    setUploadPercent(0)

    try {
      const expectedColumns = (reqColumnsQuery.data ?? []).map(
        getRequirementColumnName,
      )
      const fileToUpload = isCsvFile(selectedFile)
        ? await normalizeSubmissionCsvFile(selectedFile, expectedColumns)
        : selectedFile

      const selectedProg = (programsQuery.data ?? []).find(
        (p) => p.id === values.program_id,
      )
      const selectedPeriod = compatiblePeriods.find(
        (p) => p.id === values.period_id,
      )

      const res = await uploadMut.mutateAsync({
        data_requirement_id: values.data_requirement_id,
        period_id: values.period_id,
        program_id: values.program_id || undefined,
        requirement_name: selectedRequirement?.name,
        program_code: selectedProg?.code,
        period_label: selectedPeriod?.label,
        period_year: selectedPeriod?.year,
        file: fileToUpload,
        proof_link: values.proof_link || null,
        is_secret: values.is_secret,
        is_public: values.is_public,
        onProgress: setUploadPercent,
        signal: controller.signal,
      })
      const created = res.data[0]
      showToast({
        variant: 'success',
        title: res.message.title || 'Dokumen berhasil diunggah',
        description:
          res.message.description ||
          'Submission baru berstatus Menunggu review (hold).',
      })
      if (created?.id) {
        navigate(`/submissions/${created.id}`, { replace: true })
      } else {
        navigate('/submissions', { replace: true })
      }
    } catch (err) {
      if (err instanceof ApiError) {
        let title = err.title
        let description = err.description

        if (err.status === 403) {
          title = 'Tidak memiliki izin unggah (403)'
          description =
            'Hanya PIC departemen atau pengunggah sebelumnya yang dapat mengunggah dokumen ini.'
        } else if (err.status === 404) {
          title = 'Data tidak ditemukan (404)'
          description =
            'Requirement atau periode tidak ditemukan di server. Daftar pilihan disegarkan ulang.'
          void requirementsQuery.refetch()
          void periodsQuery.refetch()
        } else if (err.status === 413) {
          title = 'Ukuran file melebihi batas (413)'
          description = 'Ukuran file melebihi batas maksimum 10 MB.'
        }

        setSubmitBanner({ title, description })
        showToast({ variant: 'error', title, description })
      }
    } finally {
      abortControllerRef.current = null
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Form pengajuan bukti"
        description="Unggah berkas dokumen mutu sesuai penugasan tanpa mengubah versi sebelumnya."
        backHref="/submissions"
        backLabel="Kembali ke Daftar Submissions"
      />

      {submitBanner && (
        <DangerBanner title={submitBanner.title}>
          {submitBanner.description}
        </DangerBanner>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card padding="lg">
            <CardTitle>Informasi penugasan</CardTitle>
            <CardDescription className="mt-0.5">
              Metadata pengunggah dan ringkasan target dokumen.
            </CardDescription>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11.5px] font-bold text-ink-secondary">
                  Pengunggah · Hanya baca
                </span>
                <input
                  type="text"
                  readOnly
                  value={`${account?.fullname ?? '-'} (${formatRoleLabel(role)})`}
                  className="h-[38px] w-full rounded-[6px] border border-border-default bg-surface-readonly px-3 text-[12.5px] text-[#5C6B77]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11.5px] font-bold text-ink-secondary">
                  Periode terpilih · Hanya baca
                </span>
                <input
                  type="text"
                  readOnly
                  value={
                    selectedPeriod
                      ? `${selectedPeriod.label} (${selectedPeriod.year})`
                      : 'Belum dipilih'
                  }
                  className="h-[38px] w-full rounded-[6px] border border-border-default bg-surface-readonly px-3 text-[12.5px] text-[#5C6B77]"
                />
              </div>
            </div>
          </Card>

          <Card padding="lg">
            <CardTitle>Isian bukti &amp; unggah berkas</CardTitle>
            <CardDescription className="mt-0.5">
              Kolom bertanda * wajib diisi. Maksimal ukuran file 10 MB.
            </CardDescription>

            <div className="mt-3 grid grid-cols-1 gap-2 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3 text-[11.5px] sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10.5px] font-bold text-white">
                  1
                </span>
                <div>
                  <div className="font-bold text-ink-primary">
                    Pilih Prodi &amp; Data
                  </div>
                  <div className="text-ink-muted">
                    Tentukan prodi, kebutuhan, &amp; periode.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10.5px] font-bold text-white">
                  2
                </span>
                <div>
                  <div className="font-bold text-ink-primary">
                    Siapkan Berkas
                  </div>
                  <div className="text-ink-muted">
                    Unduh template CSV bila tersedia.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-[10.5px] font-bold text-white">
                  3
                </span>
                <div>
                  <div className="font-bold text-ink-primary">
                    Unggah &amp; Cek
                  </div>
                  <div className="text-ink-muted">
                    Format CSV otomatis dirapikan sistem.
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-4 flex flex-col gap-4"
            >
              {availablePrograms.length > 0 && (
                <SelectField
                  label="Program Studi"
                  disabled={uploadMut.isPending || isSingleProgramLocked}
                  placeholder="Pilih program studi..."
                  options={availablePrograms.map((p) => ({
                    value: p.id,
                    label: `${p.sortname || p.code || p.slug || p.level} — ${p.name}`,
                  }))}
                  helperText={
                    isSingleProgramLocked
                      ? 'Otomatis terkunci karena akun Anda terdaftar pada 1 program studi.'
                      : undefined
                  }
                  error={form.formState.errors.program_id?.message}
                  {...form.register('program_id')}
                />
              )}

              <SelectField
                label="Kebutuhan Data"
                required
                disabled={
                  uploadMut.isPending ||
                  requirementsQuery.isLoading ||
                  scopeLoading
                }
                placeholder={
                  scopeLoading
                    ? 'Memuat penugasan PIC departemen...'
                    : 'Pilih kebutuhan data...'
                }
                helperText={
                  isLecturer
                    ? 'Hanya menampilkan kebutuhan data yang menjadi PIC departemen aktif Anda.'
                    : undefined
                }
                options={requirements.map((r) => ({
                  value: r.id,
                  label: r.frequencyCode
                    ? `${r.name} (${r.frequencyCode})`
                    : r.name,
                }))}
                error={form.formState.errors.data_requirement_id?.message}
                {...form.register('data_requirement_id')}
              />

              {watchedReqId && (reqColumnsQuery.data?.length ?? 0) > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#BEE0F0] bg-[#EEF8FD] px-3.5 py-2.5 text-[12px] text-[#0E5A7A]">
                  <span>
                    Kebutuhan ini memiliki{' '}
                    <strong>{reqColumnsQuery.data?.length} kolom template CSV</strong>.
                    Gunakan template agar penilaian otomatis berjalan lancar.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isLoading={downloadTemplateMut.isPending}
                    onClick={() => void handleDownloadTemplate()}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Unduh Template CSV
                  </Button>
                </div>
              )}

              <SelectField
                label="Periode Pelaporan"
                required
                disabled={
                  uploadMut.isPending ||
                  periodsQuery.isLoading ||
                  !selectedRequirement
                }
                placeholder={
                  selectedRequirement
                    ? compatiblePeriods.length > 0
                      ? 'Pilih periode yang sesuai...'
                      : `Tidak ada periode berfrekuensi ${selectedRequirement.frequencyCode}`
                    : 'Pilih kebutuhan data terlebih dahulu...'
                }
                helperText={
                  selectedRequirement
                    ? `Hanya menampilkan periode dengan frekuensi ${selectedRequirement.frequencyCode}.`
                    : 'Pilihan periode mengikuti frekuensi kebutuhan data.'
                }
                options={compatiblePeriods.map((p) => ({
                  value: p.id,
                  label: isPeriodPast(p.endDate)
                    ? `${p.label} (${p.year}) — Lewat tenggat (Terlambat)`
                    : `${p.label} (${p.year})`,
                }))}
                error={form.formState.errors.period_id?.message}
                {...form.register('period_id')}
              />

              {selectedPeriod && isPeriodPast(selectedPeriod.endDate) && (
                <InfoBanner title="Unggahan di Periode Lewat Tenggat">
                  Periode ini berakhir pada{' '}
                  <strong>{selectedPeriod.endDate.slice(0, 10)}</strong>.
                  Dokumen tetap dapat diunggah dan submission akan otomatis
                  ditandai <strong>Terlambat</strong>.
                </InfoBanner>
              )}

              {selectedRequirement &&
                !reqColumnsQuery.isLoading &&
                (reqColumnsQuery.data ?? []).length === 0 && (
                  <InfoBanner title="Belum ada template kolom CSV">
                    Kebutuhan data ini belum memiliki definisi kolom template.
                    Anda tetap dapat mengunggah dokumen bukti (PDF, DOCX, XLSX,
                    gambar, atau CSV bebas) dan menyertakan tautan bukti.
                  </InfoBanner>
                )}

              <div className="flex flex-col gap-1.5">
                <span className="text-[11.5px] font-bold text-ink-secondary">
                  Berkas Dokumen <span className="text-danger-text">*</span>
                </span>
                <FileDropzone
                  file={selectedFile}
                  disabled={uploadMut.isPending}
                  error={fileError ?? undefined}
                  onClientError={(msg) => setFileError(msg)}
                  onFileSelect={(file) => {
                    setSelectedFile(file)
                    if (file) setFileError(null)
                  }}
                />
              </div>

              {selectedFile && isCsvFile(selectedFile) && (
                <Suspense fallback={null}>
                  <LazyCsvPreviewCard
                    file={selectedFile}
                    requirementId={watchedReqId}
                  />
                </Suspense>
              )}

              <FormField
                label="Tautan Dokumen Asli / Bukti Pendukung (opsional)"
                type="url"
                placeholder="https://drive.google.com/... atau tautan repositori resmi"
                disabled={uploadMut.isPending}
                error={form.formState.errors.proof_link?.message}
                helperText="Sertakan tautan dokumen asli apabila berkas CSV/lampiran merujuk ke bukti eksternal."
                {...form.register('proof_link')}
              />

              <label className="flex items-start gap-2.5 rounded-[6px] border border-border-default bg-surface-readonly px-3.5 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={uploadMut.isPending}
                  className="mt-0.5 h-4 w-4 accent-brand-deep"
                  {...form.register('is_public', {
                    onChange: (e) => {
                      if (e.target.checked) {
                        form.setValue('is_secret', false)
                      }
                    },
                  })}
                />
                <div>
                  <div className="text-[12.5px] font-bold text-ink-primary">
                    Publikasikan data submission (tanpa login)
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Jika diaktifkan, data submission ini dapat dilihat dan
                    diperiksa secara publik tanpa harus login terlebih dahulu.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-[6px] border border-border-default bg-surface-readonly px-3.5 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={uploadMut.isPending}
                  className="mt-0.5 h-4 w-4 accent-brand-deep"
                  {...form.register('is_secret', {
                    onChange: (e) => {
                      if (e.target.checked) {
                        form.setValue('is_public', false)
                      }
                    },
                  })}
                />
                <div>
                  <div className="text-[12.5px] font-bold text-ink-primary">
                    Tandai sebagai dokumen rahasia (secret)
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Dokumen rahasia hanya dapat dilihat dan diunduh oleh PIC
                    terkait, Verifikator, Admin, dan Direktur.
                  </div>
                </div>
              </label>

              <UploadProgress
                progress={uploadPercent}
                isUploading={uploadMut.isPending}
                onCancel={() => abortControllerRef.current?.abort()}
              />

              <div className="flex items-center gap-2.5 pt-2">
                <Button
                  type="submit"
                  variant="action"
                  disabled={
                    uploadMut.isPending ||
                    Boolean(fileError) ||
                    scopeLoading ||
                    periodsBlocked ||
                    requirements.length === 0
                  }
                  isLoading={uploadMut.isPending || scopeLoading}
                  loadingText="Mengunggah..."
                >
                  Unggah Dokumen
                </Button>
                <Button
                  variant="outline"
                  disabled={uploadMut.isPending}
                  onClick={() => navigate('/submissions')}
                >
                  Batal
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3.5 text-[11.5px] leading-[1.55] text-[#6E7E8A]">
            <strong className="mb-1 block text-[12px] font-bold text-ink-secondary">
              Aturan unggah &amp; versi
            </strong>
            Mengunggah berkas untuk pasangan kebutuhan data dan periode yang
            sudah pernah diisi otomatis membuat versi baru berstatus{' '}
            <strong className="text-ink-primary">Menunggu review</strong>{' '}
            tanpa menimpa versi sebelumnya.
          </div>

          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3.5 text-[11.5px] leading-[1.55] text-[#6E7E8A]">
            <strong className="mb-1 block text-[12px] font-bold text-ink-secondary">
              Akses bukti rahasia
            </strong>
            Pastikan berkas yang diunggah sesuai penugasan departemen PIC Anda.
            Daftar periode otomatis difilter sesuai frekuensi kebutuhan data.
          </div>
        </aside>
      </div>
    </>
  )
}

export default function NewSubmissionPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 w-full" />}>
      <UploadSubmissionForm />
    </Suspense>
  )
}
