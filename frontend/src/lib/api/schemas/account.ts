import { z } from 'zod'
import { CreatableRoleSchema, SexSchema } from './session'

export const CreateAccountFormSchema = z.object({
  fullname: z
    .string()
    .trim()
    .min(1, 'Nama lengkap wajib diisi')
    .max(255, 'Maksimal 255 karakter'),
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(255, 'Maksimal 255 karakter'),
  role: CreatableRoleSchema,
  sex: SexSchema,
  phone_no: z
    .string()
    .trim()
    .max(15, 'Maksimal 15 karakter')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
})

export const EditFromAdminFormSchema = z.object({
  account_id: z.string().trim().min(1, 'Account ID wajib diisi'),
  fullname: z
    .string()
    .trim()
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
  role: CreatableRoleSchema.optional().or(z.literal('')),
  sex: z
    .string()
    .trim()
    .max(6, 'Maksimal 6 karakter')
    .optional()
    .or(z.literal('')),
  phone_no: z
    .string()
    .trim()
    .max(15, 'Maksimal 15 karakter')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
})

export const DeleteFromAdminFormSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(255, 'Maksimal 255 karakter'),
  confirmEmail: z.string().trim(),
})

export const ApprovalProvisionFormSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(255, 'Maksimal 255 karakter'),
})

export const SelfEditFormSchema = z.object({
  fullname: z
    .string()
    .trim()
    .min(1, 'Nama lengkap wajib diisi')
    .max(255, 'Maksimal 255 karakter'),
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(255, 'Maksimal 255 karakter'),
  sex: z.string().trim().max(6, 'Maksimal 6 karakter'),
  phone_no: z
    .string()
    .trim()
    .max(15, 'Maksimal 15 karakter')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(255, 'Maksimal 255 karakter')
    .optional()
    .or(z.literal('')),
  role: CreatableRoleSchema.optional(),
})

export type CreateAccountFormValues = z.infer<typeof CreateAccountFormSchema>
export type EditFromAdminFormValues = z.infer<typeof EditFromAdminFormSchema>
export type ApprovalProvisionFormValues = z.infer<
  typeof ApprovalProvisionFormSchema
>
export type SelfEditFormValues = z.infer<typeof SelfEditFormSchema>
