'use client'

import { useEffect, useId, type ReactNode } from 'react'

export interface FormDialogProps {
  open: boolean
  title: string
  description?: string
  size?: 'md' | 'lg'
  onClose: () => void
  children: ReactNode
}

export function FormDialog({
  open,
  title,
  description,
  size = 'md',
  onClose,
  children,
}: FormDialogProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-primary/40 p-2 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          size === 'lg' ? 'max-w-[820px]' : 'max-w-[500px]'
        } max-h-[92dvh] overflow-y-auto rounded-[12px] border border-border-default bg-surface shadow-[0_12px_32px_-8px_rgba(15,23,42,0.2)] sm:rounded-[10px]`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#EEF3F7] bg-surface/95 px-4 py-3.5 backdrop-blur-sm sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h3
              id={titleId}
              className="text-[15px] font-semibold text-ink-primary sm:text-[16px]"
            >
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-[12px] text-ink-muted sm:text-[12.5px]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[18px] leading-none font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  )
}
