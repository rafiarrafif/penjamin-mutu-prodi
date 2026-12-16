'use client'

import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCreatePeriodMutation,
  useEditPeriodMutation,
  useFrequenciesQuery,
} from '@/features/documents/use-documents'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  computePeriodEndDate,
  generatePeriodSeries,
  inferFrequencyMonths,
  inferSemesterFromMonth,
} from '@/lib/documents/frequency-presets'
import {
  PeriodFormSchema,
  type Period,
  type PeriodFormValues,
} from '@/lib/api/schemas/document'

type PeriodFormInput = z.input<typeof PeriodFormSchema>

function toDateInputValue(iso: string | undefined): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

export interface PeriodFormModalProps {
  isOpen: boolean
  editing: Period | null
  onClose: () => void
}

export default function PeriodFormModal({
  isOpen,
  editing,
  onClose,
}: PeriodFormModalProps) {
  const { showToast } = useToast()
  const freqQuery = useFrequenciesQuery()
  const createMut = useCreatePeriodMutation()
  const editMut = useEditPeriodMutation()

  const frequencies = freqQuery.data ?? []
  const currentYear = new Date().getFullYear()
  const [autoEndDate, setAutoEndDate] = useState(true)
  const [autoGenerateSeries, setAutoGenerateSeries] = useState(true)
  const [untilYear, setUntilYear] = useState(currentYear)
  const [isBatchCreating, setIsBatchCreating] = useState(false)
  const isSubmitting =
    createMut.isPending || editMut.isPending || isBatchCreating

  const form = useForm<PeriodFormInput, unknown, PeriodFormValues>({
    resolver: zodResolver(PeriodFormSchema),
    defaultValues: {
      frequency_code: '',
      label: '',
      year: new Date().getFullYear(),
      month: '',
      semester: '',
      start_date: '',
      end_date: '',
    },
  })

  const watchedFreqCode = form.watch('frequency_code')
  const watchedStartDate = form.watch('start_date')
  const watchedLabel = form.watch('label')
  const watchedMonth = form.watch('month')
  const watchedSemester = form.watch('semester')
  const matchedFreq = frequencies.find((f) => f.code === watchedFreqCode)
  const durationMonths = inferFrequencyMonths(
    watchedFreqCode || '',
    matchedFreq?.label,
  )

  const generatedSeries = useMemo(() => {
    if (editing || !autoGenerateSeries || !durationMonths || !watchedStartDate) {
      return []
    }
    return generatePeriodSeries({
      startDateIso: watchedStartDate,
      durationMonths,
      untilYear,
      baseLabel: watchedLabel,
      initialMonth: typeof watchedMonth === 'number' ? watchedMonth : null,
      initialSemester:
        watchedSemester === '1' ? 1 : watchedSemester === '2' ? 2 : null,
    })
  }, [
    editing,
    autoGenerateSeries,
    durationMonths,
    watchedStartDate,
    untilYear,
    watchedLabel,
    watchedMonth,
    watchedSemester,
  ])

  useEffect(() => {
    if (!isOpen || !autoEndDate || !watchedStartDate || !durationMonths) return
    const computed = computePeriodEndDate(watchedStartDate, durationMonths)
    if (computed) {
      form.setValue('end_date', computed, {
        shouldDirty: true,
        shouldValidate: true,
      })
    }
  }, [isOpen, autoEndDate, watchedStartDate, durationMonths, form])

  useEffect(() => {
    if (!isOpen || editing || !watchedStartDate) return
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(watchedStartDate.trim())
    if (!m) return
    const y = Number(m[1])
    const monthNum = Number(m[2])
    form.setValue('year', y, { shouldDirty: true })
    if (durationMonths === 1) {
      form.setValue('month', monthNum, { shouldDirty: true })
    }
    if (durationMonths === 6) {
      form.setValue('semester', String(inferSemesterFromMonth(monthNum)) as '1' | '2', {
        shouldDirty: true,
      })
    }
  }, [isOpen, editing, watchedStartDate, durationMonths, form])

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      form.reset({
        frequency_code: editing.frequencyCode,
        label: editing.label,
        year: editing.year,
        month: editing.month ?? '',
        semester:
          editing.semester === 1 ? '1' : editing.semester === 2 ? '2' : '',
        start_date: toDateInputValue(editing.startDate),
        end_date: toDateInputValue(editing.endDate),
      })
    } else {
      form.reset({
        frequency_code: frequencies[0]?.code ?? '',
        label: '',
        year: new Date().getFullYear(),
        month: '',
        semester: '',
        start_date: '',
        end_date: '',
      })
    }
  }, [isOpen, editing, form, frequencies])

  async function onSubmit(values: PeriodFormValues) {
    const monthVal = typeof values.month === 'number' ? values.month : null
    const semesterVal =
      values.semester === '1' ? 1 : values.semester === '2' ? 2 : null

    try {
      if (editing) {
        const res = await editMut.mutateAsync({
          period_id: editing.id,
          frequency_code: values.frequency_code,
          label: values.label,
          year: values.year,
          month: monthVal,
          semester: semesterVal,
          start_date: values.start_date,
          end_date: values.end_date,
        })
        showToast({
          variant: 'success',
          title: res.message.title,
          description: res.message.description,
        })
        onClose()
        return
      }

      if (autoGenerateSeries && generatedSeries.length > 1) {
        setIsBatchCreating(true)
        let ok = 0
        let fail = 0
        for (const item of generatedSeries) {
          try {
            await createMut.mutateAsync({
              frequency_code: values.frequency_code,
              label: item.label,
              year: item.year,
              ...(item.month !== null ? { month: item.month } : {}),
              ...(item.semester !== null ? { semester: item.semester } : {}),
              start_date: item.start_date,
              end_date: item.end_date,
            })
            ok += 1
          } catch {
            fail += 1
          }
        }
        setIsBatchCreating(false)
        showToast({
          variant: fail > 0 && ok === 0 ? 'error' : 'success',
          title: `${ok} periode pelaporan berhasil dibuat`,
          description:
            fail > 0
              ? `${fail} periode dilewati (kemungkinan sudah terdaftar).`
              : `Periode otomatis dibuat hingga tahun ${untilYear}.`,
        })
        if (ok > 0) onClose()
        return
      }

      const res = await createMut.mutateAsync({
        frequency_code: values.frequency_code,
        label: values.label,
        year: values.year,
        ...(monthVal !== null ? { month: monthVal } : {}),
        ...(semesterVal !== null ? { semester: semesterVal } : {}),
        start_date: values.start_date,
        end_date: values.end_date,
      })

      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      setIsBatchCreating(false)
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof PeriodFormInput, { message: msg })
        }
        showToast({
          variant: 'error',
          title: err.title,
          description: err.description,
        })
      }
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      isSubmitting={isSubmitting}
      onReset={() => form.reset()}
      title={editing ? 'Edit Periode Pelaporan' : 'Tambah Periode Pelaporan'}
      description={
        editing
          ? `Mengubah periode: ${editing.label}`
          : 'Atur rentang tanggal dan frekuensi periode pelaporan mutu.'
      }
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <SelectField
          label="Frekuensi"
          required
          placeholder="— Pilih frekuensi —"
          options={frequencies.map((f) => ({
            value: f.code,
            label: `${f.label} (${f.code})`,
          }))}
          error={form.formState.errors.frequency_code?.message}
          {...form.register('frequency_code')}
        />

        <FormField
          label="Label Periode"
          required
          placeholder="Contoh: Semester Ganjil 2026/2027"
          error={form.formState.errors.label?.message}
          {...form.register('label')}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField
            label="Tahun"
            required
            type="number"
            helperText="Otomatis dari Tanggal Mulai, bisa diubah"
            error={form.formState.errors.year?.message}
            {...form.register('year')}
          />
          <FormField
            label="Bulan (Opsional)"
            type="number"
            min={1}
            max={12}
            placeholder="1-12"
            error={form.formState.errors.month?.message}
            {...form.register('month')}
          />
          <SelectField
            label="Semester"
            placeholder="—"
            helperText="Ganjil: Jul–Des, Genap: Jan–Jun"
            options={[
              { value: '1', label: 'Semester 1 (Ganjil)' },
              { value: '2', label: 'Semester 2 (Genap)' },
            ]}
            error={form.formState.errors.semester?.message}
            {...form.register('semester')}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField
            label="Tanggal Mulai"
            required
            type="date"
            error={form.formState.errors.start_date?.message}
            {...form.register('start_date')}
          />
          <FormField
            label="Tanggal Selesai"
            required
            type="date"
            helperText={
              durationMonths && autoEndDate
                ? `Otomatis +${durationMonths} bulan dari tanggal mulai.`
                : undefined
            }
            error={form.formState.errors.end_date?.message}
            {...form.register('end_date', {
              onChange: () => setAutoEndDate(false),
            })}
          />
        </div>

        {!editing && durationMonths && (
          <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted px-3.5 py-3 text-[12px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-ink-primary">
                <input
                  type="checkbox"
                  checked={autoGenerateSeries}
                  onChange={(e) => setAutoGenerateSeries(e.target.checked)}
                  className="h-3.5 w-3.5 accent-brand-deep"
                />
                <span>
                  Buat otomatis periode berikutnya ({matchedFreq?.label ?? watchedFreqCode})
                </span>
              </label>

              {autoGenerateSeries && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11.5px] text-ink-secondary">
                    Sampai tahun:
                  </span>
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={untilYear}
                    onChange={(e) =>
                      setUntilYear(Number(e.target.value) || currentYear)
                    }
                    className="h-[30px] w-[82px] rounded-[5px] border border-border-default bg-surface px-2 text-[12px] font-semibold text-ink-primary tabular-nums outline-none focus:border-brand-teal"
                  />
                </div>
              )}
            </div>

            {autoGenerateSeries && generatedSeries.length > 0 && (
              <div className="mt-2 border-t border-[#DCE7EF] pt-2 text-[11px] text-ink-secondary">
                <div className="font-semibold text-brand-deep">
                  {generatedSeries.length} periode akan dibuat:
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {generatedSeries.slice(0, 8).map((item, idx) => (
                    <span
                      key={`${item.start_date}-${idx}`}
                      className="rounded-[4px] border border-border-default bg-surface px-2 py-0.5 text-[10.5px]"
                    >
                      {item.label} ({item.start_date} s.d. {item.end_date})
                    </span>
                  ))}
                  {generatedSeries.length > 8 && (
                    <span className="px-1 py-0.5 text-[10.5px] text-ink-muted">
                      +{generatedSeries.length - 8} periode lainnya
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {durationMonths && (
          <label className="flex items-center gap-2 text-[11.5px] text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={autoEndDate}
              onChange={(e) => setAutoEndDate(e.target.checked)}
              className="h-3.5 w-3.5 accent-brand-deep"
            />
            <span>
              Hitung tanggal selesai otomatis ({durationMonths} bulan sesuai
              template frekuensi)
            </span>
          </label>
        )}

        <div className="mt-2 flex justify-end gap-2">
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
            {editing ? 'Simpan perubahan' : 'Simpan periode'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
