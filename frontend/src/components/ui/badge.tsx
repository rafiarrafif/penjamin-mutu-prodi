import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const VARIANT_CLASSES: Record<
  'default' | 'secondary' | 'outline',
  string
> = {
  default: 'border-transparent bg-brand-teal text-white',
  secondary: 'border-transparent bg-slate-100 text-slate-700',
  outline: 'border-border-default bg-white text-ink-secondary',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline'
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[11px] font-semibold',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  )
}
