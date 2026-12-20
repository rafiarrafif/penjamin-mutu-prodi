import { describe, expect, it } from 'vitest'
import { DepartmentSchema } from '@/lib/api/schemas/department'
import { ProgramSchema } from '@/lib/api/schemas/program'
import {
  formatFriendlyError,
  formatFriendlyScoringStatus,
} from '@/lib/api/friendly-errors'
import { canEditOrDeleteAccountRow } from '@/features/session/rbac'
import { handleMultiprodiFallback } from '@/server/multiprodi-bff'

describe('Recent Bug Fixes & Miniworld Regression Suite', () => {
  it('normalizes ProgramSchema code from sortname/slug/level without undefined', () => {
    const p1 = ProgramSchema.parse({
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Sains Data',
      slug: 'sains-data',
      sortname: null,
      level: 'S1',
    })
    expect(p1.code).toBe('SAINS-DATA')

    const p2 = ProgramSchema.parse({
      id: '11111111-1111-4111-8111-111111111102',
      name: 'S1 Informatika',
      sortname: 'IF-S1',
      level: 'S1',
    })
    expect(p2.code).toBe('IF-S1')

    const p3 = ProgramSchema.parse({
      id: '11111111-1111-4111-8111-111111111103',
      name: 'Teknik Elektro',
      level: 'S1',
    })
    expect(p3.code).toBe('S1')
  })

  it('parses DepartmentSchema tolerantly when counts are null or string', () => {
    const dept = DepartmentSchema.parse({
      id: 'dept-1',
      name: 'KPPMF',
      description: null,
      active_member_count: '4',
      active_pic_assignment_count: null,
    })
    expect(dept.active_member_count).toBe(4)
    expect(dept.active_pic_assignment_count).toBeNull()
  })

  it('translates technical scoring errors and statuses into friendly Indonesian', () => {
    expect(
      formatFriendlyError(
        'Scoring failed: Submission header mismatch: missing [NIM]; Row 2: expected 4 cells, found 1.',
      ),
    ).toContain('Format kolom file CSV tidak sesuai')

    expect(
      formatFriendlyError('Column 3 ("Unit"): name is a reserved or built-in word.'),
    ).toContain('kata tercadang sistem')

    expect(formatFriendlyScoringStatus('finished')).toBe('Selesai')
    expect(formatFriendlyScoringStatus('failed')).toBe('Gagal Dihitung')
    expect(formatFriendlyScoringStatus('loading')).toBe('Sedang Dihitung')
  })

  it('enforces director/admin account edit permissions accurately', () => {
    expect(canEditOrDeleteAccountRow('director', 'director')).toBe(true)
    expect(canEditOrDeleteAccountRow('admin', 'director')).toBe(false)
    expect(canEditOrDeleteAccountRow('admin', 'lecturer')).toBe(true)
    expect(canEditOrDeleteAccountRow('lecturer', 'lecturer')).toBe(false)
  })

  it('ingests CSV rows into Miniworld BFF and scores filtered cohort_year views', async () => {
    const ingestRes = await handleMultiprodiFallback(
      'miniworld/ingest',
      JSON.stringify({
        operationType: 'CREATE',
        submission_id: 'sub-test-qa-1',
        data_requirement_id: 'req-eap-qa',
        requirement_name: 'Nilai EAP Mahasiswa',
        program_study_id: 'prog-sd-qa',
        program_code: 'SD-S1',
        period_id: 'per-2026',
        headers: ['NIM', 'Tahun_Angkatan', 'Nilai_EAP'],
        rows: [
          ['M0524001', '2024', '80'],
          ['M0524002', '2024', '90'],
          ['M0525001', '2025', '70'],
        ],
      }),
    )
    expect(ingestRes?.status).toBe(201)

    const calc2024 = await handleMultiprodiFallback(
      'miniworld/views/calculate',
      JSON.stringify({
        operationType: 'READ',
        view_name: 'vw_cohorts_summary',
        program_study_id: 'prog-sd-qa',
        cohort_year: '2024',
        formula: 'mean(Nilai_EAP)',
      }),
    )
    const body2024 = (await calc2024?.json()) as {
      data: Array<{ row_count: number; ok: boolean; value: number }>
    }
    expect(body2024.data[0].row_count).toBe(2)
    expect(body2024.data[0].ok).toBe(true)
    expect(body2024.data[0].value).toBe(85)
  })
})
