import { describe, expect, it } from 'vitest'
import { ScoringMethodFormSchema } from '@/lib/api/schemas/scoring'
import { formatScoringTarget } from '@/lib/scoring/target-unit'

describe('Scoring Target & Unit Flexibility', () => {
  it('accepts non-percentage numeric targets above 100 and decimals', () => {
    const res1 = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Jumlah Publikasi',
      formula: 'count(Judul)',
      success_rate: 250,
      target_unit: 'angka',
      description: '',
    })
    expect(res1.success).toBe(true)

    const res2 = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Skor AMI',
      formula: 'mean(Skor)',
      success_rate: 3.5,
      target_unit: 'skor',
    })
    expect(res2.success).toBe(true)
  })

  it('formats targets according to unit without forcing percentage', () => {
    expect(formatScoringTarget(80, '%')).toBe('80%')
    expect(formatScoringTarget(150, 'angka')).toBe('150')
    expect(formatScoringTarget(3.5, 'skor')).toBe('3.5 skor')
    expect(formatScoringTarget(12, 'dosen')).toBe('12 dosen')
    expect(formatScoringTarget(150, null)).toBe('150')
    expect(formatScoringTarget(3.5, null)).toBe('3.5')
    expect(formatScoringTarget(null, '%')).toBe('—')
  })
})
