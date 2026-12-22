import { describe, expect, it } from 'vitest'
import { ScoringMethodFormSchema } from '@/lib/api/schemas/scoring'
import { formatScoringTarget } from '@/lib/scoring/target-unit'

describe('Scoring Target & Unit Flexibility', () => {
  it('accepts unrestricted non-negative integer targets (e.g. count 250 or salary 5000000) and rejects decimals', () => {
    const res1 = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Jumlah Publikasi',
      formula: 'count(Judul)',
      success_rate: 250,
      target_unit: 'angka',
      description: '',
    })
    expect(res1.success).toBe(true)

    const resSalary = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Target Gaji Lulusan',
      formula: 'mean(Gaji)',
      success_rate: 5000000,
      target_unit: 'Rp',
    })
    expect(resSalary.success).toBe(true)

    const resDecimal = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Skor Desimal',
      formula: 'mean(Skor)',
      success_rate: 3.5,
      target_unit: 'skor',
    })
    expect(resDecimal.success).toBe(false)
  })

  it('formats integer targets according to unit without forcing percentage', () => {
    expect(formatScoringTarget(80, '%')).toBe('80%')
    expect(formatScoringTarget(150, 'angka')).toBe('150')
    expect(formatScoringTarget(5000000, 'Rp')).toBe('Rp 5.000.000')
    expect(formatScoringTarget(4, 'skor')).toBe('4 skor')
    expect(formatScoringTarget(12, 'dosen')).toBe('12 dosen')
    expect(formatScoringTarget(150, null)).toBe('150')
    expect(formatScoringTarget(null, '%')).toBe('—')
  })
})
