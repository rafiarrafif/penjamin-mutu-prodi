import { toValidColumnSymbol } from '@/lib/csv/csv-parser'

export interface SqlColumnRef {
  variable: string
  original: string
}

export interface SqlToMathJsResult {
  formula: string
  notes: string[]
  warnings: string[]
}

function resolveColumnName(
  rawName: string,
  validColumns: SqlColumnRef[],
): string {
  const cleaned = rawName.trim().replace(/^\[|\]$/g, '').replace(/^`|`$/g, '')
  const lower = cleaned.toLowerCase()
  const matched = validColumns.find(
    (c) =>
      c.variable.toLowerCase() === lower ||
      c.original.toLowerCase() === lower ||
      toValidColumnSymbol(c.original).toLowerCase() === lower,
  )
  if (matched) return matched.variable
  return toValidColumnSymbol(cleaned)
}

/**
 * Converts common SQL Server (T-SQL) aggregation / scalar expressions
 * into MathJS formulas compatible with SIMUTU's formula engine.
 */
export function convertSqlToMathJs(
  sqlInput: string,
  validColumns: SqlColumnRef[] = [],
): SqlToMathJsResult {
  const notes: string[] = []
  const warnings: string[] = []
  let expr = sqlInput.trim().replace(/;+\s*$/, '')

  if (!expr) {
    return { formula: '', notes, warnings }
  }

  // Strip optional SELECT ... FROM ... wrapper
  if (/^select\s+/i.test(expr)) {
    expr = expr.replace(/^select\s+/i, '')
    const fromIdx = expr.search(/\s+from\s+/i)
    if (fromIdx !== -1) {
      expr = expr.slice(0, fromIdx).trim()
      notes.push('Klausa SELECT ... FROM ... dipangkas menjadi ekspresi rumus.')
    }
  }

  // Strip trailing AS alias
  if (/\s+as\s+(?:\[[^\]]+\]|"[^"]+"|[A-Za-z_][A-Za-z0-9_]*)\s*$/i.test(expr)) {
    expr = expr.replace(
      /\s+as\s+(?:\[[^\]]+\]|"[^"]+"|[A-Za-z_][A-Za-z0-9_]*)\s*$/i,
      '',
    )
    notes.push('Alias kolom (AS ...) dihapus.')
  }

  // Replace [Bracketed Column] and `Backtick Column` identifiers
  expr = expr.replace(/\[([^\]]+)\]|`([^`]+)`/g, (_m, g1, g2) => {
    const raw = (g1 || g2 || '') as string
    const resolved = resolveColumnName(raw, validColumns)
    if (resolved !== raw) {
      notes.push(`Kolom [${raw}] dipetakan ke ${resolved}.`)
    }
    return resolved
  })

  // Unwrap CAST(expr AS type) -> expr
  const castRegex =
    /\bCAST\s*\(\s*([^()]+?)\s+AS\s+[A-Za-z0-9_]+(?:\s*\([^)]*\))?\s*\)/gi
  if (castRegex.test(expr)) {
    expr = expr.replace(castRegex, '$1')
    notes.push('CAST(... AS tipe) disederhanakan untuk mathjs.')
  }

  // Unwrap CONVERT(type, expr) -> expr
  const convertRegex =
    /\bCONVERT\s*\(\s*[A-Za-z0-9_]+(?:\s*\([^)]*\))?\s*,\s*([^()]+?)\s*\)/gi
  if (convertRegex.test(expr)) {
    expr = expr.replace(convertRegex, '$1')
    notes.push('CONVERT(tipe, ...) disederhanakan untuk mathjs.')
  }

  // SUM(CASE WHEN col = 'val' THEN 1 ELSE 0 END) -> countIf(col, "val")
  const sumCaseRegex =
    /\b(?:SUM|COUNT)\s*\(\s*CASE\s+WHEN\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(['"])(.*?)\2\s+THEN\s+1(?:\s+ELSE\s+(?:0|NULL))?\s+END\s*\)/gi
  if (sumCaseRegex.test(expr)) {
    expr = expr.replace(sumCaseRegex, (_m, col: string, _q: string, val: string) => {
      const resolvedCol = resolveColumnName(col, validColumns)
      return `countIf(${resolvedCol}, "${val}")`
    })
    notes.push('SUM/COUNT(CASE WHEN ... = ... THEN 1 END) dikonversi ke countIf(...).')
  }

  // COUNT(DISTINCT col) -> countd(col)
  const countDistinctRegex = /\bCOUNT\s*\(\s*DISTINCT\s+([A-Za-z_][A-Za-z0-9_]*)\s*\)/gi
  if (countDistinctRegex.test(expr)) {
    expr = expr.replace(countDistinctRegex, (_m, col: string) => {
      const resolvedCol = resolveColumnName(col, validColumns)
      return `countd(${resolvedCol})`
    })
    notes.push('COUNT(DISTINCT ...) dikonversi ke countd(...).')
  }

  // COUNT(*) or COUNT(1) -> count(firstValidCol)
  const countStarRegex = /\bCOUNT\s*\(\s*(?:\*|1)\s*\)/gi
  if (countStarRegex.test(expr)) {
    const fallbackCol = validColumns[0]?.variable || 'Kolom_1'
    expr = expr.replace(countStarRegex, `count(${fallbackCol})`)
    notes.push(`COUNT(*) dikonversi ke count(${fallbackCol}).`)
    if (!validColumns[0]) {
      warnings.push(
        'Pilih Kebutuhan Data terlebih dahulu agar COUNT(*) otomatis memakai nama kolom valid pertama.',
      )
    }
  }

  // ISNULL(x, 0) / COALESCE(x, 0) -> zn(x)
  const isnullZeroRegex = /\b(?:ISNULL|COALESCE)\s*\(\s*([^,()]+?)\s*,\s*0(?:\.0+)?\s*\)/gi
  if (isnullZeroRegex.test(expr)) {
    expr = expr.replace(isnullZeroRegex, 'zn($1)')
    notes.push('ISNULL/COALESCE(..., 0) dikonversi ke zn(...).')
  }

  // NULLIF(x, 0) -> x
  const nullifZeroRegex = /\bNULLIF\s*\(\s*([^,()]+?)\s*,\s*0(?:\.0+)?\s*\)/gi
  if (nullifZeroRegex.test(expr)) {
    expr = expr.replace(nullifZeroRegex, '$1')
    notes.push('NULLIF(..., 0) disederhanakan (pembagian nol ditangani engine).')
  }

  // Normalize SQL aggregation / math function names to lowercase mathjs helpers
  expr = expr
    .replace(/\bAVG\s*\(/gi, 'avg(')
    .replace(/\bSUM\s*\(/gi, 'sum(')
    .replace(/\bMIN\s*\(/gi, 'min(')
    .replace(/\bMAX\s*\(/gi, 'max(')
    .replace(/\bCOUNT\s*\(/gi, 'count(')
    .replace(/\bROUND\s*\(/gi, 'round(')
    .replace(/\bIIF\s*\(/gi, 'iif(')

  // Convert single-quoted SQL strings to double-quoted mathjs strings
  expr = expr.replace(/'([^']*)'/g, '"$1"')

  // Replace SQL inequality <> with !=
  expr = expr.replace(/<>/g, '!=')

  // Remove redundant whitespace
  expr = expr.replace(/\s+/g, ' ').trim()

  if (/\b(?:CASE|WHEN|OVER|PARTITION|JOIN|GROUP\s+BY)\b/i.test(expr)) {
    warnings.push(
      'Masih terdapat klausa SQL lanjutan (CASE/OVER/GROUP BY) yang mungkin perlu disesuaikan manual ke fungsi mathjs.',
    )
  }

  return {
    formula: expr,
    notes,
    warnings,
  }
}
