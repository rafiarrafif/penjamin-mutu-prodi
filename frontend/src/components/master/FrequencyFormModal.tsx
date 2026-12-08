'use client'

import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useCreateFrequencyMutation,
  useEditFrequencyMutation,
} from '@/features/documents/use-documents'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import { FREQUENCY_PRESETS } from '@/lib/documents/frequency-presets'
import {
  CreateFrequencyFormSchema,
  EditFrequencyFormSchema,
  type Frequency,
} from '@/lib/api/schemas/document'

interface FrequencyFormValues {
  code: string
  label: string
}

export interface FrequencyFormModalProps {
  isOpen: boolean
  editing: Frequency | null
  onClose: () => void
}

export default function FrequencyFormModal({
  isOpen,
  editing,
  onClose,
}: FrequencyFormModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateFrequencyMutation()
  const editMut = useEditFrequencyMutation()
  const isSubmitting = createMut.isPending || editMut.isPending

  const form = useForm<FrequencyFormValues>({
    resolver: zodResolver(
      editing ? EditFrequencyFormSchema : CreateFrequencyFormSchema,
    ) as never,
    defaultValues: { code: '', label: '' },
  })

  useEffect(() => {
    if (!isOpen) return
    if (editing) {
      form.reset({ code: editing.code, label: editing.label })
    } else {
      form.reset({ code: '', label: '' })
    }
  }, [isOpen, editing, form])

  async function onSubmit(values: FrequencyFormValues) {
    try {
      const res = editing
        ? await editMut.mutateAsync({
            code: editing.code,
            label: values.label,
          })
        : await createMut.mutateAsync({
            code: values.code,
            label: values.label,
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
          form.setError(k as keyof FrequencyFormValues, { message: msg })
        }
        if (err.status === 409) {
          form.setError('code', {
            message:
              err.description || 'Kode frekuensi sudah terdaftar di sistem.',
          })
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
      title={editing ? 'Edit Frekuensi' : 'Tambah Frekuensi'}
      description={
        editing
          ? `Mengubah label untuk kode ${editing.code}`
          : 'Buat kode dan label frekuensi pelaporan baru.'
      }
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        {!editing && (
          <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-2.5">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.03em] text-brand-teal">
              Template Frekuensi Cepat
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {FREQUENCY_PRESETS.map((preset) => (
                <button
                  key={preset.code}
                  type="button"
                  title={preset.description}
                  onClick={() => {
                    form.setValue('code', preset.code, { shouldValidate: true })
                    form.setValue('label', preset.label, {
                      shouldValidate: true,
                    })
                  }}
                  className="rounded-[5px] border border-[#C7E3F0] bg-surface px-2.5 py-1 text-[11px] font-semibold text-brand-deep hover:border-brand-teal hover:bg-[#E7F4FA] cursor-pointer"
                >
                  {preset.label} ({preset.code})
                </button>
              ))}
            </div>
          </div>
        )}

        <FormField
          label="Kode Frekuensi"
          required
          disabled={Boolean(editing)}
          placeholder="Contoh: semester, annual, monthly"
          helperText="Hanya huruf, angka, garis bawah (_), dan tanda hubung (-)."
          error={form.formState.errors.code?.message}
          {...form.register('code')}
        />
        <FormField
          label="Label Frekuensi"
          required
          placeholder="Contoh: Per Semester"
          error={form.formState.errors.label?.message}
          {...form.register('label')}
        />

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
            {editing ? 'Simpan perubahan' : 'Simpan frekuensi'}
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
