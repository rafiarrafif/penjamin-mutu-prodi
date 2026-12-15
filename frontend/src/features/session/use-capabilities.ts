'use client'

import { ApiError } from '@/lib/api/errors'

/**
 * useCapabilities — sengaja disederhanakan.
 *
 * Pendekatan probe (9 request paralel saat login) tidak reliable:
 * race condition antara cookie dan probe, error 500/timeout yang
 * diinterpretasikan sebagai "diblokir", menyebabkan seluruh menu hilang.
 *
 * Solusi: tampilkan menu berdasarkan RBAC statis (rbac.ts).
 * Error 403 dari halaman ditangani oleh isForbiddenError() + <FeatureUnavailable>.
 */

export type CapabilityKey =
  | 'departments'
  | 'categories'
  | 'frequencies'
  | 'periods'
  | 'requirements'
  | 'submissions'
  | 'accounts'
  | 'scoringResults'
  | 'scoringMethods'

export type Capabilities = Record<CapabilityKey, boolean>

/**
 * Selalu mengembalikan `data: undefined` sehingga `has(key)` di AppShell
 * selalu fallback ke `true` — menu ditampilkan penuh, bukan disembunyikan
 * oleh probe yang bisa salah.
 */
export function useCapabilities() {
  return {
    data: undefined as Capabilities | undefined,
    isLoading: false,
  }
}

/** True bila error adalah penolakan akses (dipakai di halaman, bukan sidebar). */
export function isForbiddenError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403)
}
