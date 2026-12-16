'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, callMultipart } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import {
  SubmissionSchema,
  SubmissionStatusHistoryItemSchema,
  type Submission,
  type SubmissionStatus,
  type SubmissionStatusHistoryItem,
} from '@/lib/api/schemas/submission'

export const SUBMISSIONS_KEY = ['submissions'] as const
export const REVIEW_QUEUE_KEY = ['submissions', 'review-queue'] as const
export const submissionKey = (id: string) => ['submission', id] as const
export const submissionHistoryKey = (reqId: string, periodId: string) =>
  ['history', reqId, periodId] as const

export interface SubmissionFilter {
  data_requirement_id?: string
  period_id?: string
  program_id?: string
  status?: SubmissionStatus
}

export interface SubmissionsQueryMeta {
  isServerError: boolean
}

export function useSubmissionsQuery(filter?: SubmissionFilter) {
  return useQuery({
    queryKey: [...SUBMISSIONS_KEY, filter ?? {}],
    retry: false,
    queryFn: async (): Promise<Submission[]> => {
      const body: Record<string, unknown> = {}
      if (filter?.data_requirement_id) {
        body.data_requirement_id = filter.data_requirement_id
      }
      if (filter?.period_id) {
        body.period_id = filter.period_id
      }
      if (filter?.program_id) {
        body.program_id = filter.program_id
        body.program_study_id = filter.program_id
      }
      if (filter?.status) {
        body.status = filter.status
      }
      const res = await call('/submissions/getalllist', 'READ', body, {
        schema: SubmissionSchema,
      })
      return res.data
    },
  })
}

export function useReviewQueueQuery(enabled: boolean) {
  return useQuery({
    queryKey: REVIEW_QUEUE_KEY,
    enabled,
    retry: false,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<Submission[]> => {
      try {
        const res = await call(
          '/submissions/getalllist',
          'READ',
          { status: 'hold' },
          { schema: SubmissionSchema },
        )
        return res.data
      } catch (err) {
        if (err instanceof ApiError && err.status >= 500) {
          return []
        }
        throw err
      }
    },
  })
}

export function useSubmissionDetailQuery(submissionId: string) {
  return useQuery({
    queryKey: submissionKey(submissionId),
    enabled: Boolean(submissionId),
    retry: false,
    queryFn: async () => {
      const res = await call(
        '/submissions/getspecific',
        'READ',
        { submission_id: submissionId },
        { schema: SubmissionSchema },
      )
      return res.data[0] ?? null
    },
  })
}

export function useSubmissionHistoryQuery(
  dataRequirementId?: string,
  periodId?: string,
) {
  return useQuery({
    queryKey: submissionHistoryKey(
      dataRequirementId ?? '',
      periodId ?? '',
    ),
    enabled: Boolean(dataRequirementId && periodId),
    queryFn: async () => {
      const res = await call(
        '/submissions/history',
        'READ',
        {
          data_requirement_id: dataRequirementId,
          period_id: periodId,
        },
        { schema: SubmissionSchema },
      )
      return res.data
    },
  })
}

export interface UploadSubmissionVars {
  data_requirement_id: string
  period_id: string
  program_id?: string
  file: File
  proof_link?: string | null
  is_secret: boolean
  is_public?: boolean
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export function useUploadSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: UploadSubmissionVars) => {
      const formData = new FormData()
      formData.append('operationType', 'CREATE')
      formData.append('data_requirement_id', vars.data_requirement_id)
      formData.append('period_id', vars.period_id)
      if (vars.program_id) {
        formData.append('program_id', vars.program_id)
        formData.append('program_study_id', vars.program_id)
      }
      formData.append('file', vars.file)
      formData.append('is_secret', String(vars.is_secret))
      formData.append('is_public', String(Boolean(vars.is_public)))
      if (vars.proof_link && vars.proof_link.trim()) {
        formData.append('proof_link', vars.proof_link.trim())
      }

      return callMultipart('/submissions/', formData, {
        schema: SubmissionSchema,
        onProgress: vars.onProgress,
        signal: vars.signal,
      })
    },
    onSuccess: (res, vars) => {
      const created = res.data[0]
      void queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY })
      void queryClient.invalidateQueries({ queryKey: REVIEW_QUEUE_KEY })
      if (created?.id) {
        void queryClient.invalidateQueries({
          queryKey: submissionKey(created.id),
        })
      }
      void queryClient.invalidateQueries({
        queryKey: submissionHistoryKey(
          vars.data_requirement_id,
          vars.period_id,
        ),
      })
    },
  })
}

export interface ReviewSubmissionVars {
  submission_id: string
  status: 'accept' | 'reject' | 'revision'
  reviewer_message?: string
  data_requirement_id?: string
  period_id?: string
}

export function useReviewSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: ReviewSubmissionVars) =>
      call(
        '/submissions/review',
        'UPDATE',
        {
          submission_id: vars.submission_id,
          status: vars.status,
          ...(vars.reviewer_message
            ? { reviewer_message: vars.reviewer_message }
            : {}),
        },
        { schema: SubmissionSchema },
      ),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY })
      void queryClient.invalidateQueries({ queryKey: REVIEW_QUEUE_KEY })
      void queryClient.invalidateQueries({
        queryKey: submissionKey(vars.submission_id),
      })
      if (vars.data_requirement_id && vars.period_id) {
        void queryClient.invalidateQueries({
          queryKey: submissionHistoryKey(
            vars.data_requirement_id,
            vars.period_id,
          ),
        })
      }
    },
  })
}

export interface EditSubmissionVars {
  submission_id: string
  file?: File | null
  is_secret?: boolean
  is_public?: boolean
  proof_link?: string | null
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export function useEditSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: EditSubmissionVars) => {
      const formData = new FormData()
      formData.append('operationType', 'UPDATE')
      formData.append('submission_id', vars.submission_id)
      if (vars.file) {
        formData.append('file', vars.file)
      }
      if (typeof vars.is_secret === 'boolean') {
        formData.append('is_secret', String(vars.is_secret))
      }
      if (typeof vars.is_public === 'boolean') {
        formData.append('is_public', String(vars.is_public))
      }
      if (vars.proof_link !== undefined) {
        formData.append('proof_link', vars.proof_link?.trim() ?? '')
      }
      return callMultipart('/submissions/edit', formData, {
        schema: SubmissionSchema,
        onProgress: vars.onProgress,
        signal: vars.signal,
      })
    },
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY })
      void queryClient.invalidateQueries({ queryKey: REVIEW_QUEUE_KEY })
      void queryClient.invalidateQueries({
        queryKey: submissionKey(vars.submission_id),
      })
    },
  })
}

export function useDeleteSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (submissionId: string) =>
      call('/submissions/delete', 'DELETE', { submission_id: submissionId }),
    onSuccess: (_res, submissionId) => {
      void queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY })
      void queryClient.invalidateQueries({ queryKey: REVIEW_QUEUE_KEY })
      void queryClient.invalidateQueries({
        queryKey: submissionKey(submissionId),
      })
    },
  })
}

export function useSubmissionStatusHistoryQuery(filters?: {
  submission_id?: string
  requirement_id?: string
  period_id?: string
  program_id?: string
}) {
  return useQuery<SubmissionStatusHistoryItem[]>({
    queryKey: ['submissions', 'status-history', filters ?? {}],
    enabled: Boolean(
      filters?.submission_id ||
        (filters?.requirement_id && filters?.period_id),
    ),
    queryFn: async () => {
      try {
        const res = await call(
          '/logs/actions/getall',
          'READ',
          {
            table_name: 'data_submissions',
            ...(filters?.submission_id
              ? { table_id_related: filters.submission_id }
              : {}),
            page: 1,
            limit: 50,
          },
          {
            schema: SubmissionStatusHistoryItemSchema,
          },
        )
        return res.data
      } catch {
        const res = await call('/submissions/history', 'READ', filters ?? {}, {
          schema: SubmissionStatusHistoryItemSchema,
        })
        return res.data
      }
    },
  })
}
