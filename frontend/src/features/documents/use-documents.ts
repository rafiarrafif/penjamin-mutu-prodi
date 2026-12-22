'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, callMultipart } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import {
  CategoryDetailSchema,
  CategorySchema,
  FrequencySchema,
  PeriodSchema,
  RequirementColumnSchema,
  RequirementSchema,
  type RequirementColumn,
} from '@/lib/api/schemas/document'

export const CATEGORIES_KEY = ['categories'] as const
export const FREQUENCIES_KEY = ['frequencies'] as const
export const PERIODS_KEY = ['periods'] as const
export const REQUIREMENTS_KEY = ['requirements'] as const

export function useCategoriesQuery() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    staleTime: 60_000,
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
    staleTime: 60_000,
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
    staleTime: 60_000,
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
      frequency_code?: string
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
    staleTime: 60_000,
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

export function requirementColumnsKey(requirementId: string) {
  return ['requirement-columns', requirementId] as const
}

export async function fetchRequirementColumnsList(
  requirementId: string,
): Promise<RequirementColumn[]> {
  if (!requirementId) return []
  try {
    const res = await call<unknown>(
      '/documents/requirements/columns/getlist',
      'READ',
      { data_requirement_id: requirementId },
      { treat404AsSuccess: true },
    )
    if (res.status === 404) return []
    const rawItems = res.data ?? []
    const first = rawItems[0] as
      | unknown[]
      | { columns?: unknown[]; items?: unknown[] }
      | undefined
    const list =
      rawItems.length === 1 && Array.isArray(first)
        ? first
        : rawItems.length === 1 &&
            first &&
            typeof first === 'object' &&
            Array.isArray((first as { columns?: unknown[] }).columns)
          ? (first as { columns: unknown[] }).columns
          : rawItems.flatMap((item) => (Array.isArray(item) ? item : [item]))
    return list.map((item) => RequirementColumnSchema.parse(item))
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return []
    }
    throw err
  }
}

export function useRequirementColumnsQuery(requirementId: string) {
  return useQuery({
    queryKey: requirementColumnsKey(requirementId),
    enabled: Boolean(requirementId),
    staleTime: 60_000,
    queryFn: () => fetchRequirementColumnsList(requirementId),
  })
}

export interface ColumnTypeMapping {
  name: string
  data_type: 'string' | 'number' | 'boolean'
}

const COLUMN_TYPES_STORAGE_PREFIX = 'simutu:column-types:'

export function readLocalColumnTypes(
  requirementId: string,
): Record<string, 'string' | 'number' | 'boolean'> {
  if (typeof window === 'undefined' || !requirementId) return {}
  try {
    const raw = window.localStorage.getItem(
      `${COLUMN_TYPES_STORAGE_PREFIX}${requirementId}`,
    )
    return raw ? (JSON.parse(raw) as Record<string, 'string' | 'number' | 'boolean'>) : {}
  } catch {
    return {}
  }
}

export function saveLocalColumnTypes(
  requirementId: string,
  columns: ColumnTypeMapping[],
): void {
  if (typeof window === 'undefined' || !requirementId) return
  try {
    const map: Record<string, 'string' | 'number' | 'boolean'> = {}
    for (const c of columns) {
      map[c.name] = c.data_type
    }
    window.localStorage.setItem(
      `${COLUMN_TYPES_STORAGE_PREFIX}${requirementId}`,
      JSON.stringify(map),
    )
  } catch {
    // Ignore storage quota errors
  }
}

export function useUploadRequirementColumnsMutation(requirementId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      file: File
      mode: 'create' | 'edit'
      columns?: ColumnTypeMapping[]
    }) => {
      const sendRequest = async (mode: 'create' | 'edit') => {
        const formData = new FormData()
        formData.append('operationType', mode === 'edit' ? 'UPDATE' : 'CREATE')
        formData.append('data_requirement_id', requirementId)
        formData.append('file', input.file)
        const path =
          mode === 'edit'
            ? '/documents/requirements/columns/edit'
            : '/documents/requirements/columns/'
        return callMultipart(path, formData)
      }

      let res
      try {
        res = await sendRequest(input.mode)
      } catch (err) {
        if (input.mode === 'create' && err instanceof ApiError && err.status === 409) {
          res = await sendRequest('edit')
        } else {
          throw err
        }
      }

      if (input.columns && input.columns.length > 0) {
        saveLocalColumnTypes(requirementId, input.columns)
      }
      return res
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: requirementColumnsKey(requirementId),
      })
    },
  })
}

export function useDeleteRequirementColumnsMutation(requirementId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      call('/documents/requirements/columns/delete', 'DELETE', {
        data_requirement_id: requirementId,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: requirementColumnsKey(requirementId),
      })
    },
  })
}

export function useDownloadRequirementTemplateMutation() {
  return useMutation({
    mutationFn: async (requirementId: string) => {
      const res = await call<{
        file_name?: string
        fileName?: string
        file_data_base64?: string
        csv_base64?: string
        content?: string
      }>('/documents/requirements/columns/download', 'READ', {
        data_requirement_id: requirementId,
      })
      return res.data[0] ?? null
    },
  })
}
