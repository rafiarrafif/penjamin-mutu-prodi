'use client'

import { useResourceList, useResourceMutation } from '@/hooks/use-resource'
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
  return useResourceList<'/scoring/scoring/methods/getalllist', ScoringMethod>({
    queryKey: [
      ...SCORING_KEYS.methods,
      dataRequirementsObjective || 'all',
    ] as const,
    endpoint: '/scoring/scoring/methods/getalllist',
    body: dataRequirementsObjective
      ? { data_requirements_objective: dataRequirementsObjective }
      : undefined,
    schema: ScoringMethodSchema,
    staleTime: 60_000,
  })
}

export function useScoringResultsQuery(filters?: {
  submission_id?: string
  scoring_method_id?: string
  data_requirement_id?: string
  status?: 'loading' | 'finished' | 'failed'
}) {
  return useResourceList<'/scoring/scoring/results/getalllist', ScoringResult>({
    queryKey: [...SCORING_KEYS.results, filters ?? {}] as const,
    endpoint: '/scoring/scoring/results/getalllist',
    body: filters,
    schema: ScoringResultSchema,
    staleTime: 15_000,
  })
}

export function useCreateScoringMethodMutation() {
  return useResourceMutation<
    '/scoring/scoring/methods/',
    ScoringMethod
  >({
    endpoint: '/scoring/scoring/methods/',
    operationType: 'CREATE',
    invalidateKeys: [SCORING_KEYS.methods],
    schema: ScoringMethodSchema,
  })
}

export function useEditScoringMethodMutation() {
  return useResourceMutation<
    '/scoring/scoring/methods/edit',
    ScoringMethod
  >({
    endpoint: '/scoring/scoring/methods/edit',
    operationType: 'UPDATE',
    invalidateKeys: [SCORING_KEYS.methods],
    schema: ScoringMethodSchema,
  })
}

export function useDeleteScoringMethodMutation() {
  return useResourceMutation<
    '/scoring/scoring/methods/delete',
    unknown
  >({
    endpoint: '/scoring/scoring/methods/delete',
    operationType: 'DELETE',
    invalidateKeys: [SCORING_KEYS.methods],
  })
}

export function useCalculateScoringMutation() {
  return useResourceMutation<
    '/scoring/scoring/results/calculate',
    ScoringResult
  >({
    endpoint: '/scoring/scoring/results/calculate',
    operationType: 'CREATE',
    invalidateKeys: [SCORING_KEYS.results],
    schema: ScoringResultSchema,
  })
}

export function useAbortScoringMutation() {
  return useResourceMutation<
    '/scoring/scoring/results/abort',
    unknown
  >({
    endpoint: '/scoring/scoring/results/abort',
    operationType: 'UPDATE',
    invalidateKeys: [SCORING_KEYS.results],
  })
}
