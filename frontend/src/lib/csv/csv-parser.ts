import * as math from 'mathjs'
import { toColumnVariable } from '@/lib/scoring/formula-engine'

export const RESERVED_MATH_NAMES = new Set([
  'mod',
  'to',
  'in',
  'and',
  'xor',
  'or',
  'not',
  'end',
  'true',
  'false',
  'null',
  'undefined',
  'Infinity',
  'NaN',
  'i',
])

export function isReservedMathWord(name: string): boolean {
  const trimmed = name.trim()
  if (!trimmed) return false
  return RESERVED_MATH_NAMES.has(trimmed) || trimmed in math
}

export type CsvDelimiter = ',' | ';' | '\t' | '|'

export interface ParsedCsvResult {
  delimiter: CsvDelimiter
  headers: string[]
  rows: string[][]
  totalRows: number
  columnData: Record<string, (number | string)[]>
}

export interface CsvColumnValidation {
  matched: string[]
  missing: string[]
  extra: string[]
  isValid: boolean
}

const CANDIDATE_DELIMITERS: CsvDelimiter[] = [';', ',', '\t', '|']

function countDelimiterOutsideQuotes(line: string, delimiter: string): number {
  let count = 0
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (!inQuotes && ch === delimiter) {
      count++
    }
  }
  return count
}

export function detectCsvDelimiter(raw: string): CsvDelimiter {
  const cleaned = raw.replace(/^\uFEFF/, '')
  const sampleLines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 5)

  if (sampleLines.length === 0) return ','

  let bestDelimiter: CsvDelimiter = ','
  let bestScore = -1

  for (const delim of CANDIDATE_DELIMITERS) {
    const counts = sampleLines.map((line) =>
      countDelimiterOutsideQuotes(line, delim),
    )
    const headerCount = counts[0] ?? 0
    if (headerCount === 0) continue

    const consistentBonus =
      counts.length > 1 && counts.every((c) => c === headerCount) ? 100 : 0
    const score = consistentBonus + headerCount
    if (score > bestScore) {
      bestScore = score
      bestDelimiter = delim
    }
  }

  return bestDelimiter
}

function splitCsvLines(raw: string, delimiter: string): string[][] {
  const cleaned = raw.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    const next = cleaned[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentCell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      currentRow.push(currentCell.trim())
      currentCell = ''
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim())
      if (currentRow.some((c) => c !== '')) rows.push(currentRow)
      currentRow = []
      currentCell = ''
      i++
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim())
      if (currentRow.some((c) => c !== '')) rows.push(currentRow)
      currentRow = []
      currentCell = ''
    } else {
      currentCell += ch
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim())
    if (currentRow.some((c) => c !== '')) rows.push(currentRow)
  }

  return rows
}

export function parseCsvText(
  raw: string,
  explicitDelimiter?: CsvDelimiter,
): ParsedCsvResult {
  const delimiter = explicitDelimiter ?? detectCsvDelimiter(raw)
  const parsedRows = splitCsvLines(raw, delimiter)
  if (parsedRows.length === 0) {
    return { delimiter, headers: [], rows: [], totalRows: 0, columnData: {} }
  }

  const headers = parsedRows[0].filter((h) => h.length > 0)
  const dataRows = parsedRows.slice(1)
  const columnData: Record<string, (number | string)[]> = {}

  headers.forEach((header, colIndex) => {
    const cells = dataRows.map((row) => {
      const cell = row[colIndex] ?? ''
      if (cell === '') return ''
      const num = Number(cell)
      return Number.isFinite(num) ? num : cell
    })
    const symbolName = toValidColumnSymbol(header)
    const lowerVarName = toColumnVariable(header)
    columnData[symbolName] = cells
    columnData[lowerVarName] = cells
  })

  return {
    delimiter,
    headers,
    rows: dataRows,
    totalRows: dataRows.length,
    columnData,
  }
}

function normalizeCompactKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function validateCsvColumns(
  csvHeaders: string[],
  expectedColumns: string[],
): CsvColumnValidation {
  if (expectedColumns.length === 0) {
    return { matched: csvHeaders, missing: [], extra: [], isValid: true }
  }

  const normalizeKey = (raw: string) =>
    toValidColumnSymbol(raw).trim().toLowerCase()

  const normalizedCsv = new Map(csvHeaders.map((h) => [normalizeKey(h), h]))
  const compactCsv = new Map(
    csvHeaders.map((h) => [normalizeCompactKey(h), h]),
  )
  const normalizedExpected = new Map(
    expectedColumns.map((e) => [normalizeKey(e), e]),
  )

  const matched: string[] = []
  const missing: string[] = []
  const extra: string[] = []

  for (const [key, orig] of normalizedExpected.entries()) {
    if (normalizedCsv.has(key) || compactCsv.has(normalizeCompactKey(orig))) {
      matched.push(orig)
    } else {
      missing.push(orig)
    }
  }

  const expectedCompact = new Set(expectedColumns.map(normalizeCompactKey))
  for (const [key, orig] of normalizedCsv.entries()) {
    if (
      !normalizedExpected.has(key) &&
      !expectedCompact.has(normalizeCompactKey(orig))
    ) {
      extra.push(orig)
    }
  }

  return {
    matched,
    missing,
    extra,
    isValid: missing.length === 0,
  }
}

export function isCsvFile(file: File | null): boolean {
  if (!file) return false
  const lower = file.name.toLowerCase()
  return (
    lower.endsWith('.csv') ||
    lower.endsWith('.tsv') ||
    file.type === 'text/csv' ||
    file.type === 'text/tab-separated-values' ||
    file.type === 'application/csv'
  )
}

export async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text()
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file'))
    reader.readAsText(file)
  })
}

export async function parseCsvFile(
  file: File,
  explicitDelimiter?: CsvDelimiter,
): Promise<ParsedCsvResult> {
  const text = await readFileAsText(file)
  return parseCsvText(text, explicitDelimiter)
}

export function formatDelimiterLabel(delimiter: CsvDelimiter): string {
  switch (delimiter) {
    case ';':
      return 'Titik koma (;)'
    case '\t':
      return 'Tab (\\t)'
    case '|':
      return 'Pipe (|)'
    default:
      return 'Koma (,)'
  }
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function toValidColumnSymbol(rawName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_{2,}/g, '_')
  if (!cleaned) return 'kolom'
  const candidate = /^[0-9]/.test(cleaned) ? `col_${cleaned}` : cleaned
  return isReservedMathWord(candidate) ? `col_${candidate}` : candidate
}

export function isValidMathSymbol(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !isReservedMathWord(name)
}

export function buildColumnsCsvText(
  columns: { name: string; data_type: 'string' | 'number' | 'boolean' }[],
): string {
  const headerRow = columns
    .map((c) => escapeCsvCell(toValidColumnSymbol(c.name)))
    .join(',')
  const typeRow = columns.map((c) => c.data_type).join(',')
  return `${headerRow}\n${typeRow}\n`
}

export function buildColumnsCsvFile(
  columns: { name: string; data_type: 'string' | 'number' | 'boolean' }[],
  originalFileName = 'columns-template.csv',
): File {
  const csvText = buildColumnsCsvText(columns)
  const baseName = originalFileName.replace(/\.[^.]+$/, '') || 'columns-template'
  return new File([csvText], `${baseName}.csv`, {
    type: 'text/csv;charset=utf-8',
  })
}

export interface CsvConversionSummary {
  needsDelimiterConversion: boolean
  detectedDelimiter: CsvDelimiter
  headerRenames: Array<{ from: string; to: string }>
  needsConversion: boolean
}

export function analyzeCsvConversionNeeds(
  parsed: ParsedCsvResult,
  expectedColumns: string[],
): CsvConversionSummary {
  const expectedBySymbol = new Map(
    expectedColumns.map((e) => [toValidColumnSymbol(e).toLowerCase(), e]),
  )
  const expectedByCompact = new Map(
    expectedColumns.map((e) => [normalizeCompactKey(e), e]),
  )
  const headerRenames: Array<{ from: string; to: string }> = []
  for (const h of parsed.headers) {
    if (!h.trim()) continue
    const target =
      expectedBySymbol.get(toValidColumnSymbol(h).toLowerCase()) ??
      expectedByCompact.get(normalizeCompactKey(h)) ??
      toValidColumnSymbol(h)
    if (target !== h) {
      headerRenames.push({ from: h, to: target })
    }
  }
  const needsDelimiterConversion = parsed.delimiter !== ','
  return {
    needsDelimiterConversion,
    detectedDelimiter: parsed.delimiter,
    headerRenames,
    needsConversion: needsDelimiterConversion || headerRenames.length > 0,
  }
}

export async function normalizeSubmissionCsvFile(
  file: File,
  expectedColumns: string[],
  explicitDelimiter?: CsvDelimiter,
): Promise<File> {
  if (!isCsvFile(file)) return file
  const parsed = await parseCsvFile(file, explicitDelimiter)
  if (parsed.headers.length === 0) return file

  // Strip trailing empty headers that Excel sometimes adds (e.g. col1;col2;;)
  let activeLen = parsed.headers.length
  while (activeLen > 0 && !parsed.headers[activeLen - 1]?.trim()) {
    activeLen--
  }
  if (activeLen === 0) return file
  const trimmedHeaders = parsed.headers.slice(0, activeLen)

  const expectedBySymbol = new Map(
    expectedColumns.map((e) => [toValidColumnSymbol(e).toLowerCase(), e]),
  )
  const expectedByCompact = new Map(
    expectedColumns.map((e) => [normalizeCompactKey(e), e]),
  )
  const normalizedHeaders = trimmedHeaders.map(
    (h) =>
      expectedBySymbol.get(toValidColumnSymbol(h).toLowerCase()) ??
      expectedByCompact.get(normalizeCompactKey(h)) ??
      toValidColumnSymbol(h),
  )

  const normalizeCell = (val: string) => {
    const trimmed = val ?? ''
    if (parsed.delimiter === ';' && /^-?\d+,\d+$/.test(trimmed)) {
      return trimmed.replace(',', '.')
    }
    return trimmed
  }

  const lines = [
    normalizedHeaders.map((h) => escapeCsvCell(h)).join(','),
    ...parsed.rows.map((row) =>
      trimmedHeaders
        .map((_, idx) => escapeCsvCell(normalizeCell(row[idx] ?? '')))
        .join(','),
    ),
  ]
  const csvText = `${lines.join('\n')}\n`
  const outName = file.name.replace(/\.(tsv|txt)$/i, '.csv')
  return new File([csvText], outName, {
    type: 'text/csv;charset=utf-8',
  })
}
