import { toColumnVariable } from '@/lib/scoring/formula-engine'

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
  const normalizedExpected = new Map(
    expectedColumns.map((e) => [normalizeKey(e), e]),
  )

  const matched: string[] = []
  const missing: string[] = []
  const extra: string[] = []

  for (const [key, orig] of normalizedExpected.entries()) {
    if (normalizedCsv.has(key)) {
      matched.push(orig)
    } else {
      missing.push(orig)
    }
  }

  for (const [key, orig] of normalizedCsv.entries()) {
    if (!normalizedExpected.has(key)) {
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

export async function parseCsvFile(
  file: File,
  explicitDelimiter?: CsvDelimiter,
): Promise<ParsedCsvResult> {
  const text = await file.text()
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
  return /^[0-9]/.test(cleaned) ? `col_${cleaned}` : cleaned
}

export function isValidMathSymbol(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)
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

export async function normalizeSubmissionCsvFile(
  file: File,
  expectedColumns: string[],
): Promise<File> {
  if (!isCsvFile(file) || expectedColumns.length === 0) return file
  const parsed = await parseCsvFile(file)
  if (parsed.headers.length === 0) return file

  const expectedByKey = new Map(
    expectedColumns.map((e) => [toValidColumnSymbol(e).toLowerCase(), e]),
  )
  const normalizedHeaders = parsed.headers.map(
    (h) =>
      expectedByKey.get(toValidColumnSymbol(h).toLowerCase()) ??
      toValidColumnSymbol(h),
  )

  const lines = [
    normalizedHeaders.map((h) => escapeCsvCell(h)).join(','),
    ...parsed.rows.map((row) =>
      parsed.headers.map((_, idx) => escapeCsvCell(row[idx] ?? '')).join(','),
    ),
  ]
  const csvText = `${lines.join('\n')}\n`
  return new File([csvText], file.name, {
    type: 'text/csv;charset=utf-8',
  })
}
