import { describe, expect, it } from 'vitest'
import type { DataRequirement } from '@/lib/api/schemas/document'
import type { Submission } from '@/lib/api/schemas/submission'
import {
  buildCrossColumnSymbol,
  extractCrossRefsFromFormula,
  findSamePeriodSubmission,
  toRequirementAlias,
} from '@/lib/scoring/cross-requirement'
import { evaluateScoringFormula } from '@/lib/scoring/formula-engine'

const MOCK_REQS: DataRequirement[] = [
  {
    id: 'req-lomba',
    name: 'Lomba Bidang Akademik',
    dataCategoryId: 'cat-1',
    frequencyCode: 'semester',
  },
  {
    id: 'req-mhs',
    name: 'Mahasiswa Aktif',
    dataCategoryId: 'cat-1',
    frequencyCode: 'semester',
  },
]

function makeSub(partial: Partial<Submission> & { id: string }): Submission {
  return {
    data_requirement_id: 'req-mhs',
    period_id: 'per-2026-1',
    account_id_submitter: 'acc-1',
    program_study_id: 'prog-sd',
    program_id: 'prog-sd',
    program_code: 'SD',
    program_name: 'Sains Data',
    program_study: null,
    status: 'accept',
    version: 1,
    is_late: false,
    created_at: '2026-08-01T00:00:00Z',
    ...partial,
  }
}

describe('Cross-requirement scoring & same-period enforcement', () => {
  it('builds unambiguous cross-requirement symbols and extracts references', () => {
    const alias = toRequirementAlias('Mahasiswa Aktif', MOCK_REQS, 'req-mhs')
    expect(alias).toBe('ref_mahasiswa_aktif')

    const sym = buildCrossColumnSymbol(alias, 'NIM')
    expect(sym).toBe('ref_mahasiswa_aktif__NIM')

    const formula = `round((countd(NIM) / countd(${sym})) * 100, 2)`
    const detected = extractCrossRefsFromFormula(formula, MOCK_REQS)
    expect(detected.hasCrossRefs).toBe(true)
    expect(detected.unresolvedAliases).toEqual([])
    expect(detected.refs).toEqual([
      {
        alias: 'ref_mahasiswa_aktif',
        requirementId: 'req-mhs',
        requirementName: 'Mahasiswa Aktif',
        columns: ['NIM'],
      },
    ])

    const evalRes = evaluateScoringFormula(formula, {
      NIM: ['M01', 'M02', 'M02'],
      [sym]: ['M01', 'M02', 'M03', 'M04'],
    })
    expect(evalRes.ok).toBe(true)
    if (evalRes.ok) {
      expect(evalRes.value).toBe(50)
    }
  })

  it('strictly matches only submissions from the SAME period (and matching prodi)', () => {
    const subs: Submission[] = [
      makeSub({
        id: 'sub-old-period',
        data_requirement_id: 'req-mhs',
        period_id: 'per-2025-2',
        program_study_id: 'prog-sd',
        program_id: 'prog-sd',
      }),
      makeSub({
        id: 'sub-other-prodi',
        data_requirement_id: 'req-mhs',
        period_id: 'per-2026-1',
        program_study_id: 'prog-if',
        program_id: 'prog-if',
      }),
      makeSub({
        id: 'sub-match-v1',
        data_requirement_id: 'req-mhs',
        period_id: 'per-2026-1',
        program_study_id: 'prog-sd',
        program_id: 'prog-sd',
        version: 1,
      }),
      makeSub({
        id: 'sub-match-v2',
        data_requirement_id: 'req-mhs',
        period_id: 'per-2026-1',
        program_study_id: 'prog-sd',
        program_id: 'prog-sd',
        version: 2,
      }),
    ]

    // Must return null when target period has no submission
    expect(
      findSamePeriodSubmission(subs, 'req-mhs', 'per-2027-1', 'prog-sd'),
    ).toBeNull()

    // Must return latest version from the SAME period and SAME program
    const matched = findSamePeriodSubmission(
      subs,
      'req-mhs',
      'per-2026-1',
      'prog-sd',
    )
    expect(matched?.id).toBe('sub-match-v2')
  })
})
