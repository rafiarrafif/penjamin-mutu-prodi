'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  CoverageItemSchema,
  ProgramMemberSchema,
  ProgramRequirementSchema,
  ProgramSchema,
  type CoverageItem,
  type Program,
  type ProgramMember,
  type ProgramRequirement,
} from '@/lib/api/schemas/program'

export const PROGRAMS_KEYS = {
  all: ['programs'] as const,
  members: (programId?: string) =>
    ['programs', 'members', programId || 'all'] as const,
  requirements: (programId?: string) =>
    ['programs', 'requirements', programId || 'all'] as const,
  coverage: (filters?: Record<string, unknown>) =>
    ['coverage', filters ?? {}] as const,
}

export function useProgramsQuery() {
  return useQuery<Program[]>({
    queryKey: PROGRAMS_KEYS.all,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await call(
        '/programstudies/getalllist',
        'READ',
        { page: 1, limit: 100 },
        { schema: ProgramSchema },
      )
      return res.data
    },
  })
}

export function useProgramDetailQuery(programStudyId?: string) {
  return useQuery<Program | null>({
    queryKey: ['programs', 'detail', programStudyId || 'none'] as const,
    enabled: Boolean(programStudyId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await call(
        '/programstudies/getspecific',
        'READ',
        { program_study_id: programStudyId },
        { schema: ProgramSchema },
      )
      return res.data[0] ?? null
    },
  })
}

export function useDeletedProgramsQuery() {
  return useQuery<Program[]>({
    queryKey: ['programs', 'deleted'] as const,
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const res = await call(
          '/programstudies/getdeleted',
          'READ',
          { page: 1, limit: 100 },
          { schema: ProgramSchema },
        )
        return res.data
      } catch {
        return []
      }
    },
  })
}

export function useCreateProgramMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      code: string
      name: string
      level: string
      kind: string
      is_active: boolean
    }) => {
      const res = await call(
        '/programstudies/',
        'CREATE',
        {
          name: input.name,
          slug: input.code.toLowerCase(),
          sortname: input.code,
          level: input.level.slice(0, 2),
        },
        {
          schema: ProgramSchema,
        },
      )
      return res.data[0]
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROGRAMS_KEYS.all })
    },
  })
}

export function useUpdateProgramMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      id: string
      code?: string
      name?: string
      level?: string
      kind?: string
      is_active?: boolean
    }) => {
      const res = await call(
        '/programstudies/edit',
        'UPDATE',
        {
          program_study_id: input.id,
          ...(input.name ? { name: input.name } : {}),
          ...(input.code
            ? { slug: input.code.toLowerCase(), sortname: input.code }
            : {}),
          ...(input.level ? { level: input.level.slice(0, 2) } : {}),
        },
        {
          schema: ProgramSchema,
        },
      )
      return res.data[0]
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROGRAMS_KEYS.all })
    },
  })
}

export function useDeleteProgramMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await call('/programstudies/delete', 'DELETE', { program_study_id: id })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROGRAMS_KEYS.all })
      qc.invalidateQueries({ queryKey: ['programs', 'deleted'] })
    },
  })
}

export function usePurgeProgramMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await call('/programstudies/purge', 'DELETE', { program_study_id: id })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programs', 'deleted'] })
    },
  })
}

export function useProgramMembersQuery(programId?: string, accountId?: string) {
  return useQuery<ProgramMember[]>({
    queryKey: [...PROGRAMS_KEYS.members(programId), accountId || 'all'],
    staleTime: 30_000,
    queryFn: async () => {
      const res = await call(
        '/programs/members',
        'READ',
        {
          ...(programId ? { program_id: programId } : {}),
          ...(accountId ? { account_id: accountId } : {}),
        },
        { schema: ProgramMemberSchema },
      )
      return res.data
    },
  })
}

export function useAssignProgramMembersMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      program_id?: string
      account_id?: string
      email?: string
      fullname?: string
      role?: string
      members?: Array<{
        program_id?: string
        program_code?: string
        account_id?: string
        email?: string
        fullname?: string
        role?: string
      }>
    }) => {
      const res = await call('/programs/members', 'CREATE', input, {
        schema: ProgramMemberSchema,
      })
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programs', 'members'] })
    },
  })
}

export function useRemoveProgramMemberMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { program_id: string; account_id: string }) => {
      await call('/programs/members', 'DELETE', input)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programs', 'members'] })
    },
  })
}

export function useProgramRequirementsQuery(programId?: string) {
  return useQuery<ProgramRequirement[]>({
    queryKey: PROGRAMS_KEYS.requirements(programId),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await call(
        '/programs/requirements',
        'READ',
        programId ? { program_id: programId } : {},
        { schema: ProgramRequirementSchema },
      )
      return res.data
    },
  })
}

export function useToggleProgramRequirementMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      program_id: string
      requirement_id: string
      is_active: boolean
    }) => {
      const res = await call('/programs/requirements', 'UPDATE', input, {
        schema: ProgramRequirementSchema,
      })
      return res.data[0]
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programs', 'requirements'] })
    },
  })
}

export function useCoverageQuery(filters?: {
  period_id?: string
  program_id?: string
  requirement_id?: string
  coverage_status?: string
}) {
  return useQuery<CoverageItem[]>({
    queryKey: PROGRAMS_KEYS.coverage(filters),
    staleTime: 15_000,
    queryFn: async () => {
      const res = await call('/coverage', 'READ', filters ?? {}, {
        schema: CoverageItemSchema,
      })
      return res.data
    },
  })
}
