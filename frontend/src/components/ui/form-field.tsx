import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/utils'

interface BaseFieldProps {
  label: string
  helperText?: string
  error?: string
  required?: boolean
  locked?: boolean
}

export type FormFieldProps = BaseFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  function FormField(
    {
      label,
      helperText,
      error,
      required,
      locked,
      disabled,
      readOnly,
      className,
      ...props
    },
    ref,
  ) {
    const id = useId()
    const helperId = `${id}-helper`
    const errorId = `${id}-error`
    const describedBy = [helperText ? helperId : null, error ? errorId : null]
      .filter(Boolean)
      .join(' ')

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={id}
          className="text-[11.5px] font-bold text-ink-secondary"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger-text">
              *
            </span>
          )}
          {locked && (
            <span className="ml-1.5 font-medium text-ink-subtle">
              · Hanya baca
            </span>
          )}
        </label>

        <input
          ref={ref}
          id={id}
          required={required}
          disabled={disabled}
          readOnly={readOnly || locked}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'h-[38px] w-full rounded-[6px] border px-3 text-[12.5px] outline-none transition-all',
            locked || disabled
              ? 'border-border-default bg-surface-readonly text-[#5C6B77] cursor-not-allowed'
              : 'border-border-strong bg-surface text-ink-primary placeholder:text-ink-subtle focus:border-brand-teal focus:ring-3 focus:ring-brand-teal/15',
            error &&
              'border-danger-text focus:border-danger-text focus:ring-danger-text/15',
            className,
          )}
          {...props}
        />

        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1 text-[11px] font-medium text-danger-text"
          >
            <span aria-hidden="true" className="font-bold">
              !
            </span>
            <span>{error}</span>
          </p>
        )}

        {helperText && (
          <p id={helperId} className="text-[11px] leading-snug text-ink-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

export type TextareaFieldProps = BaseFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>

export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  function TextareaField(
    {
      label,
      helperText,
      error,
      required,
      locked,
      disabled,
      readOnly,
      className,
      rows = 3,
      ...props
    },
    ref,
  ) {
    const id = useId()
    const helperId = `${id}-helper`
    const errorId = `${id}-error`
    const describedBy = [helperText ? helperId : null, error ? errorId : null]
      .filter(Boolean)
      .join(' ')

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={id}
          className="text-[11.5px] font-bold text-ink-secondary"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger-text">
              *
            </span>
          )}
          {locked && (
            <span className="ml-1.5 font-medium text-ink-subtle">
              · Hanya baca
            </span>
          )}
        </label>

        <textarea
          ref={ref}
          id={id}
          rows={rows}
          required={required}
          disabled={disabled}
          readOnly={readOnly || locked}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'min-h-[82px] w-full rounded-[6px] border px-3 py-2 text-[12.5px] leading-relaxed outline-none transition-all resize-y',
            locked || disabled
              ? 'border-border-default bg-surface-readonly text-[#5C6B77] cursor-not-allowed'
              : 'border-border-strong bg-surface text-ink-primary placeholder:text-ink-subtle focus:border-brand-teal focus:ring-3 focus:ring-brand-teal/15',
            error &&
              'border-danger-text focus:border-danger-text focus:ring-danger-text/15',
            className,
          )}
          {...props}
        />

        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1 text-[11px] font-medium text-danger-text"
          >
            <span aria-hidden="true" className="font-bold">
              !
            </span>
            <span>{error}</span>
          </p>
        )}

        {helperText && (
          <p id={helperId} className="text-[11px] leading-snug text-ink-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

export interface SelectOption {
  value: string
  label: string
}

export interface SelectFieldProps
  extends BaseFieldProps,
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  options: SelectOption[]
  placeholder?: string
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  function SelectField(
    {
      label,
      options,
      placeholder,
      helperText,
      error,
      required,
      disabled,
      className,
      ...props
    },
    ref,
  ) {
    const id = useId()
    const helperId = `${id}-helper`
    const errorId = `${id}-error`
    const describedBy = [helperText ? helperId : null, error ? errorId : null]
      .filter(Boolean)
      .join(' ')

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={id}
          className="text-[11.5px] font-bold text-ink-secondary"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger-text">
              *
            </span>
          )}
        </label>

        <select
          ref={ref}
          id={id}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'h-[38px] w-full rounded-[6px] border px-3 text-[12.5px] outline-none transition-all',
            disabled
              ? 'border-border-default bg-surface-readonly text-[#5C6B77] cursor-not-allowed'
              : 'border-border-strong bg-surface text-ink-primary focus:border-brand-teal focus:ring-3 focus:ring-brand-teal/15',
            error &&
              'border-danger-text focus:border-danger-text focus:ring-danger-text/15',
            className,
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1 text-[11px] font-medium text-danger-text"
          >
            <span aria-hidden="true" className="font-bold">
              !
            </span>
            <span>{error}</span>
          </p>
        )}

        {helperText && (
          <p id={helperId} className="text-[11px] leading-snug text-ink-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)
