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
    description: z.string().nullable().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

export type ScoringMethod = z.infer<typeof ScoringMethodSchema>

export const ScoringResultStatusSchema = z.enum([
  'loading',
  'finish',
  'finished',
  'error',
  'failed',
  'aborted',
])

export const ScoringResultSchema = z
  .object({
    id: z.string().optional(),
    data_submission_id: z.string().optional(),
    dataSubmissionId: z.string().optional(),
    submission_id: z.string().optional(),
    submissionId: z.string().optional(),
    scoring_method_id: z.string().optional(),
    scoringMethodId: z.string().optional(),
    period_id: z.string().optional(),
    periodId: z.string().optional(),
    data_requirement_id: z.string().optional(),
    status: ScoringResultStatusSchema.or(z.string()),
    score: z.coerce.number().nullable().optional(),
    result: z.union([z.string(), z.number()]).nullable().optional(),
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
    .union([z.coerce.number().min(0).max(100), z.literal('')])
    .optional(),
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
