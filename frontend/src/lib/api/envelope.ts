import { z } from 'zod'
import { ApiError } from './errors'

const ApiMessageSchema = z.object({
  title: z.string().default(''),
  description: z.string().default(''),
})

const SuccessEnvelopeSchema = z.object({
  success: z.literal(true),
  status: z.number(),
  message: ApiMessageSchema,
  data: z.array(z.unknown()).optional(),
})

const ErrorEnvelopeSchema = z.object({
  success: z.literal(false),
  status: z.number().optional(),
  message: ApiMessageSchema.optional(),
  errors: z.array(z.unknown()).optional(),
})

export interface ParsedEnvelope<T> {
  status: number
  message: { title: string; description: string }
  data: T[]
}

export function parseApiEnvelope<T>(
  raw: unknown,
  httpStatus: number,
  itemSchema?: z.ZodType<T, z.ZodTypeDef, unknown>,
): ParsedEnvelope<T> {
  const successParsed = SuccessEnvelopeSchema.safeParse(raw)
  if (successParsed.success && httpStatus >= 200 && httpStatus < 300) {
    const rawItems = successParsed.data.data ?? []
    const data: T[] = itemSchema
      ? rawItems.map((item) => itemSchema.parse(item))
      : (rawItems as T[])
    return {
      status: successParsed.data.status,
      message: successParsed.data.message,
      data,
    }
  }

  const errorParsed = ErrorEnvelopeSchema.safeParse(raw)
  if (errorParsed.success) {
    throw new ApiError({
      status: errorParsed.data.status ?? httpStatus,
      title: errorParsed.data.message?.title || 'Permintaan gagal',
      description:
        errorParsed.data.message?.description ||
        'Terjadi kesalahan saat memproses permintaan.',
      errors: errorParsed.data.errors ?? [],
    })
  }

  throw new ApiError({
    status: httpStatus || 500,
    title: 'Respons server tidak valid',
    description:
      'Format respons dari server tidak sesuai dengan kontrak API yang diharapkan.',
    errors: [],
  })
}
