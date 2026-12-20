import { describe, expect, it } from 'vitest'
import {
  isReservedMathWord,
  isValidMathSymbol,
  normalizeSubmissionCsvFile,
  readFileAsText,
  toValidColumnSymbol,
} from '@/lib/csv/csv-parser'

describe('Reserved MathJS Column Name Handling', () => {
  it('detects mathjs built-in/reserved words like Unit, mod, mean, i', () => {
    expect(isReservedMathWord('Unit')).toBe(true)
    expect(isReservedMathWord('mod')).toBe(true)
    expect(isReservedMathWord('mean')).toBe(true)
    expect(isReservedMathWord('i')).toBe(true)
    expect(isReservedMathWord('Nilai_EAP')).toBe(false)

    expect(isValidMathSymbol('Unit')).toBe(false)
    expect(isValidMathSymbol('col_Unit')).toBe(true)
  })

  it('auto-prefixes reserved column names with col_ in template & submission CSVs', async () => {
    expect(toValidColumnSymbol('Unit')).toBe('col_Unit')
    expect(toValidColumnSymbol('mod')).toBe('col_mod')

    const raw = 'Nama Tendik;Tingkat;Unit;Tahun\nSiti;Nasional;FTMM;2026'
    const file = new File([raw], '08.01_penghargaan.csv', { type: 'text/csv' })
    const normalized = await normalizeSubmissionCsvFile(file, [
      'Nama_Tendik',
      'Tingkat',
      'col_Unit',
      'Tahun',
    ])
    const out = await readFileAsText(normalized)
    expect(out.trim().split('\n')[0]).toBe('Nama_Tendik,Tingkat,col_Unit,Tahun')
  }, 15_000)
})
