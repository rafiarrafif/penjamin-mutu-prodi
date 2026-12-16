import { describe, expect, it } from 'vitest'
import {
  analyzeCsvConversionNeeds,
  normalizeSubmissionCsvFile,
  parseCsvText,
  readFileAsText,
} from '@/lib/csv/csv-parser'

describe('CSV Auto-Detect & Conversion', () => {
  it('converts semicolon-delimited Excel CSV with spaced headers and decimal commas', async () => {
    const raw = [
      'Program studi pemilik data;NIM;Nilai EAP;Bukti hasil tes EAP',
      'S1 Sains Data;M0523001;85,5;https://example.com/1.pdf',
      'S1 Sains Data;M0523002;90;https://example.com/2.pdf',
    ].join('\n')

    const parsed = parseCsvText(raw)
    expect(parsed.delimiter).toBe(';')

    const expected = [
      'Program_studi_pemilik_data',
      'NIM',
      'Nilai_EAP',
      'Bukti_hasil_tes_EAP',
    ]
    const analysis = analyzeCsvConversionNeeds(parsed, expected)
    expect(analysis.needsConversion).toBe(true)
    expect(analysis.needsDelimiterConversion).toBe(true)
    expect(analysis.headerRenames.length).toBe(3)

    const inputFile = new File([raw], 'eap.csv', { type: 'text/csv' })
    const normalized = await normalizeSubmissionCsvFile(inputFile, expected)
    const outText = await readFileAsText(normalized)
    const lines = outText.trim().split('\n')

    expect(lines[0]).toBe(
      'Program_studi_pemilik_data,NIM,Nilai_EAP,Bukti_hasil_tes_EAP',
    )
    expect(lines[1]).toBe(
      'S1 Sains Data,M0523001,85.5,https://example.com/1.pdf',
    )
    expect(lines[2]).toBe(
      'S1 Sains Data,M0523002,90,https://example.com/2.pdf',
    )
  }, 15_000)

  it('still converts semicolon delimiter to comma even when expectedColumns is empty', async () => {
    const raw = 'Nama Dosen;NIDN\nBudi;12345'
    const inputFile = new File([raw], 'dosen.tsv', {
      type: 'text/tab-separated-values',
    })
    const normalized = await normalizeSubmissionCsvFile(inputFile, [])
    expect(normalized.name).toBe('dosen.csv')
    const outText = await readFileAsText(normalized)
    expect(outText.trim()).toBe('Nama_Dosen,NIDN\nBudi,12345')
  })
})
