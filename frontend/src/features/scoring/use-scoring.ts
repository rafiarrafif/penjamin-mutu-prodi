'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  ScoringCommentSchema,
  ScoringMethodSchema,
  ScoringResultHistoryItemSchema,
  ScoringResultSchema,
  type ScoringComment,
  type ScoringMethod,
  type ScoringResult,
  type ScoringResultHistoryItem,
} from '@/lib/api/schemas/scoring'

export const SCORING_KEYS = {
  methods: ['scoring', 'methods'] as const,
  results: ['scoring', 'results'] as const,
  v2Results: (filters?: Record<string, unknown>) =>
    ['scoring', 'results', 'v2', filters ?? {}] as const,
  comments: (resultId: string) => ['scoring', 'comments', resultId] as const,
  history: (resultId?: string) =>
    ['scoring', 'history', resultId || 'all'] as const,
}

export function useScoringMethodsQuery(dataRequirementsObjective?: string) {
  return useQuery<ScoringMethod[]>({
    queryKey: [
      ...SCORING_KEYS.methods,
      dataRequirementsObjective || 'all',
    ] as const,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await call(
        '/scoring/methods/getalllist',
        'READ',
        dataRequirementsObjective
          ? { data_requirements_objective: dataRequirementsObjective }
          : {},
        { schema: ScoringMethodSchema },
      )
      return res.data
    },
  })
}

export function useScoringResultsQuery(filters?: {
  submission_id?: string
  scoring_method_id?: string
  data_requirement_id?: string
  status?: 'loading' | 'finished' | 'failed'
}) {
  return useQuery<ScoringResult[]>({
    queryKey: [...SCORING_KEYS.results, filters ?? {}] as const,
    staleTime: 15_000,
    queryFn: async () => {
      const res = await call(
        '/scoring/results/getalllist',
        'READ',
        filters ?? {},
        { schema: ScoringResultSchema },
      )
      return res.data
    },
  })
}

export function useCreateScoringMethodMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      call('/scoring/methods/', 'CREATE', body, {
        schema: ScoringMethodSchema,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useEditScoringMethodMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      call('/scoring/methods/edit', 'UPDATE', body, {
        schema: ScoringMethodSchema,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useDeleteScoringMethodMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      call('/scoring/methods/delete', 'DELETE', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useCalculateScoringMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      call('/scoring/results/calculate', 'CREATE', body, {
        schema: ScoringResultSchema,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.results })
    },
  })
}

export function useAbortScoringMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      call('/scoring/results/abort', 'UPDATE', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.results })
    },
  })
}

export function useDeleteScoringResultMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      data_submission_id: string
      scoring_method_id: string
      period_id: string
    }) => call('/scoring/results/delete', 'DELETE', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.results })
    },
  })
}

export function useScoringResultsV2Query(filters?: {
  program_id?: string
  period_id?: string
  scoring_method_id?: string
  aggregate_lv2?: boolean
}) {
  return useQuery<ScoringResult[]>({
    queryKey: SCORING_KEYS.v2Results(filters),
    staleTime: 15_000,
    queryFn: async () => {
      const res = await call('/scoring/results', 'READ', filters ?? {}, {
        schema: ScoringResultSchema,
      })
      return res.data
    },
  })
}

export function useManualScoringMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      result_id?: string
      program_id: string
      scoring_method_id: string
      period_id?: string
      data_submission_id?: string
      manual_score: string | number
      manual_reason: string
      source: 'MANUAL' | 'OVERRIDE'
      status: 'DRAFT' | 'FINAL'
      is_provisional?: boolean
      actor_id?: string
      actor_name?: string
      is_edit?: boolean
    }) => {
      if (input.data_submission_id && input.period_id && input.scoring_method_id) {
        try {
          const endpoint = input.is_edit
            ? '/scoring/results/manualedit'
            : '/scoring/results/manualinput'
          const op = input.is_edit ? 'UPDATE' : 'CREATE'
          const res = await call(
            endpoint,
            op,
            {
              data_submission_id: input.data_submission_id,
              scoring_method_id: input.scoring_method_id,
              period_id: input.period_id,
              result: String(input.manual_score),
              ...(input.manual_reason
                ? { description: input.manual_reason }
                : {}),
            },
            { schema: ScoringResultSchema },
          )
          return res.data[0]
        } catch {
          // Fallback to local BFF manual scoring if params missing or endpoint rejects
        }
      }
      const res = await call(
        '/scoring/manual',
        'CREATE',
        {
          ...input,
          result: String(input.manual_score),
          description: input.manual_reason,
          account_id_assigned: input.actor_id,
          program_study_id: input.program_id,
        },
        {
          schema: ScoringResultSchema,
        },
      )
      return res.data[0]
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({ queryKey: SCORING_KEYS.results })
      void qc.invalidateQueries({ queryKey: ['scoring', 'history'] })
      if (vars.result_id) {
        void qc.invalidateQueries({
          queryKey: SCORING_KEYS.comments(vars.result_id),
        })
      }
    },
  })
}

export function useScoringCommentsQuery(resultId?: string) {
  return useQuery<ScoringComment[]>({
    queryKey: SCORING_KEYS.comments(resultId || 'none'),
    enabled: Boolean(resultId),
    queryFn: async () => {
      const res = await call(
        '/scoring/comments',
        'READ',
        { result_id: resultId },
        { schema: ScoringCommentSchema },
      )
      return res.data
    },
  })
}

export function useCreateScoringCommentMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      result_id: string
      parent_id?: string | null
      kind: 'CATATAN' | 'PERTANYAAN' | 'KEPUTUSAN'
      body: string
      author_id?: string
      author_name?: string
    }) => {
      const res = await call('/scoring/comments', 'CREATE', input, {
        schema: ScoringCommentSchema,
      })
      return res.data[0]
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({
        queryKey: SCORING_KEYS.comments(vars.result_id),
      })
    },
  })
}

export function useDeleteScoringCommentMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { id: string; result_id: string }) => {
      await call('/scoring/comments', 'DELETE', { id: input.id })
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({
        queryKey: SCORING_KEYS.comments(vars.result_id),
      })
    },
  })
}

export function useScoringHistoryQuery(resultId?: string) {
  return useQuery<ScoringResultHistoryItem[]>({
    queryKey: SCORING_KEYS.history(resultId),
    enabled: Boolean(resultId),
    queryFn: async () => {
      const res = await call(
        '/scoring/history',
        'READ',
        { result_id: resultId },
        { schema: ScoringResultHistoryItemSchema },
      )
      return res.data
    },
  })
}

export function useScoringFailureLogsQuery(enabled = true) {
  return useQuery<Record<string, string>>({
    queryKey: ['scoring', 'failure-logs'] as const,
    enabled,
    staleTime: 15_000,
    queryFn: async () => {
      try {
        const res = await call('/logs/actions/getall', 'READ', {
          table_name: 'scoring_result',
          page: 1,
          limit: 100,
        })
        const map: Record<string, string> = {}
        const rows = Array.isArray(res.data) ? res.data : []
        for (const item of rows) {
          if (!item || typeof item !== 'object') continue
          const rec = item as Record<string, unknown>
          const tableId = String(rec.table_id_related ?? rec.tableIdRelated ?? '')
          const desc = String(rec.description ?? '')
          if (!tableId || !desc) continue
          if (desc.toLowerCase().includes('fail') && !map[tableId]) {
            map[tableId] = desc
          }
        }
        return map
      } catch {
        return {}
      }
    },
  })
}
