import { z } from 'zod'

export const ProgramLevelSchema = z.enum([
  'S1',
  'D3',
  'D4',
  'S2',
  'FAKULTAS',
])
export const ProgramKindSchema = z.enum(['PRODI', 'FAKULTAS'])

export const ProgramSchema = z
  .object({
    id: z.string(),
    code: z.string().nullable().optional(),
    sortname: z.string().nullable().optional(),
    slug: z.string().nullable().optional(),
    name: z.string(),
    level: ProgramLevelSchema.or(z.string()).default('S1'),
    kind: ProgramKindSchema.default('PRODI'),
    is_active: z.boolean().default(true),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()
  .transform((d) => {
    const resolvedCode =
      d.code?.trim() ||
      d.sortname?.trim() ||
      d.slug?.trim()?.toUpperCase() ||
      d.level ||
      'PRODI'
    return {
      ...d,
      code: resolvedCode,
    }
  })

export type Program = z.infer<typeof ProgramSchema>
export type ProgramStudy = Program

export const ProgramFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Kode / singkatan prodi minimal 2 karakter')
    .max(32, 'Kode prodi maksimal 32 karakter')
    .regex(/^[A-Za-z0-9_-]+$/, 'Gunakan huruf, angka, tanda hubung, atau garis bawah'),
  slug: z.string().trim().optional(),
  sortname: z.string().trim().optional(),
  name: z
    .string()
    .trim()
    .min(2, 'Nama program studi wajib diisi')
    .max(255, 'Nama program studi maksimal 255 karakter'),
  level: ProgramLevelSchema.default('S1'),
  kind: ProgramKindSchema.default('PRODI'),
  is_active: z.boolean().default(true),
})

export type ProgramFormInput = z.input<typeof ProgramFormSchema>
export type ProgramFormValues = z.output<typeof ProgramFormSchema>

export const ProgramMemberSchema = z
  .object({
    account_id: z.string(),
    program_id: z.string(),
    fullname: z.string().optional(),
    email: z.string().optional(),
    role: z.string().optional(),
    program_code: z.string().optional(),
    program_name: z.string().optional(),
    created_at: z.string().optional(),
  })
  .passthrough()

export type ProgramMember = z.infer<typeof ProgramMemberSchema>

export const ProgramRequirementSchema = z
  .object({
    program_id: z.string(),
    requirement_id: z.string(),
    is_active: z.boolean().default(true),
    program_code: z.string().optional(),
    program_name: z.string().optional(),
    requirement_name: z.string().optional(),
  })
  .passthrough()

export type ProgramRequirement = z.infer<typeof ProgramRequirementSchema>

export const CoverageStatusSchema = z.enum([
  'belum',
  'menunggu_review',
  'accept',
  'revision',
  'reject',
])

export type CoverageStatus = z.infer<typeof CoverageStatusSchema>

export const CoverageItemSchema = z
  .object({
    program_id: z.string(),
    program_code: z.string().optional(),
    program_name: z.string(),
    requirement_id: z.string(),
    requirement_name: z.string(),
    period_id: z.string(),
    period_label: z.string().optional(),
    end_date: z.string().nullable().optional(),
    submission_id: z.string().nullable().optional(),
    version: z.number().nullable().optional(),
    is_late: z.boolean().default(false),
    coverage_status: CoverageStatusSchema.or(z.string()),
  })
  .passthrough()

export type CoverageItem = z.infer<typeof CoverageItemSchema>
