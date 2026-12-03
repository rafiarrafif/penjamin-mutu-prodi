import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function InfoBanner({
  title,
  children,
  className,
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-3 text-[12px] leading-relaxed text-[#6E7E8A]',
        className,
      )}
    >
      {title && (
        <strong className="mb-0.5 block text-[11.5px] font-bold text-ink-secondary">
          {title}
        </strong>
      )}
      <div>{children}</div>
    </div>
  )
}

export function DangerBanner({
  title,
  children,
  className,
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-[6px] border border-danger-border bg-danger-soft px-3.5 py-3 text-[12px] leading-relaxed text-danger-text',
        className,
      )}
    >
      {title && (
        <strong className="mb-0.5 block text-[11.5px] font-bold">
          ! {title}
        </strong>
      )}
      <div>{children}</div>
    </div>
  )
}

export function SuccessBanner({
  title,
  children,
  className,
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="status"
      className={cn(
        'rounded-[6px] border border-success-border bg-success-soft px-3.5 py-3 text-[12px] leading-relaxed text-success-text',
        className,
      )}
    >
      {title && (
        <strong className="mb-0.5 block text-[11.5px] font-bold">
          [OK] {title}
        </strong>
      )}
      <div>{children}</div>
    </div>
  )
}
