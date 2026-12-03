export interface ApiFieldError {
  field?: string
  message?: string
  code?: string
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
    super(options.description || options.title)
    this.name = 'ApiError'
    this.status = options.status
    this.title = options.title
    this.description = options.description
    this.errors = Array.isArray(options.errors)
      ? options.errors.filter(
          (item): item is ApiFieldError =>
            typeof item === 'object' && item !== null,
        )
      : []
  }
}

export function mapFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}
  const map: Record<string, string> = {}
  for (const item of error.errors) {
    if (typeof item.field === 'string' && item.field.trim() && item.message) {
      if (!map[item.field]) {
        map[item.field] = item.message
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
