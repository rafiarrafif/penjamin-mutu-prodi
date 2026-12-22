'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, callMultipart } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import { isCsvFile, parseCsvFile } from '@/lib/csv/csv-parser'
import {
  SubmissionSchema,
  SubmissionStatusHistoryItemSchema,
  type Submission,
  type SubmissionStatus,
  type SubmissionStatusHistoryItem,
} from '@/lib/api/schemas/submission'
import { RequirementSchema } from '@/lib/api/schemas/document'
import { ScoringMethodSchema } from '@/lib/api/schemas/scoring'
import {
  evaluateCrossRequirementMethod,
  extractCrossRefsFromFormula,
} from '@/lib/scoring/cross-requirement'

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
  requirement_name?: string
  program_code?: string
  period_label?: string
  period_year?: number
  file: File
  proof_link?: string | null
  is_secret: boolean
  is_public?: boolean
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

async function ingestAndAutoScore(params: {
  submissionId: string
  dataRequirementId: string
  periodId: string
  programId?: string
  requirementName?: string
  programCode?: string
  periodLabel?: string
  periodYear?: number
  file?: File | null
}) {
  try {
    if (params.file && isCsvFile(params.file)) {
      const parsed = await parseCsvFile(params.file)
      if (parsed.headers.length > 0 && parsed.rows.length > 0) {
        await call('/miniworld/ingest', 'CREATE', {
          submission_id: params.submissionId,
          data_requirement_id: params.dataRequirementId,
          requirement_name: params.requirementName ?? '',
          program_study_id: params.programId ?? null,
          program_code: params.programCode ?? null,
          period_id: params.periodId,
          period_label: params.periodLabel ?? null,
          default_year: params.periodYear ?? null,
          headers: parsed.headers,
          rows: parsed.rows,
        })
      }
    }
    const methodsRes = await call(
      '/scoring/methods/getalllist',
      'READ',
      { data_requirements_objective: params.dataRequirementId },
      { schema: ScoringMethodSchema },
    )
    const methods = methodsRes.data ?? []
    const normalMethods = methods.filter(
      (m) => !/\bref_[a-z0-9_]+__[A-Za-z_][A-Za-z0-9_]*\b/.test(m.formula),
    )
    const crossMethods = methods.filter((m) =>
      /\bref_[a-z0-9_]+__[A-Za-z_][A-Za-z0-9_]*\b/.test(m.formula),
    )

    await Promise.allSettled(
      normalMethods
        .filter((m) => typeof m.id === 'string' && m.id.length > 0)
        .map((m) =>
          call('/scoring/results/calculate', 'CREATE', {
            scoring_method_id: m.id,
            submission_id: params.submissionId,
          }),
        ),
    )

    if (crossMethods.length > 0) {
      const [reqsRes, subsRes] = await Promise.all([
        call('/documents/requirements/getalllist', 'READ', {}, { schema: RequirementSchema }),
        call('/submissions/getalllist', 'READ', {}, { schema: SubmissionSchema }),
      ])
      const allRequirements = reqsRes.data ?? []
      const allSubmissions = subsRes.data ?? []
      const primarySub = allSubmissions.find((s) => s.id === params.submissionId)
      const primaryCsvText =
        params.file && isCsvFile(params.file) ? await params.file.text() : undefined

      if (primarySub) {
        await Promise.allSettled(
          crossMethods.map((m) => {
            const det = extractCrossRefsFromFormula(m.formula, allRequirements)
            if (!det.hasCrossRefs) return Promise.resolve()
            return evaluateCrossRequirementMethod({
              method: m,
              primarySubmission: primarySub,
              allSubmissions,
              allRequirements,
              periodLabel: params.periodLabel,
              primaryCsvTextOverride: primaryCsvText,
            })
          }),
        )
      }
    }
  } catch {
    // Non-blocking: auto-ingest & auto-scoring run best-effort after upload
  }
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
      if (created?.id) {
        void ingestAndAutoScore({
          submissionId: created.id,
          dataRequirementId: vars.data_requirement_id,
          periodId: vars.period_id,
          programId: vars.program_id,
          requirementName: vars.requirement_name,
          programCode: vars.program_code,
          periodLabel: vars.period_label,
          periodYear: vars.period_year,
          file: vars.file,
        }).then(() => {
          void queryClient.invalidateQueries({ queryKey: ['scoring', 'results'] })
          void queryClient.invalidateQueries({ queryKey: ['miniworld'] })
        })
      }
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
    onSuccess: (res, vars) => {
      const updated = res.data[0]
      if (vars.file && updated?.data_requirement_id) {
        void ingestAndAutoScore({
          submissionId: vars.submission_id,
          dataRequirementId: updated.data_requirement_id,
          periodId: updated.period_id,
          programId: updated.program_study_id ?? updated.program_id ?? undefined,
          file: vars.file,
        }).then(() => {
          void queryClient.invalidateQueries({ queryKey: ['scoring', 'results'] })
          void queryClient.invalidateQueries({ queryKey: ['miniworld'] })
        })
      }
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
