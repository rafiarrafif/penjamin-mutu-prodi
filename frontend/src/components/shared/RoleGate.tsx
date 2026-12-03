'use client'

import type { ReactNode } from 'react'
import { hasMinimumRole } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'

export interface RoleGateProps {
  min: 'lecturer' | 'verificator' | 'verifier' | 'admin' | 'director'
  fallback?: ReactNode
  children: ReactNode
}

export function RoleGate({ min, fallback = null, children }: RoleGateProps) {
  const { role } = useSession()
  if (!hasMinimumRole(role, min)) {
    return <>{fallback}</>
  }
  return <>{children}</>
}
