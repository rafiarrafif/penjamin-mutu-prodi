'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import { ActionModal } from '@/components/shared/ActionModal'
import { UserSearchSelect, type UserOption } from '@/components/shared/UserSearchSelect'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useSessionAccountCache } from '@/features/accounts/account-cache'
import { useAssignMemberMutation } from '@/features/departments/use-departments'
import { ApiError } from '@/lib/api/errors'
import { useDerivedAccountDirectory } from '@/lib/directory/account-directory'

export interface AssignMemberModalProps {
  isOpen: boolean
  departmentId: string
  existingMemberIds?: string[]
  onClose: () => void
}

interface StagedMember {
  uuid: string
  fullname: string
  nip?: string | null
  email?: string | null
  start_date: string
}

export default function AssignMemberModal({
  isOpen,
  departmentId,
  existingMemberIds = [],
  onClose,
}: AssignMemberModalProps) {
  const { showToast } = useToast()
  const assignMemberMut = useAssignMemberMutation(departmentId)
  const cachedAccounts = useSessionAccountCache()
  const directoryAccounts = useDerivedAccountDirectory()
  const todayIso = new Date().toISOString().slice(0, 10)

  const [stagedList, setStagedList] = useState<StagedMember[]>([])
  const [defaultStartDate, setDefaultStartDate] = useState(todayIso)
  const [isApplying, setIsApplying] = useState(false)
  const [resolvedRemoteUsers, setResolvedRemoteUsers] = useState<UserOption[]>(
    [],
  )

  const userLookup = useMemo(() => {
    const map = new Map<string, UserOption>()
    for (const u of resolvedRemoteUsers) {
      map.set(u.uuid, u)
    }
    for (const acc of cachedAccounts) {
      map.set(acc.id, {
        uuid: acc.id,
        fullname: acc.fullname,
        nip: (acc as { nip?: string }).nip ?? null,
        email: acc.email,
        role: acc.role,
      })
    }
    for (const dir of directoryAccounts) {
      if (!map.has(dir.id)) {
        map.set(dir.id, {
          uuid: dir.id,
          fullname: dir.fullname,
          nip: (dir as { nip?: string }).nip ?? null,
          email: dir.email ?? null,
          role: dir.role ?? null,
        })
      }
    }
    return map
  }, [resolvedRemoteUsers, cachedAccounts, directoryAccounts])

  function handleSelectionChange(uuids: string[]) {
    setStagedList((prev) => {
      const prevMap = new Map(prev.map((item) => [item.uuid, item]))
      return uuids.map((uuid) => {
        const existing = prevMap.get(uuid)
        if (existing) return existing
        const user = userLookup.get(uuid)
        return {
          uuid,
          fullname: user?.fullname ?? uuid,
          nip: user?.nip ?? null,
          email: user?.email ?? null,
          start_date: defaultStartDate || todayIso,
        }
      })
    })
  }

  function handleRemoveStaged(uuid: string) {
    setStagedList((prev) => prev.filter((item) => item.uuid !== uuid))
  }

  function handleUpdateStagedDate(uuid: string, startDate: string) {
    setStagedList((prev) =>
      prev.map((item) =>
        item.uuid === uuid ? { ...item, start_date: startDate } : item,
      ),
    )
  }

  async function handleApply(e: FormEvent) {
    e.preventDefault()
    if (stagedList.length === 0 || isApplying) return

    setIsApplying(true)
    const failed: StagedMember[] = []
    let successCount = 0

    for (const item of stagedList) {
      try {
        await assignMemberMut.mutateAsync({
          account_id: item.uuid,
          ...(item.start_date ? { start_date: item.start_date } : {}),
        })
        successCount += 1
      } catch (err) {
        failed.push(item)
        if (err instanceof ApiError) {
          showToast({
            variant: 'error',
            title: `Gagal menambahkan ${item.fullname}`,
            description: err.description,
          })
        }
      }
    }

    setIsApplying(false)

    if (successCount > 0) {
      showToast({
        variant: 'success',
        title: `${successCount} dosen/anggota ditambahkan`,
        description:
          failed.length > 0
            ? `${failed.length} anggota gagal ditambahkan dan tetap ada di daftar antrean.`
            : 'Seluruh daftar dosen terpilih berhasil diterapkan ke departemen.',
      })
    }

    if (failed.length === 0) {
      setStagedList([])
      onClose()
    } else {
      setStagedList(failed)
    }
  }

  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isSubmitting={isApplying}
      onReset={() => {
        setStagedList([])
        setDefaultStartDate('')
      }}
      title="Tambah Dosen / Anggota Departemen"
      description="Cari dosen berdasarkan Nama atau NIP dari dropdown, tinjau daftar antrean, lalu klik Apply untuk menyimpan."
    >
      <form onSubmit={(e) => void handleApply(e)} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
          <UserSearchSelect
            multiple
            label="Cari Dosen (Nama, NIP, atau Email)"
            placeholder="Ketik nama atau NIP dosen yang belum terdaftar..."
            helperText="Hanya menampilkan akun Dosen (lecturer) yang belum terdaftar di departemen ini."
            allowedRoles={['lecturer']}
            excludeUuids={existingMemberIds}
            onResolvedUsers={setResolvedRemoteUsers}
            value={stagedList.map((s) => s.uuid)}
            onChange={handleSelectionChange}
            disabled={isApplying}
          />

          <FormField
            label="Tanggal Mulai Default"
            type="date"
            value={defaultStartDate}
            disabled={isApplying}
            onChange={(e) => setDefaultStartDate(e.target.value)}
          />
        </div>

        <div className="rounded-[8px] border border-[#DCE7EF] bg-surface-tinted p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.03em] text-brand-teal">
              <UserPlus className="h-3.5 w-3.5" />
              <span>Daftar Akan Ditambahkan ({stagedList.length})</span>
            </span>
            {stagedList.length > 0 && (
              <button
                type="button"
                disabled={isApplying}
                onClick={() => setStagedList([])}
                className="text-[11px] font-semibold text-danger-text hover:underline cursor-pointer"
              >
                Batalkan Semua
              </button>
            )}
          </div>

          {stagedList.length === 0 ? (
            <div className="mt-2 rounded-[6px] border border-dashed border-[#C7E3F0] bg-surface px-3 py-4 text-center text-[12px] text-ink-muted">
              Belum ada dosen dipilih. Gunakan pencarian Nama / NIP di atas
              untuk menambahkan ke daftar ini.
            </div>
          ) : (
            <div className="mt-2 flex max-h-52 flex-col gap-2 overflow-y-auto pr-0.5">
              {stagedList.map((item) => (
                <div
                  key={item.uuid}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#C7E3F0] bg-surface px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-bold text-ink-primary">
                      {item.fullname}
                    </div>
                    <div className="truncate text-[11px] text-ink-muted">
                      {item.nip ? `NIP: ${item.nip}` : item.email || item.uuid}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      aria-label={`Tanggal mulai untuk ${item.fullname}`}
                      value={item.start_date}
                      disabled={isApplying}
                      onChange={(e) =>
                        handleUpdateStagedDate(item.uuid, e.target.value)
                      }
                      className="h-[32px] rounded-[5px] border border-border-default bg-surface px-2 text-[11.5px] text-ink-primary"
                    />
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => handleRemoveStaged(item.uuid)}
                      aria-label={`Batalkan ${item.fullname}`}
                      className="rounded p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger-text cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border-default pt-3">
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
            disabled={stagedList.length === 0}
            isLoading={isApplying}
            loadingText="Menerapkan..."
          >
            Apply ({stagedList.length} Dosen)
          </Button>
        </div>
      </form>
    </ActionModal>
  )
}
