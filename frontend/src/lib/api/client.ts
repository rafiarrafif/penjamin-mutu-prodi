import type { ZodTypeDef, z } from 'zod'
import { parseApiEnvelope, type ParsedEnvelope } from './envelope'
import { ApiError } from './errors'

export type OperationType = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE'

export const AUTH_UNAUTHORIZED_EVENT = 'simutu:auth-unauthorized'

export interface CallOptions<TData> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  schema?: z.ZodType<TData, ZodTypeDef, unknown>
  skipUnauthorizedEvent?: boolean
  treat404AsSuccess?: boolean
}

export async function call<TData = unknown>(
  path: string,
  operationType?: OperationType,
  body?: Record<string, unknown>,
  options: CallOptions<TData> = {},
): Promise<ParsedEnvelope<TData>> {
  const {
    method = 'POST',
    schema,
    skipUnauthorizedEvent = false,
    treat404AsSuccess = false,
  } = options

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const requestBody =
    method === 'GET'
      ? undefined
      : operationType
        ? { operationType, ...(body ?? {}) }
        : body

  let response: Response
  try {
    response = await fetch(`/api/proxy${normalizedPath}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(requestBody !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      credentials: 'same-origin',
      ...(requestBody !== undefined
        ? { body: JSON.stringify(requestBody) }
        : {}),
    })
  } catch {
    throw new ApiError({
      status: 0,
      title: 'Koneksi ke server gagal',
      description: 'Tidak dapat menghubungi proxy backend.',
      errors: [],
    })
  }

  let json: unknown = null
  try {
    json = await response.json()
  } catch {
    if (response.status === 404 && treat404AsSuccess) {
      return {
        status: 404,
        message: {
          title: 'Sesi sudah berakhir',
          description: 'Sesi telah dicabut sebelumnya.',
        },
        data: [],
      }
    }
    throw new ApiError({
      status: response.status || 500,
      title: 'Respons server tidak valid',
      description: 'Server mengembalikan respons non-JSON.',
      errors: [],
    })
  }

  if (response.status === 404 && treat404AsSuccess) {
    return {
      status: 404,
      message: {
        title: 'Sesi sudah berakhir',
        description: 'Sesi telah dicabut sebelumnya.',
      },
      data: [],
    }
  }

  if (response.status === 401 && !skipUnauthorizedEvent) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT))
    }
  }

  return parseApiEnvelope(json, response.status, schema)
}

export interface MultipartCallOptions<TData> {
  schema?: z.ZodType<TData, ZodTypeDef, unknown>
  onProgress?: (percent: number) => void
  signal?: AbortSignal
  skipUnauthorizedEvent?: boolean
}

export function callMultipart<TData = unknown>(
  path: string,
  formData: FormData,
  options: MultipartCallOptions<TData> = {},
): Promise<ParsedEnvelope<TData>> {
  const { schema, onProgress, signal, skipUnauthorizedEvent = false } = options
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (!formData.has('operationType')) {
    formData.append('operationType', 'CREATE')
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new ApiError({
          status: 0,
          title: 'Upload dibatalkan',
          description: 'Proses pengunggahan file dibatalkan oleh pengguna.',
          errors: [],
        }),
      )
      return
    }

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/proxy${normalizedPath}`)
    xhr.withCredentials = true
    xhr.setRequestHeader('Accept', 'application/json')

    const onAbort = () => {
      xhr.abort()
    }
    signal?.addEventListener('abort', onAbort, { once: true })

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(
          100,
          Math.round((event.loaded / event.total) * 100),
        )
        onProgress?.(percent)
      }
    }

    xhr.onabort = () => {
      signal?.removeEventListener('abort', onAbort)
      reject(
        new ApiError({
          status: 0,
          title: 'Upload dibatalkan',
          description: 'Proses pengunggahan file dibatalkan oleh pengguna.',
          errors: [],
        }),
      )
    }

    xhr.onerror = () => {
      signal?.removeEventListener('abort', onAbort)
      reject(
        new ApiError({
          status: 0,
          title: 'Koneksi ke server gagal',
          description: 'Gagal mengirim berkas ke proxy backend.',
          errors: [],
        }),
      )
    }

    xhr.onload = () => {
      signal?.removeEventListener('abort', onAbort)

      if (xhr.status === 401 && !skipUnauthorizedEvent) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT))
        }
      }

      if (xhr.status === 413) {
        reject(
          new ApiError({
            status: 413,
            title: 'Ukuran file melebihi batas',
            description: 'Ukuran file melebihi batas maksimum 10 MB.',
            errors: [],
          }),
        )
        return
      }

      let json: unknown = null
      try {
        json = xhr.responseText ? JSON.parse(xhr.responseText) : null
      } catch {
        reject(
          new ApiError({
            status: xhr.status || 500,
            title: 'Respons server tidak valid',
            description: 'Server mengembalikan respons non-JSON.',
            errors: [],
          }),
        )
        return
      }

      try {
        resolve(parseApiEnvelope(json, xhr.status, schema))
      } catch (err) {
        reject(err)
      }
    }

    xhr.send(formData)
  })
}
