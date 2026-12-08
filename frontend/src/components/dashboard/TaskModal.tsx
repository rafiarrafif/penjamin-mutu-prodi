'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { ActionModal } from '@/components/shared/ActionModal'
import { UserSearchSelect } from '@/components/shared/UserSearchSelect'
import { Button } from '@/components/ui/button'
import { FormField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useCreateTaskMutation } from '@/features/tasks/use-tasks'

const CreateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Judul tugas minimal 3 karakter.')
    .max(200, 'Judul tugas maksimal 200 karakter.'),
  dueDate: z.string().optional(),
  assigneeUuid: z.string().optional(),
  notes: z.string().max(500, 'Catatan maksimal 500 karakter.').optional(),
})

type CreateTaskValues = z.infer<typeof CreateTaskSchema>

export interface TaskModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function TaskModal({ isOpen, onClose }: TaskModalProps) {
  const { showToast } = useToast()
  const createMut = useCreateTaskMutation()

  const form = useForm<CreateTaskValues>({
    resolver: zodResolver(CreateTaskSchema),
    defaultValues: {
      title: '',
      dueDate: '',
      assigneeUuid: '',
      notes: '',
    },
  })

  async function onSubmit(values: CreateTaskValues) {
    try {
      await createMut.mutateAsync({
        title: values.title,
        dueDate: values.dueDate || undefined,
        assigneeUuid: values.assigneeUuid || undefined,
        notes: values.notes || undefined,
      })
      showToast({
        variant: 'success',
        title: 'Task ditambahkan',
        description: `"${values.title}" masuk ke daftar tugas Anda.`,
      })
      onClose()
    } catch {
      showToast({
        variant: 'error',
        title: 'Gagal menyimpan task',
        description: 'Silakan coba lagi.',
      })
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      isSubmitting={createMut.isPending}
      onReset={() => form.reset()}
      title="Tambah Task Baru"
      description="Catat tugas pemenuhan mutu atau delegasikan ke pegawai terkait."
    >
      <form
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        className="flex flex-col gap-3.5"
      >
        <FormField
          label="Judul Task"
          required
          placeholder="Contoh: Finalisasi borang kriteria 4"
          error={form.formState.errors.title?.message}
          {...form.register('title')}
        />

        <FormField
          label="Tenggat Waktu (Opsional)"
          type="date"
          error={form.formState.errors.dueDate?.message}
          {...form.register('dueDate')}
        />

        <Controller
          control={form.control}
          name="assigneeUuid"
          render={({ field }) => (
            <UserSearchSelect
              label="Delegasikan ke Pegawai (Opsional)"
              placeholder="Cari nama atau NIP pegawai..."
              helperText="Menampilkan Nama/NIP di UI, menyimpan UUID pegawai."
              value={field.value ?? ''}
              onChange={field.onChange}
              error={form.formState.errors.assigneeUuid?.message}
            />
          )}
        />

        <TextareaField
          label="Catatan (Opsional)"
          rows={3}
          placeholder="Detail atau referensi dokumen..."
          error={form.formState.errors.notes?.message}
          {...form.register('notes')}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={createMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            isLoading={createMut.isPending}
            loadingText="Menyimpan..."
          >
            Simpan Task
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
