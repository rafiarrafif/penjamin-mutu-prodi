'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useAssignPicMutation } from '@/features/departments/use-departments'
import { useRequirementsQuery } from '@/features/documents/use-documents'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  AssignPicFormSchema,
  type AssignPicFormValues,
} from '@/lib/api/schemas/department'

export interface AssignPicModalProps {
  isOpen: boolean
  departmentId: string
  onClose: () => void
}

export default function AssignPicModal({
  isOpen,
  departmentId,
  onClose,
}: AssignPicModalProps) {
  const { showToast } = useToast()
  const requirementsQuery = useRequirementsQuery()
  const assignPicMut = useAssignPicMutation(departmentId)

  const form = useForm<AssignPicFormValues>({
    resolver: zodResolver(AssignPicFormSchema),
    defaultValues: { data_requirement_id: '' },
  })

  async function onSubmit(values: AssignPicFormValues) {
    try {
      const res = await assignPicMut.mutateAsync(values.data_requirement_id)
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(mapFieldErrors(err))) {
          form.setError(k as keyof AssignPicFormValues, { message: msg })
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
      isSubmitting={assignPicMut.isPending}
      onReset={() => form.reset()}
      title="Tetapkan PIC Baru"
      description="Petakan kebutuhan data yang ditanggung departemen ini."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <SelectField
          label="Kebutuhan Data"
          required
          placeholder="— Pilih kebutuhan data —"
          error={form.formState.errors.data_requirement_id?.message}
          options={(requirementsQuery.data ?? []).map((r) => ({
            value: r.id,
            label: `${r.name} (${r.frequencyCode})`,
          }))}
          {...form.register('data_requirement_id')}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={assignPicMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={assignPicMut.isPending}
            loadingText="Menugaskan..."
          >
            Tetapkan PIC
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
