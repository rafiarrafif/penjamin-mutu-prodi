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
    <div className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-[8px] border border-border-default bg-surface p-1 sm:inline-flex sm:w-fit">
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`shrink-0 whitespace-nowrap rounded-[6px] px-3.5 py-2 text-[12px] transition-colors cursor-pointer sm:px-3 sm:py-1.5 ${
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
