import { z } from 'zod'

export const DepartmentSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string().nullable().optional(),
    active_member_count: z.coerce.number().nullable().optional(),
    active_pic_assignment_count: z.coerce.number().nullable().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough()

export const DepartmentActiveMemberSchema = z
  .object({
    account_id: z.string(),
    fullname: z.string(),
    start_date: z.string(),
  })
  .passthrough()

export const AssignedRequirementSummarySchema = z
  .object({
    id: z.string(),
    name: z.string(),
  })
  .passthrough()

export const DepartmentDetailSchema = DepartmentSchema.extend({
  active_members: z.array(DepartmentActiveMemberSchema).optional(),
  assigned_data_requirements: z
    .array(AssignedRequirementSummarySchema)
    .optional(),
}).passthrough()

export const DepartmentMemberSchema = z
  .object({
    account_id: z.string(),
    fullname: z.string(),
    email: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v ?? ''),
    start_date: z.string(),
    end_date: z.string().nullable().optional().default(null),
  })
  .passthrough()

export const CreateDepartmentFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama departemen wajib diisi')
    .max(115, 'Maksimal 115 karakter'),
  description: z
    .string()
    .trim()
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
})

export const AssignMemberFormSchema = z.object({
  account_id: z.string().trim().uuid('Account ID harus berupa UUID yang valid'),
  start_date: z.string().optional().or(z.literal('')),
})

export const AssignPicFormSchema = z.object({
  data_requirement_id: z
    .string()
    .trim()
    .uuid('Kebutuhan data harus dipilih'),
})

export type Department = z.infer<typeof DepartmentSchema>
export type DepartmentDetail = z.infer<typeof DepartmentDetailSchema>
export type DepartmentMember = z.infer<typeof DepartmentMemberSchema>
export type CreateDepartmentFormValues = z.infer<
  typeof CreateDepartmentFormSchema
>
export type AssignMemberFormValues = z.infer<typeof AssignMemberFormSchema>
export type AssignPicFormValues = z.infer<typeof AssignPicFormSchema>
