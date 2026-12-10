'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import { upsertDirectoryAccounts } from '@/lib/directory/account-directory'
import {
  DepartmentDetailSchema,
  DepartmentMemberSchema,
  DepartmentSchema,
} from '@/lib/api/schemas/department'

export const DEPARTMENTS_KEY = ['departments'] as const
export const departmentKey = (id: string) => ['department', id] as const
export const departmentMembersKey = (id: string, includeEnded: boolean) =>
  ['department', id, 'members', includeEnded] as const

export function useDepartmentsQuery() {
  return useQuery({
    queryKey: DEPARTMENTS_KEY,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await call('/departments/getalllist', 'READ', undefined, {
        schema: DepartmentSchema,
      })
      return res.data
    },
  })
}

export function useDepartmentDetailQuery(departmentId: string) {
  return useQuery({
    queryKey: departmentKey(departmentId),
    enabled: Boolean(departmentId),
    queryFn: async () => {
      const res = await call(
        '/departments/getspecific',
        'READ',
        { department_id: departmentId },
        { schema: DepartmentDetailSchema },
      )
      const detail = res.data[0] ?? null
      if (detail?.active_members?.length) {
        void upsertDirectoryAccounts(
          detail.active_members.map((m) => ({
            id: m.account_id,
            fullname: m.fullname,
            source: 'department-detail',
          })),
        )
      }
      return detail
    },
  })
}

export function useDepartmentMembersQuery(
  departmentId: string,
  includeEnded: boolean,
) {
  return useQuery({
    queryKey: departmentMembersKey(departmentId, includeEnded),
    enabled: Boolean(departmentId),
    refetchOnMount: 'always',
    queryFn: async () => {
      const res = await call(
        '/departments/members/getlist',
        'READ',
        { department_id: departmentId, include_ended: includeEnded },
        { schema: DepartmentMemberSchema },
      )
      if (res.data.length > 0) {
        void upsertDirectoryAccounts(
          res.data.map((m) => ({
            id: m.account_id,
            fullname: m.fullname,
            email: m.email,
            source: 'department-members',
          })),
        )
      }
      return res.data
    },
  })
}

export function useCreateDepartmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { name: string; description?: string }) =>
      call('/departments/', 'CREATE', { ...input }, { schema: DepartmentSchema }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
    },
  })
}

export function useEditDepartmentMutation(departmentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      department_id: string
      name?: string
      description?: string | null
    }) =>
      call(
        '/departments/edit',
        'UPDATE',
        { ...input },
        { schema: DepartmentSchema },
      ),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: departmentKey(departmentId ?? vars.department_id),
      })
    },
  })
}

export function useDeleteDepartmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (departmentId: string) =>
      call('/departments/delete', 'DELETE', { department_id: departmentId }),
    onSuccess: (_res, departmentId) => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: departmentKey(departmentId),
      })
    },
  })
}

export function useAssignMemberMutation(departmentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { account_id: string; start_date?: string }) =>
      call('/departments/members/assign', 'CREATE', {
        department_id: departmentId,
        ...input,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['department', departmentId, 'members'],
          exact: false,
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: departmentKey(departmentId),
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: DEPARTMENTS_KEY,
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: ['my-department-scope'],
          exact: false,
          refetchType: 'all',
        }),
      ])
    },
  })
}

export function useUnassignMemberMutation(departmentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { account_id: string; end_date?: string }) =>
      call('/departments/members/unassign', 'UPDATE', {
        department_id: departmentId,
        ...input,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['department', departmentId, 'members'],
          exact: false,
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: departmentKey(departmentId),
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: DEPARTMENTS_KEY,
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: ['my-department-scope'],
          exact: false,
          refetchType: 'all',
        }),
      ])
    },
  })
}

export function useAssignPicMutation(departmentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      input: string | { data_requirement_id: string; start_date?: string },
    ) => {
      const payload =
        typeof input === 'string' ? { data_requirement_id: input } : input
      return call('/departments/pics/assign', 'CREATE', {
        department_id: departmentId,
        ...payload,
      })
    },
    onSuccess: async (_res, input) => {
      const reqId = typeof input === 'string' ? input : input.data_requirement_id
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: departmentKey(departmentId),
        }),
        queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY }),
        queryClient.invalidateQueries({
          queryKey: ['requirement', reqId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['my-department-scope'],
          exact: false,
        }),
      ])
    },
  })
}

export function useUnassignPicMutation(departmentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      data_requirement_id: string
      end_date?: string
    }) =>
      call('/departments/pics/unassign', 'UPDATE', {
        department_id: departmentId,
        ...input,
      }),
    onSuccess: async (_res, input) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: departmentKey(departmentId),
        }),
        queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY }),
        queryClient.invalidateQueries({
          queryKey: ['requirement', input.data_requirement_id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['my-department-scope'],
          exact: false,
        }),
      ])
    },
  })
}
