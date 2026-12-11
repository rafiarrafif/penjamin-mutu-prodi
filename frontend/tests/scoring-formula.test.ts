import { describe, expect, it } from 'vitest'
import {
  buildColumnsCsvText,
  parseCsvText,
  validateCsvColumns,
} from '@/lib/csv/csv-parser'
import {
  computePeriodEndDate,
  inferFrequencyMonths,
} from '@/lib/documents/frequency-presets'
import {
  evaluateScoringFormula,
  toColumnVariable,
  validateScoringFormula,
} from '@/lib/scoring/formula-engine'

describe('mathjs Scoring Formula Engine', () => {
  it('normalizes requirement column headers into safe mathjs identifiers', () => {
    expect(toColumnVariable('Nilai IPK')).toBe('nilai_ipk')
    expect(toColumnVariable('2026_Lulus')).toBe('col_2026_lulus')
    expect(toColumnVariable('  Jumlah   Mahasiswa!  ')).toBe(
      'jumlah_mahasiswa',
    )
  })

  it('validates formulas against allowed requirement template columns', () => {
    const valid = validateScoringFormula(
      'round(mean(nilai_ipk), 2)',
      ['nilai_ipk', 'status'],
    )
    expect(valid.valid).toBe(true)
    expect(valid.referencedVariables).toEqual(['nilai_ipk'])

    const unsupportedAvg = validateScoringFormula(
      'round(avg(nilai_ipk), 2)',
      ['nilai_ipk'],
    )
    expect(unsupportedAvg.valid).toBe(false)
    expect(unsupportedAvg.error).toContain('mean')

    const unknown = validateScoringFormula(
      'sum(kolom_asing)',
      ['nilai_ipk'],
    )
    expect(unknown.valid).toBe(false)
    expect(unknown.unknownVariables).toEqual(['kolom_asing'])

    const blocked = validateScoringFormula('import("fs")', [])
    expect(blocked.valid).toBe(false)
  })

  it('evaluates count, mean, sum, and arithmetic percentage accurately', () => {
    const scope = {
      nilai_ipk: [3.2, 3.6, 3.8, 3.4],
      status: ['lulus', 'lulus', 'cuti', 'lulus'],
    }

    const meanRes = evaluateScoringFormula('round(mean(nilai_ipk), 2)', scope)
    expect(meanRes).toEqual({ ok: true, value: 3.5 })

    const countRes = evaluateScoringFormula('count(nilai_ipk)', scope)
    expect(countRes).toEqual({ ok: true, value: 4 })

    const pctRes = evaluateScoringFormula('(3 / count(status)) * 100', scope)
    expect(pctRes).toEqual({ ok: true, value: 75 })
  })

  it('parses CSV text, validates columns, and evaluates mathjs score from parsed columnData', () => {
    const csv = [
      'Nama Mahasiswa,Nilai IPK,Status',
      '"Budi, S.Kom",3.5,lulus',
      '"Siti, M.Kom",3.9,lulus',
      'Andi,3.1,cuti',
    ].join('\n')

    const parsed = parseCsvText(csv)
    expect(parsed.headers).toEqual(['Nama Mahasiswa', 'Nilai IPK', 'Status'])
    expect(parsed.totalRows).toBe(3)
    expect(parsed.rows[0][0]).toBe('Budi, S.Kom')
    expect(parsed.columnData.nilai_ipk).toEqual([3.5, 3.9, 3.1])

    const check = validateCsvColumns(parsed.headers, [
      'Nama Mahasiswa',
      'Nilai IPK',
      'Status',
    ])
    expect(check.isValid).toBe(true)
    expect(check.missing).toEqual([])

    const score = evaluateScoringFormula(
      'round(mean(nilai_ipk), 2)',
      parsed.columnData,
    )
    expect(score).toEqual({ ok: true, value: 3.5 })

    const semicolonCsv =
      'Program studi pemilik data;NIM;Nilai EAP;Bukti hasil tes EAP\nInformatika;M0521001;550;https://bukti.test/1'
    const semiParsed = parseCsvText(semicolonCsv)
    expect(semiParsed.delimiter).toBe(';')
    expect(semiParsed.headers).toEqual([
      'Program studi pemilik data',
      'NIM',
      'Nilai EAP',
      'Bukti hasil tes EAP',
    ])
    expect(semiParsed.columnData.nilai_eap).toEqual([550])

    const symbolValidation = validateCsvColumns(semiParsed.headers, [
      'Program_studi_pemilik_data',
      'NIM',
      'Nilai_EAP',
      'Bukti_hasil_tes_EAP',
    ])
    expect(symbolValidation.isValid).toBe(true)
    expect(symbolValidation.missing).toEqual([])
    expect(symbolValidation.extra).toEqual([])

    const tabCsv = 'Kolom A\tKolom B\tKolom C\n10\t20\t30'
    const tabParsed = parseCsvText(tabCsv)
    expect(tabParsed.delimiter).toBe('\t')
    expect(tabParsed.headers).toEqual(['Kolom A', 'Kolom B', 'Kolom C'])

    const pipeCsv = 'Kolom X|Kolom Y\n1|2'
    const pipeParsed = parseCsvText(pipeCsv)
    expect(pipeParsed.delimiter).toBe('|')
    expect(pipeParsed.headers).toEqual(['Kolom X', 'Kolom Y'])

    const generated = buildColumnsCsvText([
      { name: 'Program studi pemilik data', data_type: 'string' },
      { name: 'Nilai EAP', data_type: 'number' },
      { name: 'Lulus', data_type: 'boolean' },
    ])
    expect(generated).toBe(
      'Program_studi_pemilik_data,Nilai_EAP,Lulus\nstring,number,boolean\n',
    )
  })

  it('rejects server-unsupported custom functions, evaluates standard mathjs, and calculates frequency end-date', () => {
    const scope = {
      prodi: ['TI', 'TI', 'SI', 'DKV', 'SI'],
      nilai: [85, 90, 95],
    }

    expect(evaluateScoringFormula('countd(prodi)', scope).ok).toBe(false)
    expect(evaluateScoringFormula('distinct(prodi)', scope).ok).toBe(false)
    expect(evaluateScoringFormula('iif(avg(nilai) >= 85, 100, 50)', scope).ok).toBe(false)
    expect(evaluateScoringFormula('zn(null)', scope).ok).toBe(false)

    expect(evaluateScoringFormula('min(nilai)', scope)).toEqual({
      ok: true,
      value: 85,
    })
    expect(evaluateScoringFormula('max(nilai)', scope)).toEqual({
      ok: true,
      value: 95,
    })
    expect(evaluateScoringFormula('median(nilai)', scope)).toEqual({
      ok: true,
      value: 90,
    })
    expect(evaluateScoringFormula('mean(nilai) >= 85 ? 100 : 50', scope)).toEqual({
      ok: true,
      value: 100,
    })

    expect(inferFrequencyMonths('monthly')).toBe(1)
    expect(inferFrequencyMonths('quarterly')).toBe(3)
    expect(inferFrequencyMonths('semester')).toBe(6)
    expect(inferFrequencyMonths('annual')).toBe(12)

    expect(computePeriodEndDate('2026-01-01', 1)).toBe('2026-01-31')
    expect(computePeriodEndDate('2026-01-01', 3)).toBe('2026-03-31')
    expect(computePeriodEndDate('2026-01-01', 6)).toBe('2026-06-30')
    expect(computePeriodEndDate('2026-01-01', 12)).toBe('2026-12-31')
  })
})
