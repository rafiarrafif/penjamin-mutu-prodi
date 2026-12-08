'use client'

import { Suspense, lazy, memo, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, CheckCircle2, Circle, Trash2, UserCheck } from 'lucide-react'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import {
  deriveSystemTasks,
  useDeleteTaskMutation,
  useTasksQuery,
  useToggleTaskMutation,
  type TaskItem,
} from '@/features/tasks/use-tasks'
import type { DataRequirement, Period } from '@/lib/api/schemas/document'
import type { Submission } from '@/lib/api/schemas/submission'
import { useDerivedAccountDirectory } from '@/lib/directory/account-directory'
import { cn } from '@/lib/utils'

const LazyTaskModal = lazy(() => import('./TaskModal'))

type TaskFilter = 'all' | 'open' | 'done'

interface TaskRowProps {
  task: TaskItem
  assigneeName?: string
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

const TaskRow = memo(function TaskRow({
  task,
  assigneeName,
  onToggle,
  onDelete,
}: TaskRowProps) {
  const isManual = task.source === 'manual'

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-[8px] border px-3.5 py-2.5 transition-colors',
        task.completed
          ? 'border-[#E6EDF2] bg-surface-subtle/70'
          : 'border-border-default bg-surface hover:border-brand-teal/50',
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {isManual ? (
          <button
            type="button"
            onClick={() => onToggle(task.id)}
            aria-label={
              task.completed
                ? `Tandai "${task.title}" belum selesai`
                : `Tandai "${task.title}" selesai`
            }
            className="mt-0.5 shrink-0 text-brand-teal hover:opacity-80 cursor-pointer"
          >
            {task.completed ? (
              <CheckCircle2 className="h-4 w-4 text-[#20A464]" />
            ) : (
              <Circle className="h-4 w-4 text-ink-muted" />
            )}
          </button>
        ) : (
          <Circle
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
            aria-hidden="true"
          />
        )}

        <div className="min-w-0">
          {task.href ? (
            <Link
              to={task.href}
              className={cn(
                'block truncate text-[12.5px] font-semibold text-ink-primary no-underline hover:text-brand-teal hover:underline',
                task.completed && 'line-through text-ink-muted',
              )}
            >
              {task.title}
            </Link>
          ) : (
            <div
              className={cn(
                'truncate text-[12.5px] font-semibold text-ink-primary',
                task.completed && 'line-through text-ink-muted',
              )}
            >
              {task.title}
            </div>
          )}

          {task.notes && (
            <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-muted">
              {task.notes}
            </p>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-3 text-[10.5px] text-ink-subtle">
            <span className="rounded bg-surface-tinted px-1.5 py-0.5 font-semibold text-brand-teal">
              {isManual ? 'Task Saya' : 'Kewajiban Mutu'}
            </span>
            {task.dueDate && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {task.dueDate}
              </span>
            )}
            {assigneeName && (
              <span className="inline-flex items-center gap-1">
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                {assigneeName}
              </span>
            )}
          </div>
        </div>
      </div>

      {isManual && (
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Hapus task ${task.title}`}
          className="shrink-0 rounded p-1 text-ink-muted hover:bg-danger-soft hover:text-danger-text cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
})

export interface TasklistWidgetProps {
  requirements: DataRequirement[]
  activePeriods: Period[]
  submissions: Submission[]
  isDataLoading?: boolean
}

export function TasklistWidget({
  requirements,
  activePeriods,
  submissions,
  isDataLoading = false,
}: TasklistWidgetProps) {
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const { showToast } = useToast()

  const tasksQuery = useTasksQuery()
  const toggleMut = useToggleTaskMutation()
  const deleteMut = useDeleteTaskMutation()
  const directory = useDerivedAccountDirectory()

  const accountNameMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const acc of directory) {
      map.set(acc.id, acc.fullname)
    }
    return map
  }, [directory])

  const allTasks = useMemo(() => {
    const manual = tasksQuery.data ?? []
    const system = deriveSystemTasks(requirements, activePeriods, submissions)
    return [...manual, ...system]
  }, [tasksQuery.data, requirements, activePeriods, submissions])

  const filteredTasks = useMemo(() => {
    if (filter === 'open') return allTasks.filter((t) => !t.completed)
    if (filter === 'done') return allTasks.filter((t) => t.completed)
    return allTasks
  }, [allTasks, filter])

  const openCount = useMemo(
    () => allTasks.filter((t) => !t.completed).length,
    [allTasks],
  )
  const doneCount = useMemo(
    () => allTasks.filter((t) => t.completed).length,
    [allTasks],
  )

  return (
    <Card padding="lg" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Tasklist Mutu &amp; Tugas</CardTitle>
          <CardDescription className="mt-0.5">
            Daftar tugas aktif dan kewajiban dokumen periode berjalan.
          </CardDescription>
        </div>
        <PageHeaderAction
          label="Tambah Task"
          size="sm"
          onClick={() => setModalOpen(true)}
        />
      </div>

      <SegmentedTabs<TaskFilter>
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: `Semua (${allTasks.length})` },
          { id: 'open', label: `Belum Selesai (${openCount})` },
          { id: 'done', label: `Selesai (${doneCount})` },
        ]}
      />

      <div className="min-h-[220px]">
        {tasksQuery.isLoading || isDataLoading ? (
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[54px] animate-pulse rounded-[8px] border border-border-default bg-surface-subtle"
              />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[8px] border border-dashed border-border-default px-4 py-6 text-center">
            <div className="text-[13px] font-semibold text-ink-primary">
              {filter === 'done'
                ? 'Belum ada tugas yang selesai'
                : 'Semua tugas sudah tertangani'}
            </div>
            <p className="mt-1 text-[11.5px] text-ink-muted">
              Klik tombol + Tambah Task di pojok kanan atas untuk mencatat
              tugas baru.
            </p>
          </div>
        ) : (
          <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto pr-1">
            {filteredTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                assigneeName={
                  task.assigneeUuid
                    ? accountNameMap.get(task.assigneeUuid) ?? task.assigneeUuid
                    : undefined
                }
                onToggle={(id) => {
                  const target = allTasks.find((t) => t.id === id)
                  toggleMut.mutate(id, {
                    onSuccess: () => {
                      showToast({
                        variant: 'success',
                        title: target?.completed
                          ? 'Task dibuka kembali'
                          : 'Task selesai',
                        description: target?.title ?? 'Status task diperbarui.',
                      })
                    },
                  })
                }}
                onDelete={(id) => {
                  const target = allTasks.find((t) => t.id === id)
                  deleteMut.mutate(id, {
                    onSuccess: () => {
                      showToast({
                        variant: 'success',
                        title: 'Task dihapus',
                        description: target?.title ?? 'Task berhasil dihapus.',
                      })
                    },
                  })
                }}
              />
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <Suspense fallback={null}>
          <LazyTaskModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
          />
        </Suspense>
      )}
    </Card>
  )
}
