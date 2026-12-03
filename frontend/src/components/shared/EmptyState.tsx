import type { ReactNode } from 'react'

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-border-strong bg-surface-tinted/50 px-4 py-8 text-center">
      <p className="m-0 text-[14px] font-semibold text-ink-primary">{title}</p>
      {description && (
        <p className="mt-1 max-w-[420px] text-[12.5px] text-ink-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
