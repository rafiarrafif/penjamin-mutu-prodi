'use client'

import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SelectHTMLAttributes,
} from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SearchableSelectOption {
  value: string
  label: string
  badge?: string
  badgeTone?: 'default' | 'success' | 'warning'
  title?: string
}

export interface SearchableSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: SearchableSelectOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  hasError?: boolean
}

export const SearchableSelect = forwardRef<
  HTMLSelectElement,
  SearchableSelectProps
>(function SearchableSelect(
  {
    options,
    placeholder,
    searchPlaceholder = 'Cari opsi...',
    emptyText = 'Tidak ada opsi yang cocok.',
    value,
    defaultValue,
    disabled,
    required,
    className,
    id,
    'aria-label': ariaLabel,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    hasError,
    onChange,
    onBlur,
    ...rest
  },
  forwardedRef,
) {
  const selectRef = useRef<HTMLSelectElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [uncontrolledVal, setUncontrolledVal] = useState<string>(
    defaultValue !== undefined ? String(defaultValue) : '',
  )

  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value ?? '') : uncontrolledVal

  // Keep uncontrolled state in sync with react-hook-form reset / setValue
  useEffect(() => {
    if (!isControlled && selectRef.current) {
      const domVal = selectRef.current.value
      if (domVal !== uncontrolledVal) {
        setUncontrolledVal(domVal)
      }
    }
  })

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  // Auto-focus search input when opened
  useEffect(() => {
    if (open) {
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })
    }
  }, [open])

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q),
    )
  }, [options, query])

  const selectedOption = useMemo(
    () => options.find((o) => o.value === currentValue) ?? null,
    [options, currentValue],
  )

  function selectValue(nextValue: string) {
    if (!isControlled) {
      setUncontrolledVal(nextValue)
    }
    const el = selectRef.current
    if (el) {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLSelectElement.prototype,
        'value',
      )?.set
      setter?.call(el, nextValue)
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <select
        ref={(node) => {
          selectRef.current = node
          if (typeof forwardedRef === 'function') forwardedRef(node)
          else if (forwardedRef) forwardedRef.current = node
        }}
        value={isControlled ? currentValue : undefined}
        defaultValue={!isControlled ? defaultValue : undefined}
        disabled={disabled}
        required={required}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(e) => {
          if (!isControlled) {
            setUncontrolledVal(e.target.value)
          }
          onChange?.(e)
        }}
        onBlur={onBlur}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev)
        }}
        className={cn(
          'flex h-[38px] w-full items-center justify-between gap-2 rounded-[6px] border px-3 text-left text-[12.5px] outline-none transition-all',
          disabled
            ? 'border-border-default bg-surface-readonly text-[#5C6B77] cursor-not-allowed'
            : 'border-border-strong bg-surface text-ink-primary hover:border-brand-teal focus:border-brand-teal focus:ring-3 focus:ring-brand-teal/15 cursor-pointer',
          hasError &&
            'border-danger-text focus:border-danger-text focus:ring-danger-text/15',
          className,
        )}
      >
        <span
          title={selectedOption?.title ?? selectedOption?.label}
          className={cn(
            'min-w-0 flex-1 truncate',
            !selectedOption && placeholder ? 'text-ink-subtle' : '',
          )}
        >
          {selectedOption
            ? selectedOption.label
            : placeholder || '— Pilih opsi —'}
        </span>
        {selectedOption?.badge && (
          <span
            className={cn(
              'shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
              selectedOption.badgeTone === 'success'
                ? 'bg-[#ECFDF3] text-[#157F4A]'
                : selectedOption.badgeTone === 'warning'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-surface-subtle text-ink-muted',
            )}
          >
            {selectedOption.badge}
          </span>
        )}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 min-w-[180px] max-w-[calc(100vw-2rem)] rounded-[8px] border border-border-default bg-surface shadow-lg">
          <div className="flex items-center gap-1.5 border-b border-border-default px-2.5 py-2">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setOpen(false)
                  setQuery('')
                } else if (e.key === 'Enter' && filteredOptions.length > 0) {
                  e.preventDefault()
                  selectValue(filteredOptions[0].value)
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-[12px] text-ink-primary outline-none placeholder:text-ink-subtle"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-ink-muted hover:text-ink-primary cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1">
            {placeholder !== undefined && (
              <button
                type="button"
                onClick={() => selectValue('')}
                className={cn(
                  'flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] cursor-pointer',
                  currentValue === ''
                    ? 'bg-surface-tinted font-semibold text-brand-deep'
                    : 'text-ink-muted hover:bg-surface-subtle',
                )}
              >
                <span className="truncate">{placeholder}</span>
                {currentValue === '' && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-brand-teal" />
                )}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-2.5 py-3 text-center text-[11.5px] text-ink-muted">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === currentValue
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={
                      opt.title ??
                      (opt.badge ? `${opt.label} (${opt.badge})` : opt.label)
                    }
                    onClick={() => selectValue(opt.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-[12px] cursor-pointer',
                      isSelected
                        ? 'bg-surface-tinted font-semibold text-brand-deep'
                        : 'text-ink-primary hover:bg-surface-subtle',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {opt.badge && (
                        <span
                          className={cn(
                            'whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                            opt.badgeTone === 'success'
                              ? 'bg-[#ECFDF3] text-[#157F4A]'
                              : opt.badgeTone === 'warning'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-surface-subtle text-ink-muted',
                          )}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand-teal" />
                      )}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
})
