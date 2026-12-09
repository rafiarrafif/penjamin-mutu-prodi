'use client'

import { useEffect, useState } from 'react'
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
  inferFrequencyMonths,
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
  const isSubmitting = createMut.isPending || editMut.isPending
  const [autoEndDate, setAutoEndDate] = useState(true)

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
  const matchedFreq = frequencies.find((f) => f.code === watchedFreqCode)
  const durationMonths = inferFrequencyMonths(
    watchedFreqCode || '',
    matchedFreq?.label,
  )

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
      const res = editing
        ? await editMut.mutateAsync({
            period_id: editing.id,
            frequency_code: values.frequency_code,
            label: values.label,
            year: values.year,
            month: monthVal,
            semester: semesterVal,
            start_date: values.start_date,
            end_date: values.end_date,
          })
        : await createMut.mutateAsync({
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
