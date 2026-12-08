import type { ZodTypeDef, z } from 'zod'
import {
  call,
  callMultipart,
  type CallOptions,
  type MultipartCallOptions,
  type OperationType,
} from '@/lib/api/client'
import type { ParsedEnvelope } from '@/lib/api/envelope'
import type { paths } from '@/types/api.generated'

export type OpenApiPath = keyof paths

export type PostEndpoint = {
  [P in OpenApiPath]: paths[P] extends { post: unknown } ? P : never
}[OpenApiPath]

type JsonRequestBody<T> = T extends {
  requestBody?: { content: { 'application/json': infer B } }
}
  ? B
  : Record<string, unknown>

export type PostRequestBody<P extends PostEndpoint> = JsonRequestBody<
  paths[P]['post']
>

type SuccessJsonResponse<T> = T extends {
  responses: { 200: { content: { 'application/json': infer R } } }
}
  ? R
  : T extends {
        responses: { 201: { content: { 'application/json': infer R } } }
      }
    ? R
    : unknown

type ExtractEnvelopeItem<R> = R extends { data?: (infer Item)[] }
  ? Item
  : R extends { data: (infer Item)[] }
    ? Item
    : unknown

export type PostResponseItem<P extends PostEndpoint> = ExtractEnvelopeItem<
  SuccessJsonResponse<paths[P]['post']>
>

export interface TypedCallOptions<TData> extends CallOptions<TData> {
  operationType?: OperationType
}

export async function apiPost<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
>(
  endpoint: P,
  body?: Omit<PostRequestBody<P>, 'operationType'> & {
    operationType?: OperationType
  },
  options: TypedCallOptions<TData> = {},
): Promise<ParsedEnvelope<TData>> {
  const { operationType, ...callOptions } = options
  const resolvedOp =
    operationType ??
    (body && 'operationType' in body ? body.operationType : undefined)

  return call<TData>(
    endpoint as string,
    resolvedOp,
    body as Record<string, unknown> | undefined,
    {
      ...callOptions,
      method: 'POST',
    },
  )
}

export async function apiMultipart<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
>(
  endpoint: P,
  formData: FormData,
  options: MultipartCallOptions<TData> = {},
): Promise<ParsedEnvelope<TData>> {
  return callMultipart<TData>(endpoint as string, formData, options)
}

export const apiClient = {
  post: apiPost,
  multipart: apiMultipart,
  rawCall: call,
}

export type TypedSchema<TData> = z.ZodType<TData, ZodTypeDef, unknown>
