export const ROLE_LEVEL: Record<string, number> = {
  lecturer: 0,
  kaprodi: 1,
  verifier: 1,
  verificator: 1,
  admin: 2,
  dekan: 3,
  director: 3,
}

export const KNOWN_ROLES = new Set([
  'lecturer',
  'verifier',
  'verificator',
  'admin',
  'director',
])

export function getRoleLevel(role?: string | null): number {
  if (!role) return -1
  return ROLE_LEVEL[role.toLowerCase()] ?? -1
}

export function isKnownRole(role?: string | null): boolean {
  if (!role) return false
  return KNOWN_ROLES.has(role.toLowerCase())
}

/**
 * Verifikator hanya boleh mengakses endpoint yang bersifat read-only.
 */
export function isReadOnlyRole(role?: string | null): boolean {
  const normalized = role?.toLowerCase()
  return normalized === 'verifier' || normalized === 'verificator'
}

export function hasMinimumRole(
  actualRole: string | null | undefined,
  minRole: string,
): boolean {
  const required =
    ROLE_LEVEL[minRole.toLowerCase()] ?? Number.MAX_SAFE_INTEGER
  return getRoleLevel(actualRole) >= required
}

/* ---------------------------------------------------------------------------
 * Matriks akses (semua role terautentikasi dianggap dikenali):
 *
 * - lecturer:    read/search semua data referensi (departemen, periode,
 *                frekuensi, kategori, kebutuhan data, user); CRUD submission
 *                terbatas kebutuhan data yang menjadi PIC departemen aktifnya;
 *                trigger/abort scoring untuk kebutuhan data yang terhubung
 *                dengan departemen aktifnya; akses penuh akun sendiri.
 * - verificator: hanya endpoint read.
 * - admin:       semua kecuali approval provision (dan perubahan role).
 * - director:    semua.
 * ------------------------------------------------------------------------ */

/** Read & search data referensi: departemen, periode, frekuensi, kategori,
 *  kebutuhan data, dan daftar user (non-deleted). Semua role. */
export function canReadReferenceData(role?: string | null): boolean {
  return isKnownRole(role)
}

/** Pencarian user (/accounts/find) — read-only, semua role. */
export function canSearchAccounts(role?: string | null): boolean {
  return isKnownRole(role)
}

/** Melihat halaman monitoring master data (read-only). Semua role. */
export function canViewMasterMonitoring(role?: string | null): boolean {
  return isKnownRole(role)
}

/** CRUD master data (kategori, frekuensi, periode, kebutuhan data,
 *  kolom template, metode scoring). Admin ke atas. */
export function canCrudMasterData(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

/** CRUD departemen beserta penugasan anggota & PIC. Admin ke atas. */
export function canCrudDepartments(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

/** CRUD akun user. Admin ke atas. */
export function canManageAccounts(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

/** Approval provision akun. Hanya Direktur. */
export function canApproveAccount(role?: string | null): boolean {
  return hasMinimumRole(role, 'director')
}

/** Mengubah role akun. Hanya Direktur. */
export function canChangeRole(role?: string | null): boolean {
  return hasMinimumRole(role, 'director')
}

/** Review keputusan submission (accept/reject/revision). Admin ke atas. */
export function canReviewSubmissions(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

export function canViewReviewQueue(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

/** Mengunggah / membuat versi baru submission.
 *  Lecturer, Admin, Direktur (Verifikator read-only). */
export function canUploadSubmissions(role?: string | null): boolean {
  return isKnownRole(role) && !isReadOnlyRole(role)
}

/** Trigger (calculate) dan abort scoring.
 *  Lecturer (terbatas kebutuhan data departemen aktifnya), Admin, Direktur. */
export function canTriggerScoring(role?: string | null): boolean {
  return isKnownRole(role) && !isReadOnlyRole(role)
}

/** CRUD metode scoring. Admin ke atas. */
export function canManageScoringMethods(role?: string | null): boolean {
  return hasMinimumRole(role, 'admin')
}

/** Toggle flag rahasia (secret) entry submission.
 *  Lecturer (untuk submission terkait penugasannya), Admin, Direktur. */
export function canToggleEntrySecret(role?: string | null): boolean {
  return isKnownRole(role) && !isReadOnlyRole(role)
}

/** Akses penuh & edit akun sendiri (/accounts/selfedit). Semua role. */
export function canEditOwnAccount(role?: string | null): boolean {
  return isKnownRole(role)
}

export function canEditOrDeleteAccountRow(
  actorRole?: string | null,
  targetRole?: string | null,
): boolean {
  const actor = actorRole?.toLowerCase()
  const target = targetRole?.toLowerCase()
  if (target === 'director' || target === 'dekan') {
    return actor === 'director' || actor === 'dekan'
  }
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
