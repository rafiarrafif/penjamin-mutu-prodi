export interface FrequencyPreset {
  code: string
  label: string
  months: number
  description: string
}

export const FREQUENCY_PRESETS: FrequencyPreset[] = [
  {
    code: 'monthly',
    label: 'Bulanan',
    months: 1,
    description: '1 bulan kalender',
  },
  {
    code: 'quarterly',
    label: 'Per Kuartal',
    months: 3,
    description: '3 bulan (triwulan)',
  },
  {
    code: 'semester',
    label: 'Per Semester',
    months: 6,
    description: '6 bulan (ganjil/genap)',
  },
  {
    code: 'annual',
    label: 'Tahunan',
    months: 12,
    description: '12 bulan (1 tahun)',
  },
]

export function inferFrequencyMonths(
  frequencyCode: string,
  frequencyLabel?: string,
): number | null {
  const combined = `${frequencyCode} ${frequencyLabel ?? ''}`.toLowerCase()
  if (/(month|bulan)/.test(combined)) return 1
  if (/(quarter|kuartal|triwulan)/.test(combined)) return 3
  if (/semester/.test(combined)) return 6
  if (/(annual|year|tahun)/.test(combined)) return 12
  return null
}

export function computePeriodEndDate(
  startDateIso: string,
  months: number,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso.trim())
  if (!match || !Number.isFinite(months) || months <= 0) return ''

  const year = Number(match[1])
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])

  const endUtc = new Date(Date.UTC(year, monthIdx + months, day - 1))
  if (Number.isNaN(endUtc.getTime())) return ''
  return endUtc.toISOString().slice(0, 10)
}
