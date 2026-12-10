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
    onSuccess: () => {
      // invalidate semua varian key members (includeEnded true/false)
      void queryClient.invalidateQueries({
        queryKey: ['department', departmentId, 'members'],
        exact: false,
      })
      void queryClient.invalidateQueries({
        queryKey: departmentKey(departmentId),
      })
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      // invalidate scope dosen (MY_SCOPE_KEY) agar sidebar/submission diperbarui
      void queryClient.invalidateQueries({ queryKey: ['my-department-scope'], exact: false })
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
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['department', departmentId, 'members'],
        exact: false,
      })
      void queryClient.invalidateQueries({
        queryKey: departmentKey(departmentId),
      })
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['my-department-scope'], exact: false })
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
    onSuccess: (_res, input) => {
      const reqId = typeof input === 'string' ? input : input.data_requirement_id
      void queryClient.invalidateQueries({
        queryKey: departmentKey(departmentId),
      })
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      void queryClient.invalidateQueries({
        queryKey: ['requirement', reqId],
      })
    },
  })
}
