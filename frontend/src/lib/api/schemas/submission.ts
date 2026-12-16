import { z } from 'zod'

export const MAX_FILE_SIZE_BYTES = 10_485_760 // 10 MB

export const SubmissionStatusSchema = z.enum([
  'hold',
  'accept',
  'reject',
  'revision',
])

export type SubmissionStatus = z.infer<typeof SubmissionStatusSchema>

export const DataEntrySchema = z
  .object({
    id: z.string(),
    file_name: z.string(),
    file_type: z.string(),
    file_size_bytes: z.number(),
    is_secret: z.boolean().default(false),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

const StudyInfoSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    slug: z.string().optional(),
    sortname: z.string().nullable().optional(),
    level: z.string().nullable().optional(),
  })
  .passthrough()

export const SubmissionSchema = z
  .object({
    id: z.string(),
    data_requirement_id: z.string(),
    period_id: z.string(),
    program_study_id: z.string().nullable().optional(),
    program_id: z.string().nullable().optional(),
    program_code: z.string().nullable().optional(),
    program_name: z.string().nullable().optional(),
    study: StudyInfoSchema.nullable().optional(),
    program_study: StudyInfoSchema.nullable().optional(),
    version: z.coerce.number().int().min(1).default(1),
    is_late: z.boolean().default(false),
    is_public: z.boolean().optional(),
    account_id_submitter: z.string().nullable().optional(),
    account_id_reviewer: z.string().nullable().optional(),
    status: SubmissionStatusSchema,
    reviewer_message: z.string().nullable().optional(),
    reviewed_at: z.string().nullable().optional(),
    created_at: z.string(),
    updated_at: z.string().optional(),
    proof_link: z.string().nullable().optional(),
    entry: DataEntrySchema.nullable().optional(),
  })
  .passthrough()
  .transform((d) => {
    const studyObj = d.study ?? d.program_study
    const resolvedProgramId =
      d.program_study_id ?? d.program_id ?? studyObj?.id ?? null
    const resolvedProgramCode =
      d.program_code ?? studyObj?.sortname ?? studyObj?.slug ?? null
    const resolvedProgramName = d.program_name ?? studyObj?.name ?? null
    return {
      ...d,
      program_study_id: resolvedProgramId,
      program_id: d.program_id ?? resolvedProgramId,
      program_code: resolvedProgramCode,
      program_name: resolvedProgramName,
      program_study: d.program_study ?? d.study ?? null,
    }
  })

export const SubmissionStatusHistoryItemSchema = z
  .object({
    id: z.string(),
    submission_id: z.string().optional(),
    table_id_related: z.string().optional(),
    table_name: z.string().optional(),
    action: z.string().optional(),
    description: z.string().nullable().optional(),
    program_study_id: z.string().nullable().optional(),
    program_id: z.string().nullable().optional(),
    version: z.coerce.number().int().optional(),
    is_late: z.boolean().optional(),
    from_status: z.string().nullable().optional(),
    to_status: SubmissionStatusSchema.or(z.string()).optional(),
    actor_id: z.string().optional(),
    account_id_related: z.string().optional(),
    actor_name: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
    is_backfill: z.boolean().default(false),
    created_at: z.string(),
  })
  .passthrough()

export const DownloadEntryResponseSchema = z
  .object({
    file_name: z.string().optional(),
    fileName: z.string().optional(),
    file_type: z.string().optional(),
    fileType: z.string().optional(),
    content_type: z.string().optional(),
    contentType: z.string().optional(),
    file_data_base64: z.string().optional(),
    file_data: z.string().optional(),
    base64: z.string().optional(),
  })
  .passthrough()
  .transform((d) => ({
    file_name: d.file_name ?? d.fileName ?? 'dokumen-simutu',
    file_type: d.file_type ?? d.fileType ?? '',
    content_type: d.content_type ?? d.contentType ?? 'application/octet-stream',
    file_data_base64: d.file_data_base64 ?? d.file_data ?? d.base64 ?? '',
  }))

export const SetEntrySecretResponseSchema = z
  .object({
    entry_id: z.string(),
    is_secret: z.boolean(),
  })
  .passthrough()

export const ReviewSubmissionFormSchema = z
  .object({
    status: z.enum(['accept', 'reject', 'revision']),
    reviewer_message: z
      .string()
      .trim()
      .max(255, 'Catatan reviewer maksimal 255 karakter')
      .optional()
      .or(z.literal('')),
  })
  .refine(
    (values) =>
      !['reject', 'revision'].includes(values.status) ||
      Boolean(values.reviewer_message?.trim()),
    {
      path: ['reviewer_message'],
      message:
        'Catatan reviewer wajib diisi untuk status Ditolak atau Perlu Revisi.',
    },
  )

export const CreateSubmissionFormSchema = z.object({
  data_requirement_id: z.string().min(1, 'Kebutuhan data wajib dipilih'),
  period_id: z.string().min(1, 'Periode pelaporan wajib dipilih'),
  program_study_id: z.string().optional(),
  program_id: z.string().optional(),
  proof_link: z
    .string()
    .trim()
    .max(2048, 'Tautan bukti maksimal 2048 karakter')
    .refine(
      (val) => val === '' || /^https?:\/\/.+/i.test(val),
      'Tautan bukti harus berupa URL valid (diawali http:// atau https://)',
    )
    .optional()
    .or(z.literal('')),
  is_secret: z.boolean().default(false),
  is_public: z.boolean().default(false),
})

export type DataEntry = z.infer<typeof DataEntrySchema>
export type Submission = z.infer<typeof SubmissionSchema>
export type SubmissionStatusHistoryItem = z.infer<
  typeof SubmissionStatusHistoryItemSchema
>
export type DownloadEntryResponse = z.infer<typeof DownloadEntryResponseSchema>
export type SetEntrySecretResponse = z.infer<
  typeof SetEntrySecretResponseSchema
>
export type ReviewSubmissionFormValues = z.infer<
  typeof ReviewSubmissionFormSchema
>
export type CreateSubmissionFormValues = z.infer<
  typeof CreateSubmissionFormSchema
>
