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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/35 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          size === 'lg' ? 'max-w-[820px]' : 'max-w-[500px]'
        } max-h-[90vh] overflow-y-auto rounded-[10px] border border-border-default bg-surface p-5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)]`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id={titleId}
              className="text-[16px] font-semibold text-ink-primary"
            >
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-[12.5px] text-ink-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded px-2 py-1 text-[13px] font-semibold text-ink-muted hover:bg-surface-subtle cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
