import { z } from 'zod'

export const RoleSchema = z.enum([
  'director',
  'admin',
  'verificator',
  'verifier',
  'lecturer',
])

export const CreatableRoleSchema = z.enum([
  'director',
  'admin',
  'verificator',
  'lecturer',
])

export const SexSchema = z.enum(['male', 'female'])

export const AccountSchema = z
  .object({
    id: z.string(),
    sub: z.string().nullable().optional(),
    fullname: z.string(),
    nip: z.string().nullable().optional(),
    email: z.string(),
    profilePicture: z.string().nullable().optional(),
    profile_picture: z.string().nullable().optional(),
    role: z.string(),
    sex: z.string().optional().default('male'),
    phoneNo: z.string().nullable().optional(),
    phone_no: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    isVerified: z.boolean().optional(),
    is_verified: z.boolean().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    deletedAt: z.string().nullable().optional(),
  })
  .passthrough()
  .transform((data) => ({
    ...data,
    ...(data.profilePicture !== undefined || data.profile_picture !== undefined
      ? { profilePicture: data.profilePicture ?? data.profile_picture ?? null }
      : {}),
    ...(data.phoneNo !== undefined || data.phone_no !== undefined
      ? { phoneNo: data.phoneNo ?? data.phone_no ?? null }
      : {}),
    isVerified: data.isVerified ?? data.is_verified ?? true,
  }))

export const CurrentSessionDataSchema = z
  .object({
    session_id: z.string().optional(),
    sessionId: z.string().optional(),
    account: AccountSchema.optional(),
    id: z.string().optional(),
    email: z.string().optional(),
    fullname: z.string().optional(),
    role: z.string().optional(),
  })
  .passthrough()

export type Account = z.infer<typeof AccountSchema>
export type CurrentSessionData = z.infer<typeof CurrentSessionDataSchema>
export type CreatableRole = z.infer<typeof CreatableRoleSchema>
export type SexType = z.infer<typeof SexSchema>
