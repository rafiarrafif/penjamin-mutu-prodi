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
  if (/(3\s*tahun|per_3_tahun|triennial)/.test(combined)) return 36
  if (/(annual|year|tahun|angkatan)/.test(combined)) return 12
  return null
}

/**
 * Konvensi akademik Indonesia:
 * - Semester 1 (Ganjil): Juli (7) s.d. Desember (12)
 * - Semester 2 (Genap): Januari (1) s.d. Juni (6)
 */
export function inferSemesterFromMonth(monthNum: number): 1 | 2 {
  return monthNum >= 7 ? 1 : 2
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

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export interface GeneratedPeriodItem {
  label: string
  year: number
  month: number | null
  semester: 1 | 2 | null
  start_date: string
  end_date: string
}

function addMonthsIso(startDateIso: string, offsetMonths: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso.trim())
  if (!match) return ''
  const year = Number(match[1])
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])
  const dt = new Date(Date.UTC(year, monthIdx + offsetMonths, day))
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toISOString().slice(0, 10)
}

function shiftAcademicYearRange(
  text: string,
  acadStartYear: number,
): string | null {
  const rangeMatch = /(\d{4})\s*([/\-])\s*(\d{4})/.exec(text)
  if (!rangeMatch) return null
  const sep = rangeMatch[2]
  return text.replace(
    rangeMatch[0],
    `${acadStartYear}${sep}${acadStartYear + 1}`,
  )
}

function buildPeriodLabel(
  baseLabel: string,
  durationMonths: number,
  year: number,
  monthNum: number,
  semester: 1 | 2 | null,
  startYear: number,
  index: number,
): string {
  const trimmed = baseLabel.trim()
  if (index === 0 && trimmed) {
    return trimmed
  }

  if (trimmed) {
    const yearRegex = new RegExp(`\\b${startYear}\\b`, 'g')
    if (durationMonths >= 12) {
      const shiftedRange = shiftAcademicYearRange(trimmed, year)
      if (shiftedRange) return shiftedRange
      if (yearRegex.test(trimmed)) {
        return trimmed.replace(yearRegex, String(year))
      }
      return `${trimmed} (${year})`
    }
    if (durationMonths === 6) {
      const semLabel = semester === 1 ? 'Ganjil' : 'Genap'
      // Tahun ajaran: Ganjil (Jul-Des) = year/(year+1), Genap (Jan-Jun) = (year-1)/year
      const acadStart = semester === 1 ? year : year - 1
      const shiftedRange = shiftAcademicYearRange(trimmed, acadStart)
      if (shiftedRange) {
        const withSem = /\b(Ganjil|Genap)\b/i.test(shiftedRange)
          ? shiftedRange.replace(/\b(Ganjil|Genap)\b/i, semLabel)
          : `Semester ${semLabel} ${shiftedRange}`
        return withSem
      }
      if (yearRegex.test(trimmed)) {
        const replacedYear = trimmed.replace(yearRegex, String(year))
        return /\b(Ganjil|Genap)\b/i.test(replacedYear)
          ? replacedYear.replace(/\b(Ganjil|Genap)\b/i, semLabel)
          : `${replacedYear} ${semLabel}`
      }
      return `${trimmed} ${semLabel} ${year}`
    }
    if (durationMonths === 3) {
      const q = Math.ceil(monthNum / 3)
      return `${trimmed.replace(yearRegex, '').trim()} Q${q} ${year}`.trim()
    }
    if (durationMonths === 1) {
      const mName = MONTH_NAMES_ID[monthNum - 1] ?? String(monthNum)
      return `${trimmed.replace(yearRegex, '').trim()} ${mName} ${year}`.trim()
    }
    return `${trimmed} (${year})`
  }

  if (durationMonths >= 12) return `Tahun ${year}`
  if (durationMonths === 6) {
    return `Semester ${semester === 1 ? 'Ganjil' : 'Genap'} ${year}`
  }
  if (durationMonths === 3) {
    return `Kuartal ${Math.ceil(monthNum / 3)} ${year}`
  }
  return `${MONTH_NAMES_ID[monthNum - 1] ?? monthNum} ${year}`
}

export function generatePeriodSeries(opts: {
  startDateIso: string
  durationMonths: number
  untilYear: number
  baseLabel: string
  initialMonth?: number | null
  initialSemester?: 1 | 2 | null
  maxCount?: number
}): GeneratedPeriodItem[] {
  const {
    startDateIso,
    durationMonths,
    untilYear,
    baseLabel,
    initialMonth = null,
    initialSemester = null,
    maxCount = 60,
  } = opts

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso.trim())
  if (!match || !Number.isFinite(durationMonths) || durationMonths <= 0) {
    return []
  }

  const startYear = Number(match[1])
  if (untilYear < startYear) return []

  const results: GeneratedPeriodItem[] = []

  for (let i = 0; i < maxCount; i += 1) {
    const pStart = addMonthsIso(startDateIso, i * durationMonths)
    if (!pStart) break
    const y = Number(pStart.slice(0, 4))
    if (y > untilYear) break

    const m = Number(pStart.slice(5, 7))
    const pEnd = computePeriodEndDate(pStart, durationMonths)
    if (!pEnd) break

    const semester: 1 | 2 | null =
      durationMonths === 6
        ? inferSemesterFromMonth(m)
        : i === 0
          ? initialSemester
          : null

    const month: number | null =
      durationMonths === 1 ? m : i === 0 ? initialMonth : null

    results.push({
      label: buildPeriodLabel(
        baseLabel,
        durationMonths,
        y,
        m,
        semester,
        startYear,
        i,
      ),
      year: y,
      month,
      semester,
      start_date: pStart,
      end_date: pEnd,
    })
  }

  return results
}
