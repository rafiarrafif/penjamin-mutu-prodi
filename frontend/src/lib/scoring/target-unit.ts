const STORAGE_KEY = 'simutu_scoring_target_units_v1'

export const TARGET_UNIT_PRESETS = [
  { value: 'angka', label: 'Angka biasa (tanpa satuan)' },
  { value: '%', label: 'Persentase (%)' },
  { value: 'skor', label: 'Skor (0–4)' },
  { value: 'rasio', label: 'Rasio' },
  { value: 'custom', label: 'Satuan lainnya...' },
] as const

function readMap(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function writeMap(next: Record<string, string>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedTargetUnit(
  methodId?: string | null,
  fallbackKey?: string | null,
): string | null {
  const map = readMap()
  if (methodId && map[methodId]) return map[methodId]
  if (fallbackKey && map[fallbackKey]) return map[fallbackKey]
  return null
}

export function saveTargetUnit(
  unit: string,
  methodId?: string | null,
  fallbackKey?: string | null,
) {
  const clean = unit.trim()
  const map = readMap()
  if (methodId) {
    if (clean) map[methodId] = clean
    else delete map[methodId]
  }
  if (fallbackKey) {
    if (clean) map[fallbackKey] = clean
    else delete map[fallbackKey]
  }
  writeMap(map)
}

export function formatScoringTarget(
  rate: number | null | undefined,
  unit?: string | null,
): string {
  if (rate === null || rate === undefined || Number.isNaN(Number(rate))) {
    return '—'
  }
  const num = Number(rate)
  const cleanUnit = unit?.trim()
  if (cleanUnit === 'angka' || cleanUnit === 'none') {
    return String(num)
  }
  if (cleanUnit === '%') {
    return `${num}%`
  }
  if (cleanUnit) {
    return `${num} ${cleanUnit}`
  }
  // Heuristic when no explicit unit was saved:
  // > 100 or <= 4 (typical count or 0-4 AMI score) -> plain number; otherwise legacy %
  if (num > 100 || (num > 0 && num <= 4) || num === 0) {
    return String(num)
  }
  return `${num}%`
}
