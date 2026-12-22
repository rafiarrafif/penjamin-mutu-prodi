import { all, create, type MathNode } from 'mathjs'

const standardMath = create(all)
const math = create(all)

function toArray(input: unknown): unknown[] {
  if (Array.isArray(input)) return input
  if (
    input &&
    typeof input === 'object' &&
    'valueOf' in input &&
    typeof (input as { valueOf: () => unknown }).valueOf === 'function'
  ) {
    const val = (input as { valueOf: () => unknown }).valueOf()
    if (Array.isArray(val)) return val
  }
  return input === undefined || input === null || input === '' ? [] : [input]
}

function toNumericArray(input: unknown): number[] {
  return toArray(input)
    .map((item) => (typeof item === 'number' ? item : Number(item)))
    .filter((n) => Number.isFinite(n))
}

const customFunctions = {
  count: (input: unknown): number => {
    const arr = toArray(input)
    return arr.filter(
      (item) =>
        item !== null &&
        item !== undefined &&
        item !== '' &&
        item !== false,
    ).length
  },
  countd: (input: unknown): number => {
    const arr = toArray(input).filter(
      (item) => item !== null && item !== undefined && item !== '',
    )
    return new Set(arr.map((v) => String(v))).size
  },
  distinct: (input: unknown): number => {
    const arr = toArray(input).filter(
      (item) => item !== null && item !== undefined && item !== '',
    )
    return new Set(arr.map((v) => String(v))).size
  },
  countDistinct: (input: unknown): number => {
    const arr = toArray(input).filter(
      (item) => item !== null && item !== undefined && item !== '',
    )
    return new Set(arr.map((v) => String(v))).size
  },
  countIf: (input: unknown, target: unknown): number => {
    const arr = toArray(input)
    return arr.filter((item) => item === target).length
  },
  iif: (condition: unknown, whenTrue: unknown, whenFalse: unknown): unknown => {
    return condition ? whenTrue : whenFalse
  },
  zn: (input: unknown): number => {
    if (input === null || input === undefined || input === '') return 0
    const n = Number(input)
    return Number.isFinite(n) ? n : 0
  },
  average: (input: unknown): number => {
    const nums = toNumericArray(input)
    if (nums.length === 0) return 0
    return nums.reduce((acc, n) => acc + n, 0) / nums.length
  },
  avg: (input: unknown): number => {
    const nums = toNumericArray(input)
    if (nums.length === 0) return 0
    return nums.reduce((acc, n) => acc + n, 0) / nums.length
  },
  percentage: (part: number, total: number): number => {
    if (!Number.isFinite(total) || total === 0) return 0
    return (part / total) * 100
  },
  clamp: (val: number, minVal: number, maxVal: number): number => {
    return Math.min(Math.max(val, minVal), maxVal)
  },
}

math.import(customFunctions, { override: true })

const BLOCKED_IDENTIFIERS = new Set([
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'compile',
  'simplify',
  'derivative',
])

const BUILTIN_CONSTANTS = new Set(['pi', 'e', 'tau', 'phi', 'true', 'false', 'i'])

const UNSUPPORTED_CUSTOM_FUNCTION_HINTS: Record<string, string> = {
  avg: 'Gunakan fungsi standar mathjs "mean(...)" sebagai pengganti "avg(...)".',
  average: 'Gunakan fungsi standar mathjs "mean(...)" sebagai pengganti "average(...)".',
  countd: 'Fungsi "countd" tidak didukung server; gunakan fungsi standar mathjs seperti "count(...)" atau "size(...)".',
  distinct: 'Fungsi "distinct" tidak didukung server; gunakan fungsi standar mathjs seperti "count(...)" atau "size(...)".',
  countDistinct: 'Fungsi "countDistinct" tidak didukung server; gunakan fungsi standar mathjs.',
  countIf: 'Fungsi "countIf" tidak didukung server; gunakan ekspresi standar mathjs.',
  percentage: 'Fungsi "percentage" tidak didukung server; gunakan ekspresi "(bagian / total) * 100".',
  iif: 'Fungsi "iif" tidak didukung server; gunakan operator ternary "kondisi ? ya : tidak".',
  zn: 'Fungsi "zn" tidak didukung server.',
}

export const FORMULA_HELPERS = [
  {
    label: 'MEAN(kolom)',
    snippet: 'mean()',
    syntax: 'mean(kolom)',
    description: 'Menghitung rata-rata nilai numerik pada kolom (standar mathjs).',
  },
  {
    label: 'SUM(kolom)',
    snippet: 'sum()',
    syntax: 'sum(kolom)',
    description: 'Menjumlahkan seluruh nilai numerik pada kolom.',
  },
  {
    label: 'COUNT(kolom)',
    snippet: 'count()',
    syntax: 'count(kolom)',
    description: 'Menghitung jumlah elemen/baris pada kolom.',
  },
  {
    label: 'MIN(kolom)',
    snippet: 'min()',
    syntax: 'min(kolom)',
    description: 'Mengambil nilai terkecil pada kolom.',
  },
  {
    label: 'MAX(kolom)',
    snippet: 'max()',
    syntax: 'max(kolom)',
    description: 'Mengambil nilai terbesar pada kolom.',
  },
  {
    label: 'MEDIAN(kolom)',
    snippet: 'median()',
    syntax: 'median(kolom)',
    description: 'Menghitung nilai tengah (median) pada kolom.',
  },
  {
    label: 'MODE(kolom)',
    snippet: 'mode()',
    syntax: 'mode(kolom)',
    description: 'Mengambil nilai yang paling sering muncul pada kolom.',
  },
  {
    label: 'STD(kolom)',
    snippet: 'std()',
    syntax: 'std(kolom)',
    description: 'Menghitung standar deviasi pada kolom.',
  },
  {
    label: 'ROUND(x, 2)',
    snippet: 'round(, 2)',
    syntax: 'round(ekspresi, desimal)',
    description: 'Membulatkan hasil ke jumlah desimal tertentu.',
  },
  {
    label: 'PERSEN (a / b * 100)',
    snippet: '( / ) * 100',
    syntax: '(bagian / total) * 100',
    description: 'Menghitung persentase menggunakan operator aritmatika standar.',
  },
] as const

export function toColumnVariable(columnName: string): string {
  const cleaned = columnName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!cleaned) return 'kolom'
  return /^[0-9]/.test(cleaned) ? `col_${cleaned}` : cleaned
}

export interface FormulaValidationResult {
  valid: boolean
  error?: string
  referencedVariables: string[]
  unknownVariables: string[]
}

export function validateScoringFormula(
  formula: string,
  allowedVariables: string[] = [],
  options?: { allowExtendedFunctions?: boolean },
): FormulaValidationResult {
  const trimmed = formula.trim()
  const useExtended =
    options?.allowExtendedFunctions ??
    /\bref_[a-z0-9_]+__[A-Za-z_][A-Za-z0-9_]*\b/.test(trimmed)
  if (!trimmed) {
    return {
      valid: false,
      error: 'Formula tidak boleh kosong.',
      referencedVariables: [],
      unknownVariables: [],
    }
  }

  let ast: MathNode
  try {
    ast = math.parse(trimmed)
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error
          ? `Sintaks formula tidak valid: ${err.message}`
          : 'Sintaks formula tidak valid.',
      referencedVariables: [],
      unknownVariables: [],
    }
  }

  const fnNodes = new Set<MathNode>()
  const referenced = new Set<string>()
  let blockedFound: string | null = null
  let unknownFnError: string | null = null

  ast.traverse((node, _path, parent) => {
    if (node.type === 'FunctionNode') {
      const fnNode = node as MathNode & { fn?: MathNode }
      if (fnNode.fn) {
        fnNodes.add(fnNode.fn)
        if (fnNode.fn.type === 'SymbolNode') {
          const fnName = (fnNode.fn as MathNode & { name: string }).name
          if (BLOCKED_IDENTIFIERS.has(fnName)) {
            blockedFound = fnName
          } else if (
            typeof (
              (useExtended ? math : standardMath) as unknown as Record<
                string,
                unknown
              >
            )[fnName] !== 'function'
          ) {
            unknownFnError =
              UNSUPPORTED_CUSTOM_FUNCTION_HINTS[fnName] ??
              `Fungsi "${fnName}" tidak dikenal pada mathjs standar.`
          }
        }
      }
    }

    if (node.type === 'SymbolNode') {
      const name = (node as MathNode & { name: string }).name
      if (BLOCKED_IDENTIFIERS.has(name)) {
        blockedFound = name
        return
      }
      if (fnNodes.has(node) || (parent?.type === 'FunctionNode' && (parent as MathNode & { fn?: MathNode }).fn === node)) {
        return
      }
      if (BUILTIN_CONSTANTS.has(name)) {
        return
      }
      referenced.add(name)
    }
  })

  if (blockedFound) {
    return {
      valid: false,
      error: `Fungsi/simbol "${blockedFound}" tidak diizinkan dalam formula.`,
      referencedVariables: Array.from(referenced),
      unknownVariables: [],
    }
  }

  if (unknownFnError) {
    return {
      valid: false,
      error: unknownFnError,
      referencedVariables: Array.from(referenced),
      unknownVariables: [],
    }
  }

  const referencedVariables = Array.from(referenced)
  const allowedSet = new Set(allowedVariables)
  const unknownVariables =
    allowedVariables.length > 0
      ? referencedVariables.filter((v) => !allowedSet.has(v))
      : []

  if (unknownVariables.length > 0) {
    return {
      valid: false,
      error: `Variabel kolom tidak ditemukan pada template: ${unknownVariables.join(', ')}`,
      referencedVariables,
      unknownVariables,
    }
  }

  return {
    valid: true,
    referencedVariables,
    unknownVariables: [],
  }
}

export type FormulaEvaluationResult =
  | { ok: true; value: number | string | boolean }
  | { ok: false; error: string }

export function evaluateScoringFormula(
  formula: string,
  scope: Record<string, unknown>,
): FormulaEvaluationResult {
  const validation = validateScoringFormula(formula)
  if (!validation.valid) {
    return { ok: false, error: validation.error || 'Formula tidak valid.' }
  }

  try {
    const compiled = math.compile(formula.trim())
    const result = compiled.evaluate(scope)
    if (typeof result === 'number') {
      if (!Number.isFinite(result)) {
        return { ok: false, error: 'Hasil kalkulasi tidak terhingga (NaN/Infinity).' }
      }
      return { ok: true, value: Math.round(result * 10000) / 10000 }
    }
    if (typeof result === 'boolean' || typeof result === 'string') {
      return { ok: true, value: result }
    }
    if (result && typeof result === 'object' && 'valueOf' in result) {
      const raw = (result as { valueOf: () => unknown }).valueOf()
      if (typeof raw === 'number' || typeof raw === 'string' || typeof raw === 'boolean') {
        return { ok: true, value: raw }
      }
    }
    return { ok: true, value: String(result) }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Gagal mengeksekusi formula.',
    }
  }
}
