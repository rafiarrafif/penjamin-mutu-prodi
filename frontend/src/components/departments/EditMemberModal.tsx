'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useAssignMemberMutation,
  useUnassignMemberMutation,
} from '@/features/departments/use-departments'
import { ApiError } from '@/lib/api/errors'
import type { DepartmentMember } from '@/lib/api/schemas/department'

export interface EditMemberModalProps {
  isOpen: boolean
  departmentId: string
  member: DepartmentMember | null
  onClose: () => void
}

export default function EditMemberModal({
  isOpen,
  departmentId,
  member,
  onClose,
}: EditMemberModalProps) {
  const { showToast } = useToast()
  const assignMut = useAssignMemberMutation(departmentId)
  const unassignMut = useUnassignMemberMutation(departmentId)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    if (!isOpen || !member) return
    setStartDate(member.start_date.slice(0, 10))
    setEndDate(member.end_date ? member.end_date.slice(0, 10) : '')
  }, [isOpen, member])

  const isSubmitting = assignMut.isPending || unassignMut.isPending

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!member) return

    try {
      const origStart = member.start_date.slice(0, 10)
      const origEnd = member.end_date ? member.end_date.slice(0, 10) : ''

      if (endDate && endDate !== origEnd) {
        const res = await unassignMut.mutateAsync({
          account_id: member.account_id,
          end_date: endDate,
        })
        showToast({
          variant: 'success',
          title: res.message.title || 'Keanggotaan diperbarui',
          description: res.message.description,
        })
      } else if (startDate && startDate !== origStart) {
        if (!member.end_date) {
          await unassignMut.mutateAsync({ account_id: member.account_id })
        }
        const res = await assignMut.mutateAsync({
          account_id: member.account_id,
          start_date: startDate,
        })
        showToast({
          variant: 'success',
          title: res.message.title || 'Tanggal mulai diperbarui',
          description: res.message.description,
        })
      } else if (!endDate && member.end_date) {
        const res = await assignMut.mutateAsync({
          account_id: member.account_id,
          ...(startDate ? { start_date: startDate } : {}),
        })
        showToast({
          variant: 'success',
          title: res.message.title || 'Keanggotaan diaktifkan kembali',
          description: res.message.description,
        })
      }
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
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
      title="Edit Keanggotaan Dosen"
      description={
        member ? `${member.fullname} (${member.email})` : undefined
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
        <FormField
          label="Tanggal Mulai"
          type="date"
          required
          value={startDate}
          disabled={isSubmitting}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <FormField
          label="Tanggal Berakhir (Opsional)"
          type="date"
          value={endDate}
          disabled={isSubmitting}
          helperText="Isi untuk menetapkan tanggal berakhir keanggotaan, atau kosongkan untuk mengaktifkan kembali."
          onChange={(e) => setEndDate(e.target.value)}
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
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
