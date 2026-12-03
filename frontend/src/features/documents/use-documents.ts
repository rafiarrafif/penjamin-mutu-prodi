'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  CategoryDetailSchema,
  CategorySchema,
  FrequencySchema,
  PeriodSchema,
  RequirementSchema,
} from '@/lib/api/schemas/document'

export const CATEGORIES_KEY = ['categories'] as const
export const FREQUENCIES_KEY = ['frequencies'] as const
export const PERIODS_KEY = ['periods'] as const
export const REQUIREMENTS_KEY = ['requirements'] as const

export function useCategoriesQuery() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: async () => {
      const res = await call(
        '/documents/categories/getalllist',
        'READ',
        undefined,
        { schema: CategorySchema },
      )
      return res.data
    },
  })
}

export function useCategoryDetailQuery(id: string) {
  return useQuery({
    queryKey: ['category', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await call(
        '/documents/categories/getspecific',
        'READ',
        { id },
        { schema: CategoryDetailSchema },
      )
      return res.data[0] ?? null
    },
  })
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      call('/documents/categories/', 'CREATE', { name }, { schema: CategorySchema }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function useEditCategoryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { category_id: string; name: string }) =>
      call('/documents/categories/edit', 'UPDATE', { ...input }, { schema: CategorySchema }),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY })
      void queryClient.invalidateQueries({ queryKey: ['category', vars.category_id] })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (categoryId: string) =>
      call('/documents/categories/delete', 'DELETE', {
        category_id: categoryId,
      }),
    onSuccess: (_res, categoryId) => {
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY })
      void queryClient.invalidateQueries({ queryKey: ['category', categoryId] })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function useFrequenciesQuery() {
  return useQuery({
    queryKey: FREQUENCIES_KEY,
    queryFn: async () => {
      const res = await call(
        '/documents/frequencies/getalllist',
        'READ',
        undefined,
        { schema: FrequencySchema },
      )
      return res.data
    },
  })
}

export function useCreateFrequencyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { code: string; label: string }) =>
      call('/documents/frequencies/', 'CREATE', { ...input }, { schema: FrequencySchema }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FREQUENCIES_KEY })
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function useEditFrequencyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { code: string; label: string }) =>
      call(
        '/documents/frequencies/edit',
        'UPDATE',
        { ...input },
        { schema: FrequencySchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FREQUENCIES_KEY })
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function useDeleteFrequencyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) =>
      call('/documents/frequencies/delete', 'DELETE', { code }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FREQUENCIES_KEY })
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
    },
  })
}

export function usePeriodsQuery(filter?: {
  frequency_code?: string
  year?: number
}) {
  return useQuery({
    queryKey: [...PERIODS_KEY, filter ?? {}],
    queryFn: async () => {
      const res = await call(
        '/documents/periods/getalllist',
        'READ',
        {
          ...(filter?.frequency_code
            ? { frequency_code: filter.frequency_code }
            : {}),
          ...(filter?.year !== undefined ? { year: filter.year } : {}),
        },
        { schema: PeriodSchema },
      )
      return res.data
    },
  })
}

export function useCreatePeriodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      frequency_code: string
      label: string
      year: number
      month?: number | null
      semester?: 1 | 2 | null
      start_date: string
      end_date: string
    }) =>
      call('/documents/periods/', 'CREATE', { ...input }, { schema: PeriodSchema }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
    },
  })
}

export function useEditPeriodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      period_id: string
      label?: string
      year?: number
      month?: number | null
      semester?: 1 | 2 | null
      start_date?: string
      end_date?: string
    }) =>
      call(
        '/documents/periods/edit',
        'UPDATE',
        { ...input },
        { schema: PeriodSchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
    },
  })
}

export function useDeletePeriodMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (periodId: string) =>
      call('/documents/periods/delete', 'DELETE', { period_id: periodId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PERIODS_KEY })
    },
  })
}

export function useRequirementsQuery(filter?: {
  category_id?: string
  frequency_code?: string
}) {
  return useQuery({
    queryKey: [...REQUIREMENTS_KEY, filter ?? {}],
    queryFn: async () => {
      const res = await call(
        '/documents/requirements/getalllist',
        'READ',
        {
          ...(filter?.category_id ? { category_id: filter.category_id } : {}),
          ...(filter?.frequency_code
            ? { frequency_code: filter.frequency_code }
            : {}),
        },
        { schema: RequirementSchema },
      )
      return res.data
    },
  })
}

export function useRequirementDetailQuery(requirementId: string) {
  return useQuery({
    queryKey: ['requirement', requirementId],
    enabled: Boolean(requirementId),
    queryFn: async () => {
      const res = await call(
        '/documents/requirements/getspecific',
        'READ',
        { requirement_id: requirementId },
        { schema: RequirementSchema },
      )
      return res.data[0] ?? null
    },
  })
}

export function useCreateRequirementMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      category_id: string
      frequency_code: string
      name: string
    }) =>
      call(
        '/documents/requirements/',
        'CREATE',
        { ...input },
        { schema: RequirementSchema },
      ),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: ['category', vars.category_id],
      })
    },
  })
}

export function useEditRequirementMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      requirement_id: string
      category_id?: string
      frequency_code?: string
      name?: string
    }) =>
      call(
        '/documents/requirements/edit',
        'UPDATE',
        { ...input },
        { schema: RequirementSchema },
      ),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: ['requirement', vars.requirement_id],
      })
      if (vars.category_id) {
        void queryClient.invalidateQueries({
          queryKey: ['category', vars.category_id],
        })
      }
    },
  })
}

export function useDeleteRequirementMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requirementId: string) =>
      call('/documents/requirements/delete', 'DELETE', {
        requirement_id: requirementId,
      }),
    onSuccess: (_res, requirementId) => {
      void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: ['requirement', requirementId],
      })
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}
