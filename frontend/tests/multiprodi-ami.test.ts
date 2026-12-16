import { describe, expect, it } from 'vitest'
import {
  canCrudPrograms,
  canFinalizeOrOverrideScore,
  canInputManualScore,
  canReviewInProgramScope,
  canSendCoverageReminder,
} from '@/features/session/rbac'
import {
  CoverageItemSchema,
  ProgramFormSchema,
} from '@/lib/api/schemas/program'
import {
  ManualScoreFormSchema,
  ScoringCommentFormSchema,
} from '@/lib/api/schemas/scoring'
import {
  AMI_18_INDICATORS,
  evaluateAmiIndicator,
} from '@/lib/scoring/ami-indicators'

describe('AMI 18 Indicators & Excel Oracles (Fase 5)', () => {
  it('registers all 18 AMI indicators', () => {
    expect(AMI_18_INDICATORS).toHaveLength(18)
  })

  it('passes HKI oracle: (0, 4, 0, 1, 12) -> 3.5', () => {
    const score = evaluateAmiIndicator('AMI-18', {
      na: 0,
      nb: 4,
      nc: 0,
      nd: 1,
      ndtps: 12,
    })
    expect(score).toBeCloseTo(3.5, 4)
  })

  it('passes Jumlah PkM oracle: (0, 1, 7, 12) -> 2.2778', () => {
    const score = evaluateAmiIndicator('AMI-10', {
      ni: 0,
      nn: 1,
      nl: 7,
      ndtps: 12,
    })
    expect(score).toBeCloseTo(2.2778, 4)
  })

  it('passes Jumlah Penelitian oracle: (0, 0, 10, 12) -> 2', () => {
    const score = evaluateAmiIndicator('AMI-12', {
      ni: 0,
      nn: 0,
      nl: 10,
      ndtps: 12,
    })
    expect(score).toBeCloseTo(2, 4)
  })

  it('passes Dana PkM example oracle: DPkMD 3.75 -> 3.0', () => {
    const score = evaluateAmiIndicator('AMI-11', { dpkmd: 3.75 })
    expect(score).toBeCloseTo(3.0, 4)
  })

  it('passes Dana Penelitian example oracle: DPD 8 -> 3.2', () => {
    const score = evaluateAmiIndicator('AMI-13', { dpd: 8 })
    expect(score).toBeCloseTo(3.2, 4)
  })

  it('passes Skor Sitasi oracle: RS 0.9167 -> 4', () => {
    const score = evaluateAmiIndicator('AMI-14', {
      nas: 11,
      ndtps: 12,
    })
    expect(score).toBe(4)
  })

  it('passes Mahasiswa Terlibat Penelitian oracle: 30% -> 4', () => {
    const score = evaluateAmiIndicator('AMI-15', { npm: 30, npd: 100 })
    expect(score).toBe(4)
  })

  it('passes Keterlibatan Mahasiswa PkM oracle: 75% -> 4', () => {
    const score = evaluateAmiIndicator('AMI-16', { npkmm: 75, npkmd: 100 })
    expect(score).toBe(4)
  })

  it('passes Publikasi oracle: RI 1.1667 -> 4', () => {
    const score = evaluateAmiIndicator('AMI-17', {
      na1: 0,
      na2: 0,
      na3: 0,
      na4: 14,
      nb1: 0,
      nb2: 0,
      nb3: 0,
      nc1: 0,
      nc2: 0,
      nc3: 0,
      ndtps: 12,
    })
    expect(score).toBe(4)
  })

  it('evaluates Bukti Sahih 7 Unsur (#7) formula', () => {
    const score = evaluateAmiIndicator('AMI-07', {
      a_val: 4,
      b_val: 3,
      c_val: 4,
    })
    expect(score).toBeCloseTo(3.6, 4)
  })
})

describe('Multi-Prodi Schemas & RBAC (Fase 1-3)', () => {
  it('validates ProgramFormSchema and rejects invalid code', () => {
    expect(
      ProgramFormSchema.safeParse({
        code: 'SD-S1',
        name: 'S1 Sains Data',
        level: 'S1',
        kind: 'PRODI',
        is_active: true,
      }).success,
    ).toBe(true)

    expect(
      ProgramFormSchema.safeParse({
        code: 'SD S1!',
        name: 'S1 Sains Data',
      }).success,
    ).toBe(false)
  })

  it('rejects empty manual score or missing reason, and allows free-form string scores', () => {
    expect(
      ManualScoreFormSchema.safeParse({
        manual_score: '3.5',
        manual_reason: '',
      }).success,
    ).toBe(false)

    expect(
      ManualScoreFormSchema.safeParse({
        manual_score: '   ',
        manual_reason: 'Skor kosong',
      }).success,
    ).toBe(false)

    expect(
      ManualScoreFormSchema.safeParse({
        manual_score: 'Baik Sekali (85%)',
        manual_reason: 'Sesuai verifikasi dokumen SK',
      }).success,
    ).toBe(true)

    expect(
      ManualScoreFormSchema.safeParse({
        manual_score: 3.5,
        manual_reason: 'Sesuai verifikasi dokumen SK',
      }).success,
    ).toBe(true)
  })

  it('validates ScoringCommentFormSchema and CoverageItemSchema', () => {
    expect(
      ScoringCommentFormSchema.safeParse({
        kind: 'PERTANYAAN',
        body: 'Mohon lampirkan bukti tambahan.',
      }).success,
    ).toBe(true)

    expect(
      CoverageItemSchema.safeParse({
        program_id: '11111111-1111-4111-8111-111111111101',
        program_name: 'S1 Sains Data',
        requirement_id: '22222222-2222-4222-8222-222222222201',
        requirement_name: 'Profil Dosen',
        period_id: '33333333-3333-4333-8333-333333333301',
        coverage_status: 'belum',
      }).success,
    ).toBe(true)
  })

  it('enforces multi-prodi and manual scoring RBAC matrix', () => {
    expect(canInputManualScore('verificator')).toBe(true)
    expect(canFinalizeOrOverrideScore('verificator')).toBe(false)
    expect(canCrudPrograms('verificator')).toBe(false)

    expect(canReviewInProgramScope('kaprodi')).toBe(true)
    expect(canSendCoverageReminder('kaprodi')).toBe(true)
    expect(canInputManualScore('kaprodi')).toBe(false)
    expect(canCrudPrograms('kaprodi')).toBe(false)

    expect(canCrudPrograms('admin')).toBe(true)
    expect(canFinalizeOrOverrideScore('admin')).toBe(true)
    expect(canCrudPrograms('dekan')).toBe(true)
    expect(canFinalizeOrOverrideScore('dekan')).toBe(true)

    expect(canInputManualScore('lecturer')).toBe(false)
    expect(canCrudPrograms('lecturer')).toBe(false)
  })
})
