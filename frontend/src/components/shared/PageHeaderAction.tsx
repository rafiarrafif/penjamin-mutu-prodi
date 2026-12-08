'use client'

import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'

export interface PageHeaderActionProps extends Omit<ButtonProps, 'children'> {
  label: string
  icon?: ReactNode
}

export function PageHeaderAction({
  label,
  icon,
  variant = 'action',
  size = 'md',
  type = 'button',
  ...rest
}: PageHeaderActionProps) {
  return (
    <Button variant={variant} size={size} type={type} {...rest}>
      {icon ?? <Plus className="h-4 w-4" aria-hidden="true" />}
      <span>{label}</span>
    </Button>
  )
}
