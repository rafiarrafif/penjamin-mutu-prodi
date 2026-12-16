import { describe, expect, it } from 'vitest'
import {
  generatePeriodSeries,
  inferSemesterFromMonth,
} from '@/lib/documents/frequency-presets'

describe('Period Presets & Academic Year / Semester Automation', () => {
  it('increments YYYY/YYYY academic year ranges properly', () => {
    const series = generatePeriodSeries({
      startDateIso: '2024-07-01',
      durationMonths: 12,
      untilYear: 2026,
      baseLabel: '2024/2025',
    })

    expect(series.map((s) => s.label)).toEqual([
      '2024/2025',
      '2025/2026',
      '2026/2027',
    ])
    expect(series[1].start_date).toBe('2025-07-01')
    expect(series[1].end_date).toBe('2026-06-30')
  })

  it('uses Juli = Semester 1 (Ganjil) and Januari = Semester 2 (Genap)', () => {
    expect(inferSemesterFromMonth(7)).toBe(1)
    expect(inferSemesterFromMonth(12)).toBe(1)
    expect(inferSemesterFromMonth(1)).toBe(2)
    expect(inferSemesterFromMonth(6)).toBe(2)

    const series = generatePeriodSeries({
      startDateIso: '2024-07-01',
      durationMonths: 6,
      untilYear: 2026,
      baseLabel: 'Semester Ganjil 2024/2025',
    })

    expect(series.map((s) => [s.semester, s.label])).toEqual([
      [1, 'Semester Ganjil 2024/2025'],
      [2, 'Semester Genap 2024/2025'],
      [1, 'Semester Ganjil 2025/2026'],
      [2, 'Semester Genap 2025/2026'],
      [1, 'Semester Ganjil 2026/2027'],
    ])
  })
})
