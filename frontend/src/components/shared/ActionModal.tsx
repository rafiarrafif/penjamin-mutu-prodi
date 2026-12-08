'use client'

import { useEffect, type ReactNode } from 'react'
import { FormDialog } from '@/components/shared/FormDialog'

export interface ActionModalProps {
  isOpen: boolean
  title: string
  description?: string
  size?: 'md' | 'lg'
  isSubmitting?: boolean
  resetOnClose?: boolean
  onReset?: () => void
  onClose: () => void
  children: ReactNode
}

export function ActionModal({
  isOpen,
  title,
  description,
  size = 'md',
  isSubmitting = false,
  resetOnClose = true,
  onReset,
  onClose,
  children,
}: ActionModalProps) {
  useEffect(() => {
    if (!isOpen && resetOnClose && onReset) {
      onReset()
    }
  }, [isOpen, resetOnClose, onReset])

  function handleSafeClose() {
    if (isSubmitting) return
    onClose()
  }

  return (
    <FormDialog
      open={isOpen}
      title={title}
      description={description}
      size={size}
      onClose={handleSafeClose}
    >
      {children}
    </FormDialog>
  )
}
