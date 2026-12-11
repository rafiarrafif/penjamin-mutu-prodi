'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  ScoringMethodSchema,
  ScoringResultSchema,
  type ScoringMethod,
  type ScoringResult,
} from '@/lib/api/schemas/scoring'

export const SCORING_KEYS = {
  methods: ['scoring', 'methods'] as const,
  results: ['scoring', 'results'] as const,
}

export function useScoringMethodsQuery(dataRequirementsObjective?: string) {
  return useQuery({
    queryKey: [
      ...SCORING_KEYS.methods,
      dataRequirementsObjective || 'all',
    ] as const,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await call<ScoringMethod>(
        '/scoring/methods/getalllist',
        'READ',
        dataRequirementsObjective
          ? { data_requirements_objective: dataRequirementsObjective }
          : undefined,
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
  return useQuery({
    queryKey: [...SCORING_KEYS.results, filters ?? {}] as const,
    staleTime: 15_000,
    queryFn: async () => {
      const res = await call<ScoringResult>(
        '/scoring/results/getalllist',
        'READ',
        filters ? { ...filters } : undefined,
        { schema: ScoringResultSchema },
      )
      return res.data
    },
  })
}

export function useCreateScoringMethodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      data_requirements_objective: string
      name: string
      formula: string
      success_rate?: number | null
      description?: string | null
    }) =>
      call<ScoringMethod>(
        '/scoring/methods/',
        'CREATE',
        { ...input },
        { schema: ScoringMethodSchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useEditScoringMethodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      scoring_method_id: string
      data_requirements_objective?: string
      name?: string
      formula?: string
      success_rate?: number | null
      description?: string | null
    }) =>
      call<ScoringMethod>(
        '/scoring/methods/edit',
        'UPDATE',
        { ...input },
        { schema: ScoringMethodSchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useDeleteScoringMethodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { scoring_method_id: string }) =>
      call('/scoring/methods/delete', 'DELETE', { ...input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SCORING_KEYS.methods })
    },
  })
}

export function useCalculateScoringMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      scoring_method_id: string
      submission_id: string
    }) =>
      call<ScoringResult>(
        '/scoring/results/calculate',
        'CREATE',
        { ...input },
        { schema: ScoringResultSchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SCORING_KEYS.results })
    },
  })
}

export function useAbortScoringMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      scoring_method_id: string
      submission_id: string
    }) => call('/scoring/results/abort', 'UPDATE', { ...input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SCORING_KEYS.results })
    },
  })
}
