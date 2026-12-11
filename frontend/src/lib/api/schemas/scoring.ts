import { z } from 'zod'

// ── Scoring Method ──────────────────────────────────────────────────────────
// Sesuai OpenAPI terdeploy: required fields id, data_requirements_objective,
// name, formula, success_rate, description, created_at, objective_requirement_name

export const ScoringMethodSchema = z
  .object({
    id: z.string(),
    data_requirements_objective: z.string().optional(),
    // OpenAPI terdeploy menambahkan field ini (nama requirement langsung di respons)
    objective_requirement_name: z.string().optional(),
    name: z.string(),
    formula: z.string(),
    // success_rate bertipe string | null di OpenAPI terdeploy
    success_rate: z
      .union([z.string(), z.coerce.number()])
      .nullable()
      .optional(),
    description: z.string().nullable().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

export type ScoringMethod = z.infer<typeof ScoringMethodSchema>

// ── Scoring Result ──────────────────────────────────────────────────────────
// OpenAPI terdeploy: key komposit submission_id + scoring_method_id (tidak ada id),
// status enum: 'loading' | 'failed' | 'complete',
// result: string | null,
// embed: method (id, name, success_rate) + submission (id, data_requirement_id, period_id, status)

export const ScoringResultStatusSchema = z.enum(['loading', 'failed', 'complete'])

export const ScoringResultSchema = z
  .object({
    // Key komposit — tidak ada field `id` di OpenAPI terdeploy
    submission_id: z.string(),
    scoring_method_id: z.string(),
    // result bertipe string | null di OpenAPI (bukan number)
    result: z.string().nullable().optional(),
    status: ScoringResultStatusSchema.or(z.string()),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
    // Embed objects dari OpenAPI terdeploy
    method: z
      .object({
        id: z.string(),
        name: z.string(),
        success_rate: z.string().nullable().optional(),
      })
      .optional(),
    submission: z
      .object({
        id: z.string(),
        data_requirement_id: z.string(),
        period_id: z.string(),
        status: z.string(),
      })
      .optional(),
  })
  .passthrough()

export type ScoringResult = z.infer<typeof ScoringResultSchema>

// ── Form Schemas ─────────────────────────────────────────────────────────────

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
    .union([z.literal(''), z.coerce.number().min(0).max(100)])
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

export type CalculateScoringFormValues = z.infer<typeof CalculateScoringFormSchema>
