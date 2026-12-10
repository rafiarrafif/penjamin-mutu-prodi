import {
  ApiError,
  formatApiFieldErrors,
  getStatusLabel,
  mapFieldErrors,
} from '@/lib/api/errors'

export interface NormalizedApiError {
  status: number
  title: string
  description: string
  fieldErrors: Record<string, string>
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof ApiError) {
    const label = getStatusLabel(error)
    const detail = formatApiFieldErrors(error.errors)
    return {
      status: error.status,
      title: label.title,
      description: detail
        ? `${label.description} (${detail})`
        : label.description,
      fieldErrors: mapFieldErrors(error),
    }
  }

  return {
    status: 500,
    title: 'Terjadi kesalahan',
    description:
      error instanceof Error ? error.message : 'Permintaan gagal diproses.',
    fieldErrors: {},
  }
}

export function emptyStringToNull<T extends Record<string, unknown>>(
  payload: T,
  nullableKeys?: (keyof T)[],
): T {
  const result = { ...payload }
  const keys = nullableKeys ?? (Object.keys(result) as (keyof T)[])
  for (const key of keys) {
    if (result[key] === '') {
      ;(result as Record<string, unknown>)[key as string] = null
    }
  }
  return result
}

export function omitEmptyStrings<T extends Record<string, unknown>>(
  payload: T,
): Partial<T> {
  const result: Partial<T> = {}
  for (const [key, value] of Object.entries(payload)) {
    if (value !== '' && value !== undefined) {
      ;(result as Record<string, unknown>)[key] = value
    }
  }
  return result
}

export function toIsoDateOnly(value: string | Date | null | undefined): string {
  if (!value) return ''
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10)
  }
  return value.slice(0, 10)
}

export function toIsoDateTime(
  value: string | Date | null | undefined,
): string | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function toFormData(payload: Record<string, unknown>): FormData {
  const formData = new FormData()
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) continue
    if (value instanceof Blob) {
      formData.append(key, value)
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) {
          formData.append(key, item instanceof Blob ? item : String(item))
        }
      }
    } else {
      formData.append(key, String(value))
    }
  }
  return formData
}
