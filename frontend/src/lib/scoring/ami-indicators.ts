import { evaluateScoringFormula } from './formula-engine'

export type ProgramLevel = 'S1' | 'D3' | 'D4'

export interface ScoringParameterEntry {
  a?: number
  b?: number
  c?: number
  ambang?: number
  isProvisional: boolean
}

export interface AmiIndicatorDefinition {
  code: string
  number: number
  name: string
  kind: 'skor' | 'biner' | 'manual'
  variables: string[]
  formula: string
  isProvisional: boolean
  usesExampleData?: boolean
  note: string
}

/**
 * Parameter konstanta per jenjang (Keputusan K10 & Temuan #5).
 * D3 memakai nilai S1 sebagai provisional.
 */
export const SCORING_PARAMETERS: Record<
  string,
  Record<ProgramLevel, ScoringParameterEntry>
> = {
  'AMI-01': {
    S1: { a: 0.05, b: 0.2, c: 0.9, isProvisional: true },
    D4: { a: 0.05, b: 0.2, c: 0.9, isProvisional: true },
    D3: { a: 0.05, b: 0.2, c: 0.9, isProvisional: true },
  },
  'AMI-02': {
    S1: { ambang: 85, isProvisional: false },
    D4: { ambang: 85, isProvisional: false },
    D3: { ambang: 85, isProvisional: true },
  },
  'AMI-03': {
    S1: { ambang: 50, isProvisional: false },
    D4: { ambang: 50, isProvisional: false },
    D3: { ambang: 50, isProvisional: true },
  },
  'AMI-04': {
    S1: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
    D4: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
    D3: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
  },
  'AMI-05': {
    S1: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
    D4: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
    D3: { a: 0.0005, b: 0.01, c: 0.05, isProvisional: true },
  },
  'AMI-08': {
    S1: { ambang: 20, isProvisional: false },
    D4: { ambang: 20, isProvisional: false },
    D3: { ambang: 20, isProvisional: true },
  },
  'AMI-09': {
    S1: { ambang: 3, isProvisional: false },
    D4: { ambang: 3, isProvisional: false },
    D3: { ambang: 3, isProvisional: true },
  },
  'AMI-10': {
    S1: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
    D4: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
    D3: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
  },
  'AMI-12': {
    S1: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
    D4: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
    D3: { a: 0.05, b: 0.3, c: 1, isProvisional: true },
  },
  'AMI-14': {
    S1: { ambang: 0.5, isProvisional: true },
    D4: { ambang: 0.5, isProvisional: true },
    D3: { ambang: 0.5, isProvisional: true },
  },
  'AMI-15': {
    S1: { ambang: 25, isProvisional: true },
    D4: { ambang: 25, isProvisional: true },
    D3: { ambang: 25, isProvisional: true },
  },
  'AMI-16': {
    S1: { ambang: 25, isProvisional: true },
    D4: { ambang: 25, isProvisional: true },
    D3: { ambang: 25, isProvisional: true },
  },
  'AMI-17': {
    S1: { a: 0.1, b: 1, c: 2, isProvisional: false },
    D4: { a: 0.1, b: 1, c: 2, isProvisional: false },
    D3: { a: 0.1, b: 1, c: 2, isProvisional: true },
  },
}

/**
 * 18 Indikator AMI dari Excel Rekap Rumus AMI Lv1/Lv2 (Fase 5).
 */
export const AMI_18_INDICATORS: AmiIndicatorDefinition[] = [
  {
    code: 'AMI-01',
    number: 1,
    name: 'Tracer Studi',
    kind: 'skor',
    variables: ['ri', 'rn', 'rl', 'pj', 'prmin', 'a', 'b', 'c'],
    formula:
      '(iif(ri + rn > 0, 2 + 2 * min(ri / a, 1) + min(rn / b, 1) - min(ri / a, 1) * min(rn / b, 1), min(2, 4 * rl / c))) * min(1, pj / prmin)',
    isProvisional: true,
    note: '4 sub-indikator; NL dipecah menjadi nl_lulusan dan nl_wilayah; koreksi PJ/Prmin.',
  },
  {
    code: 'AMI-02',
    number: 2,
    name: 'Persentase Keberhasilan Studi',
    kind: 'biner',
    variables: ['ci', 'ai', 'ambang'],
    formula: 'iif(percentage(sum(ci), sum(ai)) >= ambang, 4, 0)',
    isProvisional: false,
    note: 'PPSi >= 85%',
  },
  {
    code: 'AMI-03',
    number: 3,
    name: 'Lulusan Tepat Waktu',
    kind: 'biner',
    variables: ['fi', 'di', 'ambang'],
    formula: 'iif(percentage(sum(fi), sum(di)) >= ambang, 4, 0)',
    isProvisional: false,
    note: 'PTWi >= 50%',
  },
  {
    code: 'AMI-04',
    number: 4,
    name: 'Prestasi Non Akademik',
    kind: 'skor',
    variables: ['ni', 'nn', 'nl', 'nm', 'a', 'b', 'c'],
    formula:
      'iif(sum(ni) + sum(nn) > 0, 2 + 2 * min((sum(ni) / mean(nm)) / a, 1) + min((sum(nn) / mean(nm)) / b, 1) - min((sum(ni) / mean(nm)) / a, 1) * min((sum(nn) / mean(nm)) / b, 1), min(2, 4 * (sum(nl) / mean(nm)) / c))',
    isProvisional: true,
    note: 'a=0,05%, b=1%, c=5%; dibaca non akademik sesuai judul sheet.',
  },
  {
    code: 'AMI-05',
    number: 5,
    name: 'Prestasi Akademik',
    kind: 'skor',
    variables: ['ni', 'nn', 'nl', 'nm', 'a', 'b', 'c'],
    formula:
      'iif(sum(ni) + sum(nn) > 0, 2 + 2 * min((sum(ni) / mean(nm)) / a, 1) + min((sum(nn) / mean(nm)) / b, 1) - min((sum(ni) / mean(nm)) / a, 1) * min((sum(nn) / mean(nm)) / b, 1), min(2, 4 * (sum(nl) / mean(nm)) / c))',
    isProvisional: true,
    note: 'a=0,05%, b=1%, c=5%.',
  },
  {
    code: 'AMI-06',
    number: 6,
    name: 'Masa Studi Unggul',
    kind: 'biner',
    variables: ['ms'],
    formula: 'iif(mean(ms) > 3.5 and mean(ms) <= 4.5, 4, 0)',
    isProvisional: false,
    note: '3,5 < MS <= 4,5 (S1)',
  },
  {
    code: 'AMI-07',
    number: 7,
    name: 'Bukti Sahih 7 Unsur',
    kind: 'manual',
    variables: ['a_val', 'b_val', 'c_val'],
    formula: '(mean(a_val) + 2 * mean(b_val) + 2 * mean(c_val)) / 5',
    isProvisional: false,
    note: 'Dinilai verifikator lewat alur skor manual.',
  },
  {
    code: 'AMI-08',
    number: 8,
    name: 'Matkul Praktikum',
    kind: 'biner',
    variables: ['jp', 'jb', 'ambang'],
    formula: 'iif(percentage(sum(jp), sum(jb)) >= ambang, 4, 0)',
    isProvisional: false,
    note: 'PJP >= 20% (S1)',
  },
  {
    code: 'AMI-09',
    number: 9,
    name: 'Integrasi Matkul dengan P2M',
    kind: 'biner',
    variables: ['nmki', 'ambang'],
    formula: 'iif(sum(nmki) > ambang, 4, 0)',
    isProvisional: false,
    note: 'NMKI > 3 (S1)',
  },
  {
    code: 'AMI-10',
    number: 10,
    name: 'Jumlah PkM',
    kind: 'skor',
    variables: ['ni', 'nn', 'nl', 'ndtps', 'a', 'b', 'c'],
    formula:
      'iif(sum(ni) + sum(nn) > 0, 2 + 2 * min((sum(ni) / mean(ndtps)) / a, 1) + min((sum(nn) / mean(ndtps)) / b, 1) - min((sum(ni) / mean(ndtps)) / a, 1) * min((sum(nn) / mean(ndtps)) / b, 1), min(2, 4 * (sum(nl) / mean(ndtps)) / c))',
    isProvisional: true,
    note: 'a=0,05; b=0,3; c=1. Uji (0,1,7,12) -> 2,2778.',
  },
  {
    code: 'AMI-11',
    number: 11,
    name: 'Dana PkM',
    kind: 'skor',
    variables: ['dpkmd'],
    formula: 'min(4, 4 * sum(dpkmd) / 5)',
    isProvisional: false,
    usesExampleData: true,
    note: 'Data contoh: DPkMD 3,75 juta -> skor 3,0 (asli #REF!).',
  },
  {
    code: 'AMI-12',
    number: 12,
    name: 'Jumlah Penelitian',
    kind: 'skor',
    variables: ['ni', 'nn', 'nl', 'ndtps', 'a', 'b', 'c'],
    formula:
      'iif(sum(ni) + sum(nn) > 0, 2 + 2 * min((sum(ni) / mean(ndtps)) / a, 1) + min((sum(nn) / mean(ndtps)) / b, 1) - min((sum(ni) / mean(ndtps)) / a, 1) * min((sum(nn) / mean(ndtps)) / b, 1), min(2, 4 * (sum(nl) / mean(ndtps)) / c))',
    isProvisional: true,
    note: 'a=0,05; b=0,3; c=1. Uji (0,0,10,12) -> 2.',
  },
  {
    code: 'AMI-13',
    number: 13,
    name: 'Dana Penelitian',
    kind: 'skor',
    variables: ['dpd'],
    formula: 'min(4, 2 * mean(dpd) / 5)',
    isProvisional: false,
    usesExampleData: true,
    note: 'Data contoh: DPD 8 juta -> skor 3,2 (asli #REF!).',
  },
  {
    code: 'AMI-14',
    number: 14,
    name: 'Skor Sitasi',
    kind: 'skor',
    variables: ['nas', 'ndtps', 'ambang'],
    formula:
      'iif((sum(nas) / mean(ndtps)) >= ambang, 4, min(4, 8 * (sum(nas) / mean(ndtps))))',
    isProvisional: true,
    note: 'RS >= 0,5 -> 4; RS < 0,5 -> min(4, 8*RS).',
  },
  {
    code: 'AMI-15',
    number: 15,
    name: 'Mahasiswa Terlibat Penelitian',
    kind: 'skor',
    variables: ['npm', 'npd', 'ambang'],
    formula:
      'iif(percentage(sum(npm), sum(npd)) >= ambang, 4, min(4, 4 * percentage(sum(npm), sum(npd)) / ambang))',
    isProvisional: true,
    note: 'PPDM >= 25% -> 4.',
  },
  {
    code: 'AMI-16',
    number: 16,
    name: 'Keterlibatan Mahasiswa PkM',
    kind: 'skor',
    variables: ['npkmm', 'npkmd', 'ambang'],
    formula:
      'iif(percentage(sum(npkmm), sum(npkmd)) >= ambang, 4, min(4, 4 * percentage(sum(npkmm), sum(npkmd)) / ambang))',
    isProvisional: true,
    note: 'PPkMDM >= 25% -> 4.',
  },
  {
    code: 'AMI-17',
    number: 17,
    name: 'Publikasi',
    kind: 'skor',
    variables: ['na1', 'na2', 'na3', 'na4', 'nb1', 'nb2', 'nb3', 'nc1', 'nc2', 'nc3', 'ndtps', 'a', 'b', 'c'],
    formula:
      'iif(((sum(na4) + sum(nb3) + sum(nc3)) / mean(ndtps)) >= a, 4, min(4, 2 + 2 * (((sum(na1) + sum(na2) + sum(na3) + sum(na4) + sum(nb1) + sum(nb2) + sum(nb3)) / mean(ndtps)) / b)))',
    isProvisional: false,
    note: 'S1/D4: a=0,1; b=1; c=2.',
  },
  {
    code: 'AMI-18',
    number: 18,
    name: 'Luaran HKI',
    kind: 'skor',
    variables: ['na', 'nb', 'nc', 'nd', 'ndtps'],
    formula:
      'min(4, 2 + 2 * ((2 * (sum(na) + sum(nb) + sum(nc)) + sum(nd)) / mean(ndtps)))',
    isProvisional: false,
    note: 'Uji: na=0, nb=4, nc=0, nd=1, ndtps=12 -> 3,5.',
  },
]

export function evaluateAmiIndicator(
  code: string,
  scope: Record<string, unknown>,
  level: ProgramLevel = 'S1',
): number {
  const def = AMI_18_INDICATORS.find((ind) => ind.code === code)
  if (!def) {
    throw new Error(`Indikator ${code} tidak ditemukan.`)
  }
  const params = SCORING_PARAMETERS[code]?.[level] ?? {}
  const mergedScope: Record<string, unknown> = {
    ...(params.a !== undefined ? { a: params.a } : {}),
    ...(params.b !== undefined ? { b: params.b } : {}),
    ...(params.c !== undefined ? { c: params.c } : {}),
    ...(params.ambang !== undefined ? { ambang: params.ambang } : {}),
    ...scope,
  }
  const result = evaluateScoringFormula(def.formula, mergedScope)
  if (!result.ok) {
    throw new Error(result.error)
  }
  return Number(result.value)
}
