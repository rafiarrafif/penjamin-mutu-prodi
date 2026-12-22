import { call } from '@/lib/api/client'
import type { DataRequirement } from '@/lib/api/schemas/document'
import type { ScoringMethod } from '@/lib/api/schemas/scoring'
import type { Submission } from '@/lib/api/schemas/submission'
import { parseCsvText, toValidColumnSymbol } from '@/lib/csv/csv-parser'
import { evaluateScoringFormula } from '@/lib/scoring/formula-engine'

const CROSS_LINKS_STORAGE_KEY = 'simutu_scoring_cross_links_v1'

export interface CrossRequirementRef {
  alias: string
  requirementId: string
  requirementName: string
  columns: string[]
}

export interface CrossRequirementDetection {
  hasCrossRefs: boolean
  refs: CrossRequirementRef[]
  unresolvedAliases: string[]
}

export function toRequirementAlias(
  reqName: string,
  allRequirements?: DataRequirement[],
  reqId?: string,
): string {
  const baseSlug =
    reqName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24) || 'kebutuhan'

  const baseAlias = `ref_${baseSlug}`
  if (!allRequirements || !reqId) return baseAlias

  const collision = allRequirements.some(
    (r) =>
      r.id !== reqId &&
      `ref_${
        r.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 24) || 'kebutuhan'
      }` === baseAlias,
  )
  if (!collision) return baseAlias
  const suffix = reqId.replace(/[^a-z0-9]/gi, '').slice(0, 4).toLowerCase()
  return `${baseAlias}_${suffix || '2'}`
}

export function buildCrossColumnSymbol(
  reqAlias: string,
  columnSymbol: string,
): string {
  return `${reqAlias}__${columnSymbol}`
}

export function isCrossColumnSymbol(token: string): boolean {
  return /^ref_[a-z0-9_]+__[A-Za-z_][A-Za-z0-9_]*$/.test(token)
}

export function parseCrossColumnSymbol(
  token: string,
): { alias: string; column: string } | null {
  const idx = token.indexOf('__')
  if (idx === -1 || !token.startsWith('ref_')) return null
  const alias = token.slice(0, idx)
  const column = token.slice(idx + 2)
  if (!alias || !column) return null
  return { alias, column }
}

function readCrossLinksStore(): Record<string, Record<string, string>> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(CROSS_LINKS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, Record<string, string>>)
      : {}
  } catch {
    return {}
  }
}

export function saveMethodCrossLinks(
  methodKey: string,
  aliasToReqId: Record<string, string>,
) {
  if (typeof window === 'undefined' || !methodKey) return
  try {
    const store = readCrossLinksStore()
    if (Object.keys(aliasToReqId).length === 0) {
      delete store[methodKey]
    } else {
      store[methodKey] = aliasToReqId
    }
    window.localStorage.setItem(CROSS_LINKS_STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Ignore storage quota errors
  }
}

export function getMethodCrossLinks(
  methodKey?: string | null,
): Record<string, string> {
  if (!methodKey) return {}
  return readCrossLinksStore()[methodKey] ?? {}
}

export function extractCrossRefsFromFormula(
  formula: string,
  requirements: DataRequirement[],
  savedAliasMap: Record<string, string> = {},
): CrossRequirementDetection {
  const tokenRegex = /\b(ref_[a-z0-9_]+)__([A-Za-z_][A-Za-z0-9_]*)\b/g
  const byAlias = new Map<string, Set<string>>()
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(formula)) !== null) {
    const alias = match[1]
    const col = match[2]
    if (!byAlias.has(alias)) byAlias.set(alias, new Set())
    byAlias.get(alias)!.add(col)
  }

  if (byAlias.size === 0) {
    return { hasCrossRefs: false, refs: [], unresolvedAliases: [] }
  }

  const reqById = new Map(requirements.map((r) => [r.id, r]))
  const reqByAlias = new Map<string, DataRequirement>()
  for (const r of requirements) {
    reqByAlias.set(toRequirementAlias(r.name, requirements, r.id), r)
    reqByAlias.set(toRequirementAlias(r.name), r)
  }

  const refs: CrossRequirementRef[] = []
  const unresolvedAliases: string[] = []

  for (const [alias, colsSet] of byAlias.entries()) {
    const savedId = savedAliasMap[alias]
    const matchedReq =
      (savedId ? reqById.get(savedId) : undefined) ?? reqByAlias.get(alias)
    if (matchedReq) {
      refs.push({
        alias,
        requirementId: matchedReq.id,
        requirementName: matchedReq.name,
        columns: Array.from(colsSet),
      })
    } else {
      unresolvedAliases.push(alias)
    }
  }

  return {
    hasCrossRefs: true,
    refs,
    unresolvedAliases,
  }
}

/**
 * Finds the latest submission for `targetRequirementId` strictly within the
 * SAME `periodId` (and matching program study when available).
 */
export function findSamePeriodSubmission(
  allSubmissions: Submission[],
  targetRequirementId: string,
  periodId: string,
  preferredProgramId?: string | null,
): Submission | null {
  const samePeriod = allSubmissions.filter(
    (s) =>
      s.data_requirement_id === targetRequirementId && s.period_id === periodId,
  )
  if (samePeriod.length === 0) return null

  const sortLatest = (list: Submission[]) =>
    [...list].sort((a, b) => {
      const vDiff = (b.version ?? 1) - (a.version ?? 1)
      if (vDiff !== 0) return vDiff
      return (b.created_at ?? '').localeCompare(a.created_at ?? '')
    })

  if (preferredProgramId) {
    const exactProg = samePeriod.filter(
      (s) =>
        (s.program_study_id || s.program_id || '') === preferredProgramId,
    )
    if (exactProg.length > 0) return sortLatest(exactProg)[0]

    // Fallback only to unscoped submissions (no program attached)
    const unscoped = samePeriod.filter(
      (s) => !(s.program_study_id || s.program_id),
    )
    if (unscoped.length > 0) return sortLatest(unscoped)[0]
    return null
  }

  return sortLatest(samePeriod)[0]
}

function parseCellValue(raw: string): number | string | boolean {
  const trimmed = raw.trim()
  if (trimmed === '') return ''
  const lower = trimmed.toLowerCase()
  if (lower === 'true') return true
  if (lower === 'false') return false
  const normalizedNum = trimmed.replace(',', '.')
  if (/^-?\d+(?:\.\d+)?$/.test(normalizedNum)) {
    const n = Number(normalizedNum)
    if (Number.isFinite(n)) return n
  }
  return trimmed
}

function csvTextToColumnArrays(
  csvText: string,
): Record<string, Array<number | string | boolean>> {
  const parsed = parseCsvText(csvText)
  const result: Record<string, Array<number | string | boolean>> = {}
  parsed.headers.forEach((rawHeader, colIdx) => {
    const symbol = toValidColumnSymbol(rawHeader)
    result[symbol] = parsed.rows.map((row) => parseCellValue(row[colIdx] ?? ''))
  })
  return result
}

async function fetchSubmissionCsvText(submission: Submission): Promise<string> {
  const entryId = submission.entry?.id
  if (!entryId) {
    throw new Error(
      `Submission ${submission.id.slice(0, 8)} tidak memiliki lampiran berkas CSV.`,
    )
  }
  const res = await fetch('/api/proxy/entries/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      operationType: 'READ',
      entry_id: entryId,
    }),
  })
  if (!res.ok) {
    throw new Error(
      `Gagal mengunduh berkas CSV untuk submission ${submission.id.slice(0, 8)} (HTTP ${res.status}).`,
    )
  }
  return res.text()
}

export interface CrossScoringEvaluationOutput {
  ok: boolean
  value?: string | number
  error?: string
  description: string
  matchedSources: Array<{
    requirementName: string
    submissionId: string
    periodId: string
  }>
}

export async function evaluateCrossRequirementMethod(params: {
  method: ScoringMethod
  primarySubmission: Submission
  allSubmissions: Submission[]
  allRequirements: DataRequirement[]
  periodLabel?: string
  primaryCsvTextOverride?: string
}): Promise<CrossScoringEvaluationOutput> {
  const {
    method,
    primarySubmission,
    allSubmissions,
    allRequirements,
    periodLabel,
    primaryCsvTextOverride,
  } = params

  const savedLinks = {
    ...getMethodCrossLinks(method.id),
    ...getMethodCrossLinks(
      `${method.data_requirements_objective || method.dataRequirementsObjective || ''}::${method.name}`,
    ),
  }

  const detected = extractCrossRefsFromFormula(
    method.formula,
    allRequirements,
    savedLinks,
  )

  if (detected.unresolvedAliases.length > 0) {
    return {
      ok: false,
      error: `Referensi kebutuhan data tidak ditemukan: ${detected.unresolvedAliases.join(', ')}.`,
      description: 'Referensi lintas kebutuhan data tidak ditemukan.',
      matchedSources: [],
    }
  }

  const periodId = primarySubmission.period_id
  const primaryProgramId =
    primarySubmission.program_study_id || primarySubmission.program_id || null
  const primaryReqName =
    allRequirements.find((r) => r.id === primarySubmission.data_requirement_id)
      ?.name ?? primarySubmission.data_requirement_id

  const scope: Record<string, unknown> = {}
  const matchedSources: CrossScoringEvaluationOutput['matchedSources'] = [
    {
      requirementName: primaryReqName,
      submissionId: primarySubmission.id,
      periodId,
    },
  ]

  // 1. Load primary submission CSV
  const primaryCsv =
    primaryCsvTextOverride ?? (await fetchSubmissionCsvText(primarySubmission))
  const primaryCols = csvTextToColumnArrays(primaryCsv)
  for (const [col, arr] of Object.entries(primaryCols)) {
    scope[col] = arr
  }

  // 2. Load each referenced secondary requirement's SAME-PERIOD submission
  for (const ref of detected.refs) {
    const matchedSub = findSamePeriodSubmission(
      allSubmissions,
      ref.requirementId,
      periodId,
      primaryProgramId,
    )
    if (!matchedSub) {
      return {
        ok: false,
        error: `Belum ada submission untuk "${ref.requirementName}" pada periode yang sama (${periodLabel || periodId}). Unggah terlebih dahulu agar rumus lintas kebutuhan dapat dihitung.`,
        description: `Menunggu submission "${ref.requirementName}" pada periode yang sama.`,
        matchedSources,
      }
    }

    const secondaryCsv = await fetchSubmissionCsvText(matchedSub)
    const secondaryCols = csvTextToColumnArrays(secondaryCsv)
    for (const [col, arr] of Object.entries(secondaryCols)) {
      scope[buildCrossColumnSymbol(ref.alias, col)] = arr
    }

    matchedSources.push({
      requirementName: ref.requirementName,
      submissionId: matchedSub.id,
      periodId: matchedSub.period_id,
    })
  }

  // 3. Evaluate combined MathJS formula
  const evalRes = evaluateScoringFormula(method.formula, scope)
  if (!evalRes.ok) {
    return {
      ok: false,
      error: evalRes.error || 'Formula lintas kebutuhan gagal dievaluasi.',
      description: evalRes.error || 'Gagal evaluasi rumus lintas kebutuhan.',
      matchedSources,
    }
  }

  const finalValue =
    typeof evalRes.value === 'number'
      ? Number(evalRes.value.toFixed(4))
      : String(evalRes.value)

  const sourcesText = matchedSources.map((s) => s.requirementName).join(' + ')
  const description = `[Lintas Kebutuhan · Periode ${periodLabel || periodId}] ${sourcesText}`

  // 4. Persist calculated result via server2 manualinput (fallback to manualedit)
  try {
    await call('/scoring/results/manualinput', 'CREATE', {
      scoring_method_id: method.id,
      submission_id: primarySubmission.id,
      result: String(finalValue),
      description,
    })
  } catch {
    // Try manualedit if a scoring result record already exists for this pair
    try {
      const existing = await call('/scoring/results/getalllist', 'READ', {
        scoring_method_id: method.id,
        submission_id: primarySubmission.id,
      })
      const firstId = (
        existing.data?.[0] as { id?: string } | undefined
      )?.id
      if (firstId) {
        await call('/scoring/results/manualedit', 'UPDATE', {
          scoring_result_id: firstId,
          result: String(finalValue),
          description,
        })
      }
    } catch {
      // Non-fatal: still return evaluated score
    }
  }

  return {
    ok: true,
    value: finalValue,
    description,
    matchedSources,
  }
}
