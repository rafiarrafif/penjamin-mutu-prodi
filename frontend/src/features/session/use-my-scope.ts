'use client'

import { useQuery } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  DepartmentSchema,
  DepartmentDetailSchema,
  DepartmentMemberSchema,
  type DepartmentDetail,
} from '@/lib/api/schemas/department'
import { useSession } from './session-context'

export interface MyDepartmentScope {
  activeDepartmentIds: string[]
  activeDepartments: { id: string; name: string }[]
  connectedRequirementIds: string[]
  connectedRequirements: { id: string; name: string }[]
  scopeBlocked?: boolean
}

export const MY_SCOPE_KEY = ['my-department-scope'] as const
export const myScopeKey = (accountId: string) =>
  [...MY_SCOPE_KEY, accountId] as const

async function fetchMyScope(
  accountId: string,
  accountEmail: string,
): Promise<MyDepartmentScope> {
  // 1. Ambil semua departemen
  const listRes = await call(
    '/departments/getalllist',
    'READ',
    undefined,
    { schema: DepartmentSchema },
  )
  const departments = listRes.data

  if (departments.length === 0) {
    return {
      activeDepartmentIds: [],
      activeDepartments: [],
      connectedRequirementIds: [],
      connectedRequirements: [],
    }
  }

  // 2. Untuk setiap departemen, ambil member list DAN detail secara paralel
  let anyBlocked = false
  const perDept = await Promise.all(
    departments.map(async (dept) => {
      let isMember = false
      let detail: DepartmentDetail | null = null

      try {
        // getlist memberikan email → paling akurat untuk matching
        const membersRes = await call(
          '/departments/members/getlist',
          'READ',
          { department_id: dept.id, include_ended: false },
          { schema: DepartmentMemberSchema },
        )
        const activeMembers = membersRes.data
        isMember = activeMembers.some(
          (m) =>
            m.account_id.toLowerCase() === accountId.toLowerCase() ||
            (accountEmail && m.email.toLowerCase() === accountEmail.toLowerCase()),
        )
      } catch {
        anyBlocked = true
        // kalau getlist gagal (403/500), fallback ke active_members di detail
      }

      if (!isMember) {
        // Coba dari getspecific active_members sebagai fallback
        try {
          const detailRes = await call(
            '/departments/getspecific',
            'READ',
            { department_id: dept.id },
            { schema: DepartmentDetailSchema },
          )
          detail = detailRes.data[0] ?? null
          if (detail) {
            isMember = (detail.active_members ?? []).some(
              (m) => m.account_id.toLowerCase() === accountId.toLowerCase(),
            )
          }
        } catch {
          anyBlocked = true
          // skip
        }
      } else {
        // sudah tahu member, ambil detail untuk assigned_data_requirements
        try {
          const detailRes = await call(
            '/departments/getspecific',
            'READ',
            { department_id: dept.id },
            { schema: DepartmentDetailSchema },
          )
          detail = detailRes.data[0] ?? null
        } catch {
          // skip — tidak ada kebutuhan data PIC
        }
      }

      return { dept, detail, isMember }
    }),
  )

  const mine = perDept
    .filter((x) => x.isMember && x.detail !== null)
    .map((x) => x.detail as DepartmentDetail)

  const connectedRequirements = mine.flatMap(
    (det) => det.assigned_data_requirements ?? [],
  )
  const seen = new Set<string>()
  const uniqueRequirements = connectedRequirements.filter((r) => {
    if (seen.has(r.id)) return false
    seen.add(r.id)
    return true
  })

  return {
    activeDepartmentIds: mine.map((d) => d.id),
    activeDepartments: mine.map((d) => ({ id: d.id, name: d.name })),
    connectedRequirementIds: uniqueRequirements.map((r) => r.id),
    connectedRequirements: uniqueRequirements,
    scopeBlocked: anyBlocked && mine.length === 0,
  }
}

export function useMyDepartmentScopeQuery() {
  const { account, role } = useSession()
  const accountId = account?.id ?? ''
  const accountEmail = account?.email ?? ''
  const isLecturer = (role ?? '').toLowerCase() === 'lecturer'
  return useQuery({
    queryKey: myScopeKey(accountId || 'anon'),
    enabled: Boolean(accountId) && isLecturer,
    staleTime: 2 * 60_000,
    gcTime: 5 * 60_000,
    queryFn: () => fetchMyScope(accountId, accountEmail),
  })
}

export function isConnectedRequirement(
  scope: MyDepartmentScope | undefined,
  requirementId?: string | null,
): boolean {
  if (!requirementId) return false
  return (scope?.connectedRequirementIds ?? []).includes(requirementId)
}
