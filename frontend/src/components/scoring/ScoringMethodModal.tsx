'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Columns3,
  Search,
} from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  readLocalColumnTypes,
  useRequirementColumnsQuery,
  useRequirementsQuery,
} from '@/features/documents/use-documents'
import {
  useCreateScoringMethodMutation,
  useEditScoringMethodMutation,
} from '@/features/scoring/use-scoring'
import { emptyStringToNull } from '@/lib/adapters/payload'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  getRequirementColumnName,
  getRequirementColumnType,
} from '@/lib/api/schemas/document'
import {
  ScoringMethodFormSchema,
  type ScoringMethod,
  type ScoringMethodFormInput,
  type ScoringMethodFormValues,
} from '@/lib/api/schemas/scoring'
import { isValidMathSymbol, toValidColumnSymbol } from '@/lib/csv/csv-parser'
import {
  FORMULA_HELPERS,
  evaluateScoringFormula,
  validateScoringFormula,
} from '@/lib/scoring/formula-engine'
import {
  TARGET_UNIT_PRESETS,
  getSavedTargetUnit,
  saveTargetUnit,
} from '@/lib/scoring/target-unit'

export interface ScoringMethodModalProps {
  isOpen: boolean
  editing: ScoringMethod | null
  defaultRequirementId?: string
  onClose: () => void
}

const KNOWN_FUNCTIONS = new Set([
  'avg',
  'average',
  'sum',
  'count',
  'countd',
  'distinct',
  'countdistinct',
  'countif',
  'min',
  'max',
  'median',
  'percentage',
  'iif',
  'zn',
  'round',
  'clamp',
])

function renderHighlightedFormula(
  formula: string,
  validColumnSet: Set<string>,
): ReactNode[] {
  if (!formula) return []
  const tokenRegex = /("[^"]*"|'[^']*'|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/g
  const parts: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(formula)) !== null) {
    if (match.index > lastIndex) {
      parts.push(formula.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = `${match.index}-${token}`

    if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(
        <span key={key} className="text-[#0F766E]">
          {token}
        </span>,
      )
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={key} className="text-[#0369A1]">
          {token}
        </span>,
      )
    } else if (validColumnSet.has(token)) {
      parts.push(
        <span
          key={key}
          className="rounded-[3px] bg-[#FFE8CC] text-[#B45309] ring-1 ring-[#FDBA74]"
        >
          {token}
        </span>,
      )
    } else if (KNOWN_FUNCTIONS.has(token.toLowerCase())) {
      parts.push(
        <span key={key} className="font-bold text-[#1D4ED8]">
          {token}
        </span>,
      )
    } else {
      parts.push(
        <span
          key={key}
          className="underline decoration-danger-text decoration-wavy"
        >
          {token}
        </span>,
      )
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < formula.length) {
    parts.push(formula.slice(lastIndex))
  }
  return parts
}

function parseSampleArray(raw: string): (number | string | boolean)[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      if (s.toLowerCase() === 'true') return true
      if (s.toLowerCase() === 'false') return false
      const n = Number(s)
      return Number.isFinite(n) ? n : s
    })
}

export default function ScoringMethodModal({
  isOpen,
  editing,
  defaultRequirementId,
  onClose,
}: ScoringMethodModalProps) {
  const { showToast } = useToast()
  const reqsQuery = useRequirementsQuery()
  const createMut = useCreateScoringMethodMutation()
  const editMut = useEditScoringMethodMutation()

  const requirements = useMemo(() => reqsQuery.data ?? [], [reqsQuery.data])
  const isSubmitting = createMut.isPending || editMut.isPending
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [dictSearch, setDictSearch] = useState('')
  const [activeHelper, setActiveHelper] = useState<
    (typeof FORMULA_HELPERS)[number]
  >(FORMULA_HELPERS[0])

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const backdropRef = useRef<HTMLPreElement | null>(null)

  const form = useForm<
    ScoringMethodFormInput,
    unknown,
    ScoringMethodFormValues
  >({
    resolver: zodResolver(ScoringMethodFormSchema),
    defaultValues: {
      data_requirements_objective: '',
      name: '',
      formula: '',
      success_rate: '',
      description: '',
    },
  })

  const selectedRequirementId = form.watch('data_requirements_objective')
  const formulaValue = form.watch('formula') ?? ''

  const columnsQuery = useRequirementColumnsQuery(selectedRequirementId)

  const columnDefs = useMemo(() => {
    const localTypes = readLocalColumnTypes(selectedRequirementId)
    return (columnsQuery.data ?? []).map((col) => {
      const label = getRequirementColumnName(col)
      const dataType =
        getRequirementColumnType(col) ?? localTypes[label] ?? null
      const variable = isValidMathSymbol(label)
        ? label
        : toValidColumnSymbol(label)
      return {
        label,
        dataType,
        variable,
      }
    })
  }, [columnsQuery.data, selectedRequirementId])

  const allowedVars = useMemo(
    () => columnDefs.map((c) => c.variable),
    [columnDefs],
  )
  const validColumnSet = useMemo(() => new Set(allowedVars), [allowedVars])

  const filteredColumns = useMemo(() => {
    const q = dictSearch.trim().toLowerCase()
    if (!q) return columnDefs
    return columnDefs.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.variable.toLowerCase().includes(q),
    )
  }, [columnDefs, dictSearch])

  const filteredHelpers = useMemo(() => {
    const q = dictSearch.trim().toLowerCase()
    if (!q) return FORMULA_HELPERS
    return FORMULA_HELPERS.filter(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q),
    )
  }, [dictSearch])

  const [sampleInputs, setSampleInputs] = useState<Record<string, string>>({})
  const [targetUnitPreset, setTargetUnitPreset] = useState<string>('angka')
  const [customUnit, setCustomUnit] = useState<string>('')

  useEffect(() => {
    setSampleInputs((prev) => {
      const next = { ...prev }
      for (const col of columnDefs) {
        if (!(col.variable in next)) {
          next[col.variable] =
            col.dataType === 'boolean'
              ? 'true, true, false'
              : col.dataType === 'string'
                ? 'A, B, A'
                : '80, 85, 90'
        }
      }
      return next
    })
  }, [columnDefs])

  useEffect(() => {
    if (!isOpen) return
    setSubmitError(null)
    if (editing) {
      const savedUnit =
        editing.target_unit ??
        getSavedTargetUnit(
          editing.id,
          `${editing.data_requirements_objective || ''}::${editing.name}`,
        )
      const presetValues = new Set(['angka', '%', 'skor', 'rasio'])
      if (!savedUnit) {
        const rate = editing.success_rate ?? editing.successRate
        setTargetUnitPreset(
          rate !== null && rate !== undefined && Number(rate) > 4 && Number(rate) <= 100
            ? '%'
            : 'angka',
        )
        setCustomUnit('')
      } else if (presetValues.has(savedUnit)) {
        setTargetUnitPreset(savedUnit)
        setCustomUnit('')
      } else {
        setTargetUnitPreset('custom')
        setCustomUnit(savedUnit)
      }
      form.reset({
        data_requirements_objective:
          editing.data_requirements_objective || '',
        name: editing.name,
        formula: editing.formula,
        success_rate: (editing.success_rate !== null && editing.success_rate !== undefined)
          ? (Number(editing.success_rate) as unknown as '')
          : '' as const,
        description: editing.description ?? '',
      })
    } else {
      setTargetUnitPreset('angka')
      setCustomUnit('')
      form.reset({
        data_requirements_objective:
          defaultRequirementId ?? requirements[0]?.id ?? '',
        name: '',
        formula: '',
        success_rate: '',
        description: '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editing, defaultRequirementId, form])

  useEffect(() => {
    if (!isOpen || editing || defaultRequirementId) return
    if (!form.getValues('data_requirements_objective') && requirements[0]?.id) {
      form.setValue('data_requirements_objective', requirements[0].id)
    }
  }, [isOpen, editing, defaultRequirementId, requirements, form])

  const validation = useMemo(
    () => validateScoringFormula(formulaValue, allowedVars),
    [formulaValue, allowedVars],
  )

  const referencedSet = useMemo(
    () => new Set(validation.referencedVariables),
    [validation.referencedVariables],
  )

  const simulation = useMemo(() => {
    if (!formulaValue.trim()) return null
    const scope: Record<string, unknown> = {}
    for (const col of columnDefs) {
      scope[col.variable] = parseSampleArray(
        sampleInputs[col.variable] ?? '80, 85, 90',
      )
    }
    for (const v of validation.referencedVariables) {
      if (!(v in scope)) {
        scope[v] = parseSampleArray(sampleInputs[v] ?? '80, 85, 90')
      }
    }
    return evaluateScoringFormula(formulaValue, scope)
  }, [formulaValue, columnDefs, sampleInputs, validation.referencedVariables])

  function insertTokenAtCaret(token: string) {
    const el = textareaRef.current
    const current = form.getValues('formula') || ''
    const start = el ? (el.selectionStart ?? current.length) : current.length
    const end = el ? (el.selectionEnd ?? start) : start

    const before = current.slice(0, start)
    const after = current.slice(end)

    const nextValue = `${before}${token}${after}`
    form.setValue('formula', nextValue, {
      shouldDirty: true,
      shouldValidate: true,
    })

    const insideParensIdx = token.indexOf('(')
    const caretOffset =
      token.endsWith(')') && insideParensIdx !== -1
        ? start + insideParensIdx + 1
        : start + token.length

    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(caretOffset, caretOffset)
      }
    })
  }

  function syncScroll() {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft
    }
  }

  async function onSubmit(values: ScoringMethodFormValues) {
    if (!validation.valid) {
      form.setError('formula', {
        message: validation.error || 'Formula tidak valid.',
      })
      return
    }

    setSubmitError(null)

    try {
      const normalizedSuccessRate =
        values.success_rate === '' || values.success_rate === undefined
          ? null
          : Number(values.success_rate)

      const res = editing
        ? await editMut.mutateAsync(
            emptyStringToNull(
              {
                scoring_method_id: editing.id,
                name: values.name,
                formula: values.formula,
                success_rate: normalizedSuccessRate,
                description: values.description ?? '',
              },
              ['description'],
            ),
          )
        : await createMut.mutateAsync(
            emptyStringToNull(
              {
                data_requirements_objective: values.data_requirements_objective,
                name: values.name,
                formula: values.formula,
                success_rate: normalizedSuccessRate,
                description: values.description ?? '',
              },
              ['description'],
            ),
          )

      const effectiveUnit =
        targetUnitPreset === 'custom'
          ? customUnit.trim() || 'angka'
          : targetUnitPreset
      const createdOrEditedId =
        res.data?.[0]?.id ?? editing?.id ?? undefined
      const fallbackKey = `${values.data_requirements_objective}::${values.name}`
      saveTargetUnit(effectiveUnit, createdOrEditedId, fallbackKey)

      showToast({
        variant: 'success',
        title:
          res.message.title ||
          (editing ? 'Metode scoring diperbarui' : 'Metode scoring dibuat'),
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof ScoringMethodFormInput, { message: msg })
        }
        const detail =
          err.errors.length > 0
            ? err.errors
                .map((item) =>
                  typeof item === 'string'
                    ? item
                    : item && typeof item === 'object' && 'message' in item
                      ? String((item as { message?: unknown }).message ?? '')
                      : '',
                )
                .filter(Boolean)
                .join(' · ') || err.description
            : err.description
        setSubmitError(detail || err.title)
        const effectiveUnit =
        targetUnitPreset === 'custom'
          ? customUnit.trim() || 'angka'
          : targetUnitPreset
      const createdOrEditedId =
        res.data?.[0]?.id ?? editing?.id ?? undefined
      const fallbackKey = `${values.data_requirements_objective}::${values.name}`
      saveTargetUnit(effectiveUnit, createdOrEditedId, fallbackKey)

      showToast({
          variant: 'error',
          title: err.title,
          description: detail || err.description,
        })
      } else {
        const message =
          err instanceof Error ? err.message : 'Gagal menyimpan metode scoring.'
        setSubmitError(message)
        const effectiveUnit =
        targetUnitPreset === 'custom'
          ? customUnit.trim() || 'angka'
          : targetUnitPreset
      const createdOrEditedId =
        res.data?.[0]?.id ?? editing?.id ?? undefined
      const fallbackKey = `${values.data_requirements_objective}::${values.name}`
      saveTargetUnit(effectiveUnit, createdOrEditedId, fallbackKey)

      showToast({
          variant: 'error',
          title: 'Gagal menyimpan metode scoring',
          description: message,
        })
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isSubmitting}
      onReset={() => {
        form.reset()
        setDictSearch('')
        setSubmitError(null)
      }}
      title={
        editing
          ? 'Edit Calculated Field — Metode Scoring'
          : 'Buat Calculated Field — Metode Scoring'
      }
      description="Susun rumus penilaian berbasis kolom template requirement layaknya Calculated Field di Tableau (didukung mathjs)."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-w-0 flex-col gap-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Kebutuhan Data Target"
                required
                disabled={Boolean(editing) || Boolean(defaultRequirementId)}
                placeholder="— Pilih kebutuhan data —"
                options={requirements.map((r) => ({
                  value: r.id,
                  label: `${r.name} (${r.frequencyCode})`,
                }))}
                error={form.formState.errors.data_requirements_objective?.message}
                {...form.register('data_requirements_objective')}
              />

              <FormField
                label="Nama Calculated Field / Metode"
                required
                placeholder="Contoh: Rata-rata Nilai EAP"
                error={form.formState.errors.name?.message}
                {...form.register('name')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="formula-editor-input"
                  className="text-[11.5px] font-bold text-ink-secondary"
                >
                  Formula (mathjs) <span className="text-danger-text">*</span>
                </label>
                <span className="text-[10.5px] text-ink-muted">
                  Klik kolom/fungsi di kanan untuk menyisipkan di posisi kursor
                </span>
              </div>

              <div className="relative min-h-[112px] w-full overflow-hidden rounded-[6px] border border-border-default bg-surface focus-within:border-brand-teal focus-within:ring-2 focus-within:ring-brand-teal/20">
                <pre
                  ref={backdropRef}
                  aria-hidden="true"
                  className="pointer-events-none m-0 h-[112px] w-full overflow-auto whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-ink-primary"
                >
                  {formulaValue ? (
                    renderHighlightedFormula(formulaValue, validColumnSet)
                  ) : (
                    <span className="text-ink-subtle">
                      Contoh: round(mean(Nilai_EAP), 2)
                    </span>
                  )}
                </pre>

                <Controller
                  control={form.control}
                  name="formula"
                  render={({ field }) => (
                    <textarea
                      id="formula-editor-input"
                      ref={(node) => {
                        textareaRef.current = node
                        field.ref(node)
                      }}
                      rows={4}
                      spellCheck={false}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      onScroll={syncScroll}
                      className="absolute inset-0 h-full w-full resize-none bg-transparent px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-transparent caret-ink-primary outline-none selection:bg-brand-teal/20"
                    />
                  )}
                />
              </div>

              {form.formState.errors.formula?.message && (
                <p className="text-[11.5px] text-danger-text">
                  {form.formState.errors.formula.message}
                </p>
              )}
            </div>

            <div
              className={`rounded-[6px] border px-3 py-2 text-[11.5px] ${
                !formulaValue.trim()
                  ? 'border-border-default bg-surface-subtle text-ink-muted'
                  : validation.valid
                    ? 'border-[#C4E6D3] bg-[#F2FBF6] text-[#157F4A]'
                    : 'border-[#F3C6C6] bg-[#FFF5F5] text-danger-text'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                {!formulaValue.trim() ? (
                  <span>
                    Ketik rumus atau klik kolom / fungsi di panel kanan.
                  </span>
                ) : validation.valid ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      The calculation is valid (sintaks &amp; kolom cocok).
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Calculation contains errors: {validation.error}</span>
                  </>
                )}
              </div>

              {formulaValue.trim() && validation.valid && simulation && (
                <div className="mt-2 border-t border-[#D6EFE0] pt-2 text-ink-secondary">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                      <Calculator className="h-3 w-3" />
                      Hasil Simulasi (mathjs):
                    </span>
                    <strong className="font-mono text-[13px] text-brand-deep">
                      {simulation.ok
                        ? String(simulation.value)
                        : simulation.error}
                    </strong>
                  </div>

                  {validation.referencedVariables.length > 0 && (
                    <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {validation.referencedVariables.map((v) => (
                        <label
                          key={v}
                          className="flex flex-col gap-0.5 text-[10.5px]"
                        >
                          <span className="font-mono text-ink-muted">
                            {v} (sampel baris):
                          </span>
                          <input
                            type="text"
                            value={sampleInputs[v] ?? '80, 85, 90'}
                            onChange={(e) =>
                              setSampleInputs((prev) => ({
                                ...prev,
                                [v]: e.target.value,
                              }))
                            }
                            className="rounded border border-border-default bg-surface px-2 py-1 font-mono text-[11px] text-ink-primary"
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField
                label="Target / Ambang Batas (Opsional)"
                type="number"
                min="0"
                step="any"
                placeholder="Contoh: 80, 3.5, atau 12"
                error={form.formState.errors.success_rate?.message}
                {...form.register('success_rate')}
              />
              <div className="flex flex-col gap-1.5">
                <SelectField
                  label="Satuan Target"
                  value={targetUnitPreset}
                  onChange={(e) => setTargetUnitPreset(e.target.value)}
                  options={TARGET_UNIT_PRESETS.map((p) => ({
                    value: p.value,
                    label: p.label,
                  }))}
                />
                {targetUnitPreset === 'custom' && (
                  <input
                    type="text"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="Contoh: orang, dokumen, juta"
                    className="h-9 rounded-[6px] border border-border-default bg-surface px-2.5 text-[12px] text-ink-primary outline-none focus:border-brand-teal"
                  />
                )}
              </div>
              <FormField
                label="Deskripsi Singkat (Opsional)"
                placeholder="Keterangan metode..."
                error={form.formState.errors.description?.message}
                {...form.register('description')}
              />
            </div>
          </div>

          <aside className="flex flex-col gap-2.5 rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={dictSearch}
                onChange={(e) => setDictSearch(e.target.value)}
                placeholder="Cari kolom atau fungsi..."
                className="w-full rounded-[6px] border border-border-default bg-surface py-1.5 pl-7 pr-2.5 text-[11.5px] text-ink-primary outline-none focus:border-brand-teal"
              />
            </div>

            <div>
              <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.03em] text-brand-teal">
                <Columns3 className="h-3 w-3" />
                <span>Kolom Valid ({filteredColumns.length})</span>
              </div>
              {columnsQuery.isLoading ? (
                <div className="mt-1 text-[11px] text-ink-muted">
                  Memuat kolom...
                </div>
              ) : filteredColumns.length === 0 ? (
                <div className="mt-1 text-[11px] text-ink-muted">
                  Belum ada kolom template pada requirement ini.
                </div>
              ) : (
                <div className="mt-1.5 flex max-h-28 flex-col gap-1 overflow-y-auto pr-0.5">
                  {filteredColumns.map((col) => {
                    const isUsed = referencedSet.has(col.variable)
                    return (
                      <button
                        key={col.variable}
                        type="button"
                        onClick={() => insertTokenAtCaret(col.variable)}
                        className={`flex items-center justify-between gap-2 rounded-[5px] border px-2 py-1 text-left text-[11px] cursor-pointer transition-colors ${
                          isUsed
                            ? 'border-[#FDBA74] bg-[#FFF4E5] text-[#9A3412]'
                            : 'border-[#C7E3F0] bg-surface hover:border-brand-teal hover:bg-[#E7F4FA]'
                        }`}
                      >
                        <span className="truncate font-medium">
                          {col.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          {col.dataType && (
                            <span className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[9.5px] text-ink-muted">
                              {col.dataType}
                            </span>
                          )}
                          <code
                            className={`font-mono text-[10px] font-bold ${
                              isUsed ? 'text-[#B45309]' : 'text-brand-teal'
                            }`}
                          >
                            {col.variable}
                          </code>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-[0.03em] text-ink-muted">
                Fungsi Kalkulasi ({filteredHelpers.length})
              </div>
              <div className="mt-1.5 flex max-h-36 flex-col gap-1 overflow-y-auto pr-0.5">
                {filteredHelpers.map((fn) => (
                  <button
                    key={fn.label}
                    type="button"
                    onMouseEnter={() => setActiveHelper(fn)}
                    onClick={() => {
                      setActiveHelper(fn)
                      insertTokenAtCaret(fn.snippet)
                    }}
                    className="flex items-center justify-between rounded-[5px] border border-border-default bg-surface px-2 py-1 text-left font-mono text-[10.5px] text-ink-secondary hover:border-brand-teal hover:text-brand-teal cursor-pointer"
                  >
                    <span>{fn.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[6px] border border-border-default bg-surface p-2 text-[10.5px]">
              <div className="font-mono font-bold text-brand-deep">
                {activeHelper.syntax}
              </div>
              <div className="mt-0.5 text-ink-muted">
                {activeHelper.description}
              </div>
            </div>
          </aside>
        </div>

        {submitError && (
          <DangerBanner title="Gagal menyimpan metode scoring">
            {submitError}
          </DangerBanner>
        )}

        <div className="flex justify-end gap-2 border-t border-border-default pt-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={isSubmitting}
            loadingText="Menyimpan..."
          >
            {editing ? 'Simpan Perubahan' : 'Buat Metode'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
