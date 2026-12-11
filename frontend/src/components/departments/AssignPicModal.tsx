'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Check, Search, Trash2 } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useAssignPicMutation } from '@/features/departments/use-departments'
import { useRequirementsQuery } from '@/features/documents/use-documents'
import { ApiError } from '@/lib/api/errors'

export interface AssignPicModalProps {
  isOpen: boolean
  departmentId: string
  existingRequirementIds?: string[]
  onClose: () => void
}

export default function AssignPicModal({
  isOpen,
  departmentId,
  existingRequirementIds = [],
  onClose,
}: AssignPicModalProps) {
  const { showToast } = useToast()
  const requirementsQuery = useRequirementsQuery()
  const assignPicMut = useAssignPicMutation(departmentId)

  const todayIso = new Date().toISOString().slice(0, 10)
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [startDate, setStartDate] = useState(todayIso)
  const [isApplying, setIsApplying] = useState(false)

  const existingSet = useMemo(
    () => new Set(existingRequirementIds),
    [existingRequirementIds],
  )

  const requirements = useMemo(
    () =>
      (requirementsQuery.data ?? []).filter((r) => !existingSet.has(r.id)),
    [requirementsQuery.data, existingSet],
  )

  const filteredRequirements = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return requirements
    return requirements.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.frequencyCode.toLowerCase().includes(q),
    )
  }, [requirements, search])

  const reqLookup = useMemo(
    () => new Map(requirements.map((r) => [r.id, r])),
    [requirements],
  )

  function toggleRequirement(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (selectedIds.length === 0 || isApplying) return

    setIsApplying(true)
    const failed: string[] = []
    let successCount = 0

    for (const reqId of selectedIds) {
      try {
        await assignPicMut.mutateAsync({
          data_requirement_id: reqId,
          start_date: startDate || todayIso,
        })
        successCount += 1
      } catch (err) {
        failed.push(reqId)
        if (err instanceof ApiError) {
          showToast({
            variant: 'error',
            title: `Gagal menetapkan ${reqLookup.get(reqId)?.name ?? reqId}`,
            description: err.description,
          })
        }
      }
    }

    setIsApplying(false)

    if (successCount > 0) {
      showToast({
        variant: 'success',
        title: `${successCount} PIC kebutuhan data ditetapkan`,
        description:
          failed.length > 0
            ? `${failed.length} kebutuhan data gagal ditetapkan.`
            : 'Seluruh PIC kebutuhan data terpilih berhasil disimpan.',
      })
    }

    if (failed.length === 0) {
      setSelectedIds([])
      onClose()
    } else {
      setSelectedIds(failed)
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isApplying}
      onReset={() => {
        setSelectedIds([])
        setSearch('')
        setStartDate(todayIso)
      }}
      title="Tetapkan PIC Baru (Multi-Pilih)"
      description="Pilih satu atau lebih kebutuhan data yang ditanggung departemen ini, lalu klik Apply."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pic-search-input"
              className="text-[12.5px] font-semibold text-ink-primary"
            >
              Cari Kebutuhan Data
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                id="pic-search-input"
                type="text"
                value={search}
                disabled={isApplying}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama kebutuhan data..."
                className="w-full rounded-[6px] border border-border-default bg-surface py-2 pl-8 pr-3 text-[13px] text-ink-primary outline-none focus:border-brand-teal"
              />
            </div>
          </div>

          <FormField
            label="Tanggal Mulai (Opsional)"
            type="date"
            value={startDate}
            disabled={isApplying}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="max-h-48 overflow-y-auto rounded-[8px] border border-border-default bg-surface p-1.5">
          {filteredRequirements.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12px] text-ink-muted">
              Tidak ada kebutuhan data tersedia.
            </div>
          ) : (
            filteredRequirements.map((req) => {
              const checked = selectedIds.includes(req.id)
              return (
                <button
                  key={req.id}
                  type="button"
                  disabled={isApplying}
                  onClick={() => toggleRequirement(req.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-3 py-2 text-left text-[12.5px] cursor-pointer transition-colors ${
                    checked
                      ? 'bg-surface-tinted font-semibold text-brand-teal'
                      : 'text-ink-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate">{req.name}</div>
                    <div className="text-[10.5px] text-ink-muted">
                      Frekuensi: {req.frequencyCode}
                    </div>
                  </div>
                  {checked && <Check className="h-4 w-4 shrink-0 text-brand-teal" />}
                </button>
              )
            })
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.03em] text-brand-teal">
              <span>Daftar PIC Terpilih ({selectedIds.length})</span>
              <button
                type="button"
                disabled={isApplying}
                onClick={() => setSelectedIds([])}
                className="text-danger-text hover:underline cursor-pointer"
              >
                Batalkan Semua
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedIds.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C7E3F0] bg-surface px-2.5 py-1 text-[11.5px] font-medium text-ink-primary"
                >
                  <span>{reqLookup.get(id)?.name ?? id}</span>
                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => toggleRequirement(id)}
                    aria-label={`Hapus ${reqLookup.get(id)?.name ?? id}`}
                    className="rounded-full p-0.5 text-ink-muted hover:text-danger-text cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-1 flex justify-end gap-2 border-t border-border-default pt-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isApplying}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="action"
            disabled={selectedIds.length === 0}
            isLoading={isApplying}
            loadingText="Menetapkan..."
          >
            Apply ({selectedIds.length} PIC)
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
