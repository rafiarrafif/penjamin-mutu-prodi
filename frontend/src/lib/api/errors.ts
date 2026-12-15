export interface ApiFieldError {
  field?: string
  path?: string
  property?: string
  message?: string
  summary?: string
  code?: string
}

const TECHNICAL_ERROR_PATTERN =
  /invalid\s+`?prisma\.|invocation:|unknown\s+field|unknown\s+argument|does not exist in the current database|available options are marked|\/var\/www\/|econnrefused|etimedout|enotfound|internal server error|syntaxerror|typeerror/i

const UNREGISTERED_ACCOUNT_PATTERN =
  /invalid account|does not have a recognized role|recognized account role/i

export function sanitizeUserErrorMessage(
  status: number,
  rawTitle: string,
  rawDescription: string,
): { title: string; description: string } {
  const combined = `${rawTitle} ${rawDescription}`.trim()

  if (UNREGISTERED_ACCOUNT_PATTERN.test(combined)) {
    return {
      title: 'Akun belum terdaftar',
      description:
        'Maaf, akun Anda belum terdaftar atau belum memiliki akses.',
    }
  }

  if (status >= 500 || TECHNICAL_ERROR_PATTERN.test(combined)) {
    return {
      title: 'Terjadi gangguan pada server',
      description:
        'Mohon maaf, permintaan belum dapat diproses saat ini. Silakan coba beberapa saat lagi.',
    }
  }

  return {
    title: rawTitle || 'Terjadi kesalahan',
    description:
      rawDescription || 'Permintaan tidak dapat diproses saat ini.',
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly description: string
  readonly errors: ApiFieldError[]

  constructor(options: {
    status: number
    title: string
    description: string
    errors?: unknown[]
  }) {
    const clean = sanitizeUserErrorMessage(
      options.status,
      options.title,
      options.description,
    )
    super(clean.description || clean.title)
    this.name = 'ApiError'
    this.status = options.status
    this.title = clean.title
    this.description = clean.description
    this.errors = Array.isArray(options.errors)
      ? options.errors.filter(
          (item): item is ApiFieldError =>
            typeof item === 'object' && item !== null,
        )
      : []
  }
}

export function formatApiFieldErrors(errors: ApiFieldError[]): string {
  return errors
    .map((item) => {
      const key = (item.field || item.path || item.property || '')
        .replace(/^\//, '')
        .trim()
      const msg = (item.message || item.summary || '').trim()
      if (key && msg) return `${key}: ${msg}`
      return msg || key
    })
    .filter(Boolean)
    .join(' | ')
}

export function formatApiError(error: unknown): string {
  if (error instanceof ApiError) {
    const fieldMsg = formatApiFieldErrors(error.errors)
    return fieldMsg
      ? `${error.description || error.title} (${fieldMsg})`
      : error.description || error.title
  }
  if (error instanceof Error) return error.message
  return 'Terjadi kesalahan pada server.'
}

export function mapFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}
  const map: Record<string, string> = {}
  for (const item of error.errors) {
    const rawKey = (item.field || item.path || item.property || '')
      .replace(/^\//, '')
      .trim()
    const msg = item.message || item.summary
    if (rawKey && msg) {
      if (!map[rawKey]) {
        map[rawKey] = msg
      }
    }
  }
  return map
}

export function getStatusLabel(error: ApiError): {
  title: string
  description: string
} {
  switch (error.status) {
    case 401:
      return {
        title: error.title || 'Sesi berakhir',
        description:
          error.description || 'Silakan masuk kembali untuk melanjutkan.',
      }
    case 403:
      return {
        title: error.title || 'Tidak punya akses',
        description:
          error.description ||
          'Peran Anda tidak memiliki izin untuk operasi ini.',
      }
    case 404:
      return {
        title: error.title || 'Data tidak ditemukan',
        description:
          error.description ||
          'Data mungkin sudah dihapus atau dipindahkan pihak lain.',
      }
    case 502:
      return {
        title: error.title || 'Profil Google tidak valid',
        description:
          error.description ||
          'Layanan Google mengembalikan profil yang tidak dapat divalidasi.',
      }
    default:
      return {
        title: error.title || 'Permintaan gagal',
        description:
          error.description ||
          'Terjadi kesalahan saat memproses permintaan.',
      }
  }
}
