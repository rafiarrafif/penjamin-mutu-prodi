import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type ButtonVariant =
  | 'action'
  | 'deep'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-outline'
  | 'google'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  loadingText?: string
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  action:
    'bg-brand-action text-white border-brand-action shadow-[0_1px_2px_rgba(6,78,115,0.14)] hover:bg-brand-action-hover hover:border-brand-action-hover focus-visible:ring-brand-action/30',
  deep: 'bg-brand-deep text-white border-brand-deep shadow-[0_2px_6px_rgba(6,78,115,0.18)] hover:bg-brand-deep-hover hover:border-brand-deep-hover focus-visible:ring-brand-deep/30',
  outline:
    'bg-surface text-[#2B343B] border-[#C5D2DC] shadow-[0_1px_2px_rgba(16,42,67,0.04)] hover:bg-[#F3F7FA] hover:border-[#9FB4C4] focus-visible:ring-brand-teal/20',
  ghost:
    'bg-transparent text-ink-muted border-transparent hover:bg-surface-subtle hover:text-ink-primary focus-visible:ring-brand-teal/20',
  danger:
    'bg-[#D9534F] text-white border-[#D9534F] shadow-[0_1px_2px_rgba(217,83,79,0.18)] hover:bg-[#C9302C] hover:border-[#C9302C] focus-visible:ring-[#D9534F]/30',
  'danger-outline':
    'bg-surface text-danger-text border-danger-border shadow-[0_1px_2px_rgba(217,83,79,0.05)] hover:bg-danger-soft hover:border-[#E5B0B0] focus-visible:ring-danger-text/20',
  google:
    'bg-white text-[#1E252B] border-[#C5D2DC] shadow-[0_2px_6px_rgba(16,42,67,0.06)] hover:bg-[#F5F9FC] hover:border-brand-action hover:shadow-[0_4px_12px_rgba(12,124,152,0.10)] focus-visible:ring-brand-action/30',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-[30px] px-3 text-[12px] font-semibold rounded-[6px]',
  md: 'h-[38px] px-4 text-[12.5px] font-semibold rounded-[6px]',
  lg: 'h-[44px] px-6 text-[13.5px] font-semibold rounded-[8px]',
}

export function Button({
  variant = 'action',
  size = 'md',
  isLoading = false,
  loadingText,
  disabled,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 border whitespace-nowrap transition-all duration-150 cursor-pointer select-none',
        'active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-3',
        'disabled:opacity-55 disabled:cursor-not-allowed disabled:active:translate-y-0',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      <span className="inline-flex items-center justify-center gap-2">
        {isLoading && loadingText ? loadingText : children}
      </span>
    </button>
  )
}
