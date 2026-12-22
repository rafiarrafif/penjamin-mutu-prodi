import { z } from 'zod'

export const ScoringMethodSchema = z
  .object({
    id: z.string(),
    data_requirements_objective: z.string().optional(),
    dataRequirementsObjective: z.string().optional(),
    name: z.string(),
    formula: z.string(),
    success_rate: z.coerce.number().nullable().optional(),
    successRate: z.coerce.number().nullable().optional(),
    target_unit: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

export type ScoringMethod = z.infer<typeof ScoringMethodSchema>

export const ScoringResultStatusSchema = z.enum([
  'loading',
  'finished',
  'failed',
])

export const ScoringSourceSchema = z.enum(['AUTO', 'MANUAL', 'OVERRIDE'])
export const ScoringApprovalStatusSchema = z.enum(['DRAFT', 'FINAL'])
export const ScoringCommentKindSchema = z.enum([
  'CATATAN',
  'PERTANYAAN',
  'KEPUTUSAN',
])
export const ScoringHistoryEventSchema = z.enum([
  'CALCULATED',
  'RECALCULATED',
  'MANUAL_SET',
  'OVERRIDDEN',
  'FINALIZED',
  'CANCELLED',
])

export const ScoringResultSchema = z
  .object({
    id: z.string().optional(),
    submission_id: z.string().optional(),
    submissionId: z.string().optional(),
    scoring_method_id: z.string().optional(),
    scoringMethodId: z.string().optional(),
    data_requirement_id: z.string().optional(),
    program_study_id: z.string().nullable().optional(),
    program_id: z.string().nullable().optional(),
    program_code: z.string().nullable().optional(),
    program_name: z.string().nullable().optional(),
    period_id: z.string().nullable().optional(),
    account_id_assigned: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    status: ScoringResultStatusSchema.or(ScoringApprovalStatusSchema).or(
      z.string(),
    ),
    source: ScoringSourceSchema.optional(),
    score: z.coerce.number().nullable().optional(),
    auto_score: z.coerce.number().nullable().optional(),
    manual_score: z.union([z.number(), z.string()]).nullable().optional(),
    final_score: z.union([z.number(), z.string()]).nullable().optional(),
    manual_reason: z.string().nullable().optional(),
    scored_by_id: z.string().nullable().optional(),
    scored_at: z.string().nullable().optional(),
    is_provisional: z.boolean().optional(),
    result: z.unknown().optional(),
    error_message: z.string().nullable().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

export type ScoringResult = z.infer<typeof ScoringResultSchema>

export const ScoringMethodFormSchema = z.object({
  data_requirements_objective: z
    .string()
    .min(1, 'Kebutuhan data target wajib dipilih.'),
  name: z
    .string()
    .trim()
    .min(1, 'Nama metode wajib diisi.')
    .max(255, 'Nama metode maksimal 255 karakter.'),
  formula: z
    .string()
    .trim()
    .min(1, 'Formula wajib diisi.')
    .max(2000, 'Formula maksimal 2000 karakter.'),
  success_rate: z
    .union([
      z.coerce
        .number()
        .int('Target harus berupa bilangan bulat (integer), misalnya 80 atau 5000000.')
        .min(0, 'Target minimal 0'),
      z.literal(''),
    ])
    .optional(),
  target_unit: z.string().max(32).optional(),
  description: z
    .string()
    .max(255, 'Deskripsi maksimal 255 karakter.')
    .optional(),
})

export type ScoringMethodFormInput = z.input<typeof ScoringMethodFormSchema>
export type ScoringMethodFormValues = z.output<typeof ScoringMethodFormSchema>

export const CalculateScoringFormSchema = z.object({
  scoring_method_id: z.string().min(1, 'Metode scoring wajib dipilih.'),
  submission_id: z.string().min(1, 'Submission wajib dipilih.'),
})

export type CalculateScoringFormValues = z.infer<
  typeof CalculateScoringFormSchema
>

export const ManualScoreFormSchema = z.object({
  manual_score: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => v.length >= 1, 'Hasil / skor manual wajib diisi')
    .refine((v) => v.length <= 255, 'Hasil / skor manual maksimal 255 karakter'),
  manual_reason: z
    .string()
    .trim()
    .min(3, 'Deskripsi / alasan scoring manual wajib diisi (min. 3 karakter)')
    .max(500, 'Deskripsi maksimal 500 karakter'),
})

export type ManualScoreFormValues = z.infer<typeof ManualScoreFormSchema>

export const ScoringCommentSchema = z
  .object({
    id: z.string(),
    result_id: z.string(),
    parent_id: z.string().nullable().optional(),
    author_id: z.string(),
    author_name: z.string().optional(),
    kind: ScoringCommentKindSchema.or(z.string()),
    body: z.string(),
    created_at: z.string(),
    edited_at: z.string().nullable().optional(),
    deleted_at: z.string().nullable().optional(),
  })
  .passthrough()

export type ScoringComment = z.infer<typeof ScoringCommentSchema>

export const ScoringCommentFormSchema = z.object({
  kind: ScoringCommentKindSchema.default('CATATAN'),
  body: z
    .string()
    .trim()
    .min(1, 'Isi komentar wajib diisi')
    .max(2000, 'Komentar maksimal 2000 karakter'),
})

export type ScoringCommentFormValues = z.infer<typeof ScoringCommentFormSchema>

export const ScoringResultHistoryItemSchema = z
  .object({
    id: z.string(),
    result_id: z.string(),
    event: ScoringHistoryEventSchema.or(z.string()),
    old_score: z.coerce.number().nullable().optional(),
    new_score: z.coerce.number().nullable().optional(),
    actor_id: z.string(),
    actor_name: z.string().nullable().optional(),
    reason: z.string().nullable().optional(),
    created_at: z.string(),
  })
  .passthrough()

export type ScoringResultHistoryItem = z.infer<
  typeof ScoringResultHistoryItemSchema
>
