'use client'

export interface SegmentedTabItem<T extends string> {
  id: T
  label: string
}

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: SegmentedTabItem<T>[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-[7px] border border-border-default bg-surface p-1">
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`rounded-[5px] px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
              active
                ? 'bg-nav-active font-bold text-brand-deep'
                : 'font-medium text-ink-muted hover:bg-[#F3F7FA] hover:text-ink-primary'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
