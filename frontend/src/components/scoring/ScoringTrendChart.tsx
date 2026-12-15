'use client'

export interface ScoringTrendPoint {
  key: string
  label: string
  subLabel?: string
  value: number
  target?: number | null
}

export function ScoringTrendChart({ points }: { points: ScoringTrendPoint[] }) {
  if (points.length === 0) return null

  const maxVal = Math.max(
    1,
    ...points.map((p) => p.value),
    ...points.map((p) => p.target ?? 0),
  )

  return (
    <div className="mb-4 rounded-[8px] border border-border-default bg-surface-subtle p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] font-bold text-ink-primary">
          Grafik Tren Skor Antar Periode
        </div>
        <div className="text-[11px] text-ink-muted">
          Menampilkan {points.length} hasil numerik
        </div>
      </div>

      <div className="flex items-end gap-3 overflow-x-auto pb-1">
        {points.map((pt) => {
          const pct = Math.max(4, Math.min(100, (pt.value / maxVal) * 100))
          const meetsTarget =
            pt.target !== null && pt.target !== undefined
              ? pt.value >= pt.target
              : true
          return (
            <div
              key={pt.key}
              className="flex min-w-[78px] flex-1 flex-col items-center gap-1.5"
              title={`${pt.label}${pt.subLabel ? ` (${pt.subLabel})` : ''}: ${pt.value}${pt.target != null ? ` / Target ${pt.target}%` : ''}`}
            >
              <span className="text-[11.5px] font-extrabold tabular-nums text-ink-primary">
                {pt.value}
              </span>
              <div className="relative flex h-[110px] w-full max-w-[44px] items-end overflow-hidden rounded-[6px] border border-border-default bg-surface p-0.5">
                {pt.target != null && pt.target > 0 && (
                  <div
                    className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[#D97706]"
                    style={{
                      bottom: `${Math.min(100, (pt.target / maxVal) * 100)}%`,
                    }}
                  />
                )}
                <div
                  className={`w-full rounded-[4px] transition-all duration-300 ${
                    meetsTarget ? 'bg-brand-teal' : 'bg-[#D97706]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div className="w-full text-center">
                <div className="truncate text-[10.5px] font-bold text-ink-secondary">
                  {pt.label}
                </div>
                {pt.subLabel && (
                  <div className="truncate text-[9.5px] text-ink-muted">
                    {pt.subLabel}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
