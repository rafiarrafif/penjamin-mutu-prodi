import { describe, expect, it } from 'vitest'
import { ScoringMethodFormSchema } from '@/lib/api/schemas/scoring'
import { convertSqlToMathJs } from '@/lib/scoring/sql-to-mathjs'
import { formatScoringTarget } from '@/lib/scoring/target-unit'

describe('SQL Server to MathJS converter & integer scoring targets', () => {
  it('converts common T-SQL aggregations and bracketed column names to MathJS', () => {
    const cols = [
      { variable: 'Nilai_EAP', original: 'Nilai EAP' },
      { variable: 'NIM', original: 'NIM' },
      { variable: 'Status', original: 'Status' },
      { variable: 'col_Unit', original: 'Unit' },
    ]

    const avgRes = convertSqlToMathJs(
      'SELECT ROUND(AVG(CAST([Nilai EAP] AS FLOAT)), 2) AS avg_eap FROM dbo.v_eap;',
      cols,
    )
    expect(avgRes.formula).toBe('round(avg(Nilai_EAP), 2)')

    const distinctRes = convertSqlToMathJs('COUNT(DISTINCT [NIM])', cols)
    expect(distinctRes.formula).toBe('countd(NIM)')

    const caseRes = convertSqlToMathJs(
      "SUM(CASE WHEN [Status] = 'Lulus' THEN 1 ELSE 0 END)",
      cols,
    )
    expect(caseRes.formula).toBe('countIf(Status, "Lulus")')

    const isnullRes = convertSqlToMathJs('ISNULL([Unit], 0)', cols)
    expect(isnullRes.formula).toBe('zn(col_Unit)')
  })

  it('accepts unrestricted non-negative integer targets (e.g. salary 5000000) and formats them cleanly', () => {
    const parsed = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Target Gaji Lulusan',
      formula: 'avg(Gaji)',
      success_rate: 5000000,
    })
    expect(parsed.success).toBe(true)

    const decimal = ScoringMethodFormSchema.safeParse({
      data_requirements_objective: 'req-1',
      name: 'Target Desimal',
      formula: 'avg(Nilai)',
      success_rate: 3.5,
    })
    expect(decimal.success).toBe(false)

    expect(formatScoringTarget(5000000, 'Rp')).toBe('Rp 5.000.000')
    expect(formatScoringTarget(5000000, 'angka')).toBe('5.000.000')
    expect(formatScoringTarget(80, '%')).toBe('80%')
  })
})
