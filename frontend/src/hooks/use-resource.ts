'use client'

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { useToast } from '@/components/ui/toast'
import { normalizeApiError } from '@/lib/adapters/payload'
import {
  apiPost,
  type PostEndpoint,
  type PostRequestBody,
  type PostResponseItem,
  type TypedSchema,
} from '@/lib/api-client'
import type { OperationType } from '@/lib/api/client'
import type { ParsedEnvelope } from '@/lib/api/envelope'

export interface UseResourceListOptions<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
> {
  queryKey: QueryKey
  endpoint: P
  body?: Omit<PostRequestBody<P>, 'operationType'>
  schema?: TypedSchema<TData>
  enabled?: boolean
  staleTime?: number
}

export function useResourceList<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
>({
  queryKey,
  endpoint,
  body,
  schema,
  enabled = true,
  staleTime = 60_000,
}: UseResourceListOptions<P, TData>) {
  return useQuery({
    queryKey,
    enabled,
    staleTime,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<TData[]> => {
      const res = await apiPost<P, TData>(endpoint, body, {
        operationType: 'READ',
        schema,
      })
      return res.data
    },
  })
}

export interface UseResourceMutationOptions<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
  TVariables extends Record<string, unknown> = Omit<
    PostRequestBody<P>,
    'operationType'
  >,
> {
  endpoint: P
  operationType: OperationType
  invalidateKeys?: QueryKey[]
  schema?: TypedSchema<TData>
  showSuccessToast?: boolean
  showErrorToast?: boolean
  onSuccess?: (
    res: ParsedEnvelope<TData>,
    variables: TVariables,
  ) => void | Promise<void>
}

export function useResourceMutation<
  P extends PostEndpoint,
  TData = PostResponseItem<P>,
  TVariables extends Record<string, unknown> = Omit<
    PostRequestBody<P>,
    'operationType'
  >,
>({
  endpoint,
  operationType,
  invalidateKeys = [],
  schema,
  showSuccessToast = true,
  showErrorToast = true,
  onSuccess,
}: UseResourceMutationOptions<P, TData, TVariables>) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: async (variables: TVariables): Promise<ParsedEnvelope<TData>> => {
      return apiPost<P, TData>(
        endpoint,
        variables as unknown as Omit<PostRequestBody<P>, 'operationType'>,
        {
          operationType,
          schema,
        },
      )
    },
    onSuccess: async (res, variables) => {
      for (const key of invalidateKeys) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
      if (showSuccessToast) {
        showToast({
          variant: 'success',
          title: res.message.title || 'Berhasil',
          description: res.message.description,
        })
      }
      if (onSuccess) {
        await onSuccess(res, variables)
      }
    },
    onError: (err) => {
      if (!showErrorToast) return
      const normalized = normalizeApiError(err)
      showToast({
        variant: 'error',
        title: normalized.title,
        description: normalized.description,
      })
    },
  })
}
