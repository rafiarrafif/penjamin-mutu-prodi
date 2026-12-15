export const ROLE_LEVEL: Record<string, number> = {
  lecturer: 0,
  kaprodi: 1,
  verifier: 1,
  verificator: 1,
  admin: 2,
  dekan: 3,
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
  const target = targetRole?.toLowerCase()
  if (target === 'director' || target === 'dekan') return false
  return canManageAccounts(actorRole)
}

export function canCrudPrograms(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canManageProgramMembers(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canReviewInProgramScope(role?: string | null): boolean {
  const r = role?.toLowerCase()
  return r === 'kaprodi' || hasMinimumRole(role, 'admin')
}

export function canInputManualScore(
  role?: string | null,
  isPic = false,
): boolean {
  const r = role?.toLowerCase()
  return (
    isPic ||
    r === 'verificator' ||
    r === 'verifier' ||
    hasMinimumRole(role, 'admin')
  )
}

export function canFinalizeOrOverrideScore(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canCommentOnScore(role?: string | null): boolean {
  return getRoleLevel(role) >= 0
}

export function canSendCoverageReminder(role?: string | null): boolean {
  const r = role?.toLowerCase()
  return r === 'kaprodi' || hasMinimumRole(role, 'admin')
}

export function formatRoleLabel(role?: string | null): string {
  switch (role?.toLowerCase()) {
    case 'director':
      return 'Direktur'
    case 'dekan':
      return 'Dekan'
    case 'kaprodi':
      return 'Kaprodi'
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
