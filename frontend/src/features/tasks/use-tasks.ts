'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, set } from 'idb-keyval'
import type { DataRequirement, Period } from '@/lib/api/schemas/document'
import type { Submission } from '@/lib/api/schemas/submission'

const TASKS_STORAGE_KEY = 'simutu:dashboard-tasks:v1'
export const TASKS_QUERY_KEY = ['dashboard-tasks'] as const

export interface TaskItem {
  id: string
  title: string
  notes?: string
  dueDate?: string
  completed: boolean
  assigneeUuid?: string
  source: 'manual' | 'system'
  href?: string
  createdAt: string
}

export interface CreateTaskPayload {
  title: string
  notes?: string
  dueDate?: string
  assigneeUuid?: string
}

async function readStoredTasks(): Promise<TaskItem[]> {
  if (typeof window === 'undefined') return []
  try {
    if (typeof indexedDB !== 'undefined') {
      const stored = await get<TaskItem[]>(TASKS_STORAGE_KEY)
      if (Array.isArray(stored)) return stored
    }
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeStoredTasks(tasks: TaskItem[]): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    if (typeof indexedDB !== 'undefined') {
      await set(TASKS_STORAGE_KEY, tasks)
    }
  } catch {
    // Ignore IDB errors
  }
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks))
  } catch {
    // Ignore localStorage quota errors
  }
}

export function deriveSystemTasks(
  requirements: DataRequirement[],
  activePeriods: Period[],
  submissions: Submission[],
): TaskItem[] {
  const derived: TaskItem[] = []
  const subMap = new Map<string, Submission>()
  for (const s of submissions) {
    subMap.set(`${s.data_requirement_id}:${s.period_id}`, s)
  }

  for (const sub of submissions) {
    if (sub.status === 'revision') {
      const reqName =
        requirements.find((r) => r.id === sub.data_requirement_id)?.name ||
        sub.data_requirement_id
      derived.push({
        id: `sys-rev-${sub.id}`,
        title: `Perbaiki revisi: ${reqName}`,
        notes:
          sub.reviewer_message ||
          'Pengajuan perlu revisi sesuai catatan reviewer.',
        completed: false,
        source: 'system',
        href: `/submissions/${sub.id}`,
        createdAt: sub.updated_at || sub.created_at || new Date().toISOString(),
      })
    }
  }

  for (const period of activePeriods.slice(0, 2)) {
    for (const req of requirements) {
      if (req.frequencyCode !== period.frequencyCode) continue
      const existing = subMap.get(`${req.id}:${period.id}`)
      if (!existing) {
        derived.push({
          id: `sys-req-${req.id}-${period.id}`,
          title: `Unggah bukti: ${req.name} (${period.label})`,
          dueDate: period.endDate.slice(0, 10),
          completed: false,
          source: 'system',
          href: '/submissions/new',
          createdAt: period.startDate,
        })
      }
      if (derived.length >= 6) break
    }
    if (derived.length >= 6) break
  }

  return derived
}

export function useTasksQuery() {
  return useQuery({
    queryKey: TASKS_QUERY_KEY,
    staleTime: 15_000,
    queryFn: readStoredTasks,
  })
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateTaskPayload): Promise<TaskItem> => {
      const current = await readStoredTasks()
      const created: TaskItem = {
        id:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `task-${Date.now()}`,
        title: payload.title.trim(),
        notes: payload.notes?.trim() || undefined,
        dueDate: payload.dueDate || undefined,
        assigneeUuid: payload.assigneeUuid || undefined,
        completed: false,
        source: 'manual',
        createdAt: new Date().toISOString(),
      }
      await writeStoredTasks([created, ...current])
      return created
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previous =
        queryClient.getQueryData<TaskItem[]>(TASKS_QUERY_KEY) ?? []
      const optimistic: TaskItem = {
        id: `optimistic-${Date.now()}`,
        title: payload.title.trim(),
        notes: payload.notes?.trim() || undefined,
        dueDate: payload.dueDate || undefined,
        assigneeUuid: payload.assigneeUuid || undefined,
        completed: false,
        source: 'manual',
        createdAt: new Date().toISOString(),
      }
      queryClient.setQueryData<TaskItem[]>(TASKS_QUERY_KEY, [
        optimistic,
        ...previous,
      ])
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(TASKS_QUERY_KEY, ctx.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
    },
  })
}

export function useToggleTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (taskId: string): Promise<TaskItem[]> => {
      const current = await readStoredTasks()
      const next = current.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t,
      )
      await writeStoredTasks(next)
      return next
    },
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previous =
        queryClient.getQueryData<TaskItem[]>(TASKS_QUERY_KEY) ?? []
      queryClient.setQueryData<TaskItem[]>(
        TASKS_QUERY_KEY,
        previous.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t,
        ),
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(TASKS_QUERY_KEY, ctx.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
    },
  })
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (taskId: string): Promise<TaskItem[]> => {
      const current = await readStoredTasks()
      const next = current.filter((t) => t.id !== taskId)
      await writeStoredTasks(next)
      return next
    },
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY })
      const previous =
        queryClient.getQueryData<TaskItem[]>(TASKS_QUERY_KEY) ?? []
      queryClient.setQueryData<TaskItem[]>(
        TASKS_QUERY_KEY,
        previous.filter((t) => t.id !== taskId),
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(TASKS_QUERY_KEY, ctx.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY })
    },
  })
}
