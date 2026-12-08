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

export const SubmissionSchema = z
  .object({
    id: z.string(),
    data_requirement_id: z.string(),
    period_id: z.string(),
    account_id_submitter: z.string().nullable().optional(),
    account_id_reviewer: z.string().nullable().optional(),
    status: SubmissionStatusSchema,
    reviewer_message: z.string().nullable().optional(),
    reviewed_at: z.string().nullable().optional(),
    created_at: z.string(),
    updated_at: z.string().optional(),
    entry: DataEntrySchema.nullable().optional(),
  })
  .passthrough()

export const DownloadEntryResponseSchema = z
  .object({
    file_name: z.string(),
    file_type: z.string(),
    content_type: z.string().default('application/octet-stream'),
    file_data_base64: z.string(),
  })
  .passthrough()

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
  is_secret: z.boolean().default(false),
})

export type DataEntry = z.infer<typeof DataEntrySchema>
export type Submission = z.infer<typeof SubmissionSchema>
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
