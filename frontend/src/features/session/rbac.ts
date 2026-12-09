export const ROLE_LEVEL: Record<string, number> = {
  lecturer: 0,
  verifier: 1,
  verificator: 1,
  admin: 2,
  director: 3,
}

export function getRoleLevel(role?: string | null): number {
  if (!role) return -1
  return ROLE_LEVEL[role.toLowerCase()] ?? -1
}

export function hasMinimumRole(
  actualRole: string | null | undefined,
  minRole: string,
): boolean {
  const required =
    ROLE_LEVEL[minRole.toLowerCase()] ?? Number.MAX_SAFE_INTEGER
  return getRoleLevel(actualRole) >= required
}

export function canCrudMasterData(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canViewMasterMonitoring(role?: string | null): boolean {
  return hasMinimumRole(role, 'verificator')
}

export function canCrudDepartments(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canManageAccounts(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canApproveAccount(role?: string | null): boolean {
  return hasMinimumRole(role, 'director')
}

export function canChangeRole(role?: string | null): boolean {
  return hasMinimumRole(role, 'director')
}

export function canReviewSubmissions(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canToggleEntrySecret(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canViewReviewQueue(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canEditOrDeleteAccountRow(
  actorRole?: string | null,
  targetRole?: string | null,
): boolean {
  if (targetRole?.toLowerCase() === 'director') return false
  return canManageAccounts(actorRole)
}

export function formatRoleLabel(role?: string | null): string {
  switch (role?.toLowerCase()) {
    case 'director':
      return 'Direktur'
    case 'admin':
      return 'Admin'
    case 'verificator':
    case 'verifier':
      return 'Verifikator'
    case 'lecturer':
      return 'Dosen'
    default:
      return role || 'Pengguna'
  }
}
