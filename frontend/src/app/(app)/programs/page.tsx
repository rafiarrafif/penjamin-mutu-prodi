'use client'

import { useState } from 'react'
import { Upload } from 'lucide-react'
import { BulkImportModal } from '@/components/shared/BulkImportModal'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  useAssignProgramMembersMutation,
  useCreateProgramMutation,
  useDeleteProgramMutation,
  useDeletedProgramsQuery,
  useProgramDetailQuery,
  useProgramMembersQuery,
  useProgramsQuery,
  usePurgeProgramMutation,
  useRemoveProgramMemberMutation,
  useUpdateProgramMutation,
} from '@/features/programs/use-programs'
import { canCrudPrograms, canManageProgramMembers } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ProgramFormSchema } from '@/lib/api/schemas/program'
import { formatApiError } from '@/lib/api/errors'

export default function ProgramsPage() {
  const { role } = useSession()
  const canEdit = canCrudPrograms(role)
  const canMembers = canManageProgramMembers(role)

  const programsQuery = useProgramsQuery()
  const deletedProgramsQuery = useDeletedProgramsQuery()
  const [bulkProgramsOpen, setBulkProgramsOpen] = useState(false)
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [progSearch, setProgSearch] = useState('')
  const [progLevelFilter, setProgLevelFilter] = useState('')
  const activeProgramId =
    selectedProgramId || programsQuery.data?.[0]?.id || ''

  const programDetailQuery = useProgramDetailQuery(activeProgramId || undefined)
  const membersQuery = useProgramMembersQuery(activeProgramId || undefined)

  const createMutation = useCreateProgramMutation()
  const updateMutation = useUpdateProgramMutation()
  const deleteMutation = useDeleteProgramMutation()
  const purgeMutation = usePurgeProgramMutation()
  const assignMembersMutation = useAssignProgramMembersMutation()
  const removeMemberMutation = useRemoveProgramMemberMutation()

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [level, setLevel] = useState<'S1' | 'D3' | 'D4' | 'S2' | 'FAKULTAS'>('S1')
  const [kind, setKind] = useState<'PRODI' | 'FAKULTAS'>('PRODI')
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [memberAccountId, setMemberAccountId] = useState('')
  const [memberEmail, setMemberEmail] = useState('')
  const [memberFullname, setMemberFullname] = useState('')
  const [bulkCsvText, setBulkCsvText] = useState('')

  const programs = programsQuery.data ?? []
  const filteredPrograms = programs.filter((p) => {
    if (progLevelFilter && p.level.toUpperCase() !== progLevelFilter) return false
    const q = progSearch.trim().toLowerCase()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      (p.code || '').toLowerCase().includes(q) ||
      (p.sortname || '').toLowerCase().includes(q)
    )
  })
  const members = membersQuery.data ?? []

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setNotice(null)
    const parsed = ProgramFormSchema.safeParse({
      code,
      name,
      level,
      kind,
      is_active: true,
    })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Input prodi tidak valid')
      return
    }
    try {
      const created = await createMutation.mutateAsync(parsed.data)
      setCode('')
      setName('')
      if (created?.id) setSelectedProgramId(created.id)
      setNotice(`Program studi ${parsed.data.code} berhasil ditambahkan.`)
    } catch (err) {
      setFormError(formatApiError(err))
    }
  }

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeProgramId) return
    setFormError(null)
    setNotice(null)
    try {
      await assignMembersMutation.mutateAsync({
        program_id: activeProgramId,
        account_id: memberAccountId.trim() || memberEmail.trim(),
        email: memberEmail.trim() || undefined,
        fullname: memberFullname.trim() || undefined,
      })
      setMemberAccountId('')
      setMemberEmail('')
      setMemberFullname('')
      setNotice('Anggota program studi ditambahkan.')
    } catch (err) {
      setFormError(formatApiError(err))
    }
  }

  const handleBulkCsv = async () => {
    setFormError(null)
    setNotice(null)
    const lines = bulkCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) return

    const membersPayload = lines
      .filter((l, idx) => !(idx === 0 && l.toLowerCase().includes('email')))
      .map((line) => {
        const [email, programCode, fullname] = line.split(',').map((c) => c.trim())
        return {
          email,
          account_id: email,
          program_code: programCode,
          program_id: programCode ? undefined : activeProgramId,
          fullname,
        }
      })
      .filter((m) => m.email)

    try {
      const res = await assignMembersMutation.mutateAsync({
        members: membersPayload,
      })
      setBulkCsvText('')
      setNotice(`${res.length} keanggotaan prodi berhasil diimpor.`)
    } catch (err) {
      setFormError(formatApiError(err))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E252B]">
            Master Program Studi & Keanggotaan
          </h1>
          <p className="text-[13px] text-ink-muted">
            Kelola daftar prodi/fakultas, keanggotaan dosen PIC/Kaprodi, serta matriks kewajiban data per prodi.
          </p>
        </div>
        {canEdit && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setBulkProgramsOpen(true)}
          >
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            Impor Bulk Prodi
          </Button>
        )}
      </div>

      {formError && (
        <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {formError}
        </div>
      )}
      {notice && (
        <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">
          {notice}
        </div>
      )}

      {programDetailQuery.data && (
        <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] px-4 py-2.5 text-[12px] text-ink-secondary">
          <span className="font-bold text-ink-primary">
            Detail Prodi Aktif:
          </span>
          <span className="font-mono font-semibold text-brand-teal">
            {programDetailQuery.data.sortname ||
              programDetailQuery.data.code ||
              programDetailQuery.data.slug}
          </span>
          <span>{programDetailQuery.data.name}</span>
          <Badge variant="outline" className="text-[10.5px]">
            Jenjang {programDetailQuery.data.level}
          </Badge>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Daftar Program Studi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canEdit && (
              <form onSubmit={handleCreateProgram} className="space-y-3 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3.5">
                <div className="text-[12px] font-semibold text-[#1E252B]">
                  Tambah Program Studi
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <Label htmlFor="prog-code" className="text-[11px]">Kode</Label>
                    <Input
                      id="prog-code"
                      placeholder="SD-S1"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="prog-level" className="text-[11px]">Jenjang</Label>
                    <SearchableSelect
                      id="prog-level"
                      value={level}
                      onChange={(e) =>
                        setLevel(
                          e.target.value as 'S1' | 'D3' | 'D4' | 'S2' | 'FAKULTAS',
                        )
                      }
                      options={[
                        { value: 'S1', label: 'S1' },
                        { value: 'D4', label: 'D4' },
                        { value: 'D3', label: 'D3 (Provisional S1)' },
                        { value: 'FAKULTAS', label: 'FAKULTAS' },
                      ]}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2">
                    <Label htmlFor="prog-name" className="text-[11px]">Nama Program Studi</Label>
                    <Input
                      id="prog-name"
                      placeholder="S1 Sains Data"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="prog-kind" className="text-[11px]">Scope</Label>
                    <SearchableSelect
                      id="prog-kind"
                      value={kind}
                      onChange={(e) =>
                        setKind(e.target.value as 'PRODI' | 'FAKULTAS')
                      }
                      options={[
                        { value: 'PRODI', label: 'PRODI' },
                        { value: 'FAKULTAS', label: 'FAKULTAS' },
                      ]}
                    />
                  </div>
                </div>
                <Button type="submit" size="sm" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Tambah Prodi'}
                </Button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                aria-label="Cari Program Studi"
                placeholder="Cari kode atau nama prodi..."
                value={progSearch}
                onChange={(e) => setProgSearch(e.target.value)}
                className="h-[38px] flex-1 rounded-[6px] border border-border-default bg-surface px-3 text-[12.5px] outline-none focus:border-brand-teal"
              />
              <div className="w-36">
                <SearchableSelect
                  aria-label="Filter Jenjang Prodi"
                  placeholder="Semua Jenjang"
                  value={progLevelFilter}
                  onChange={(e) => setProgLevelFilter(e.target.value)}
                  options={[
                    { value: 'S1', label: 'S1' },
                    { value: 'D4', label: 'D4' },
                    { value: 'D3', label: 'D3' },
                    { value: 'S2', label: 'S2' },
                    { value: 'FAKULTAS', label: 'FAKULTAS' },
                  ]}
                />
              </div>
            </div>

            <div className="divide-y divide-[#E8EEF3] rounded-[8px] border border-[#E8EEF3]">
              {filteredPrograms.map((p) => {
                const selected = p.id === activeProgramId
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                      selected
                        ? 'border-l-4 border-l-brand-teal bg-[#EAF5FB]'
                        : 'bg-white hover:bg-[#FAFDFE]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProgramId(p.id)}
                      className="flex flex-1 flex-col text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[12px] font-bold text-brand-teal">
                          {p.sortname || p.code || p.slug}
                        </span>
                        <Badge variant={p.is_active ? 'default' : 'secondary'}>
                          {p.level}
                        </Badge>
                        {selected && (
                          <span className="rounded bg-brand-teal px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Terpilih
                          </span>
                        )}
                        {!p.is_active && (
                          <Badge variant="outline">Nonaktif</Badge>
                        )}
                      </div>
                      <span className="text-[13px] font-medium text-[#1E252B]">
                        {p.name}
                      </span>
                    </button>
                    {canEdit && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateMutation.mutate({
                              id: p.id,
                              is_active: !p.is_active,
                            })
                          }
                        >
                          {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() => deleteMutation.mutate(p.id)}
                        >
                          Hapus
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}
              {programs.length === 0 && (
                <div className="p-4 text-center text-[13px] text-ink-muted">
                  Belum ada data program studi.
                </div>
              )}
            </div>

            {(deletedProgramsQuery.data ?? []).length > 0 && (
              <div className="mt-4 space-y-2 border-t border-[#E8EEF3] pt-3">
                <div className="text-[12px] font-semibold text-ink-muted">
                  Program Studi Terhapus ({deletedProgramsQuery.data?.length})
                </div>
                <div className="divide-y divide-[#E8EEF3] rounded-[8px] border border-[#E8EEF3]">
                  {(deletedProgramsQuery.data ?? []).map((dp) => (
                    <div
                      key={dp.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-[12.5px]"
                    >
                      <div>
                        <span className="mr-2 font-mono font-semibold text-ink-secondary">
                          {dp.sortname || dp.code || dp.slug}
                        </span>
                        <span>{dp.name}</span>
                      </div>
                      {canEdit && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() => purgeMutation.mutate(dp.id)}
                        >
                          Hapus Permanen
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {(() => {
            const activeProg = programs.find((p) => p.id === activeProgramId)
            const activeCode =
              activeProg?.sortname || activeProg?.code || activeProg?.slug || ''
            return (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                  Keanggotaan &amp; Dosen Prodi{' '}
                  {activeCode ? `(${activeCode})` : ''}
                </CardTitle>
                <div className="w-60">
                  <SearchableSelect
                    aria-label="Pilih Target Prodi Anggota"
                    value={activeProgramId}
                    onChange={(e) => setSelectedProgramId(e.target.value)}
                    options={programs.map((p) => ({
                      value: p.id,
                      label: `${p.sortname || p.code || p.slug} — ${p.name}`,
                    }))}
                  />
                </div>
              </div>
              {activeProg && (
                <div className="mt-2 rounded-[6px] border border-[#BEE0F0] bg-[#EEF8FD] px-3 py-2 text-[12px] text-[#0E5A7A]">
                  Menambahkan dosen/akun ke:{' '}
                  <strong>
                    [{activeCode}] {activeProg.name} (Jenjang {activeProg.level})
                  </strong>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {canMembers && activeProgramId && (
                <div className="grid gap-4 md:grid-cols-2">
                  <form onSubmit={handleAddMember} className="space-y-2.5 rounded-[8px] border border-[#E8EEF3] p-3">
                    <div className="text-[12px] font-semibold">
                      Tambah Anggota Satuan ({activeCode || 'Prodi'})
                    </div>
                    <Input
                      placeholder="Email atau UUID akun"
                      value={memberEmail}
                      onChange={(e) => {
                        setMemberEmail(e.target.value)
                        setMemberAccountId(e.target.value)
                      }}
                    />
                    <Input
                      placeholder="Nama lengkap (opsional)"
                      value={memberFullname}
                      onChange={(e) => setMemberFullname(e.target.value)}
                    />
                    <Button type="submit" size="sm" disabled={assignMembersMutation.isPending}>
                      Tambahkan ke {activeCode || 'Prodi'}
                    </Button>
                  </form>

                  <div className="space-y-2.5 rounded-[8px] border border-[#E8EEF3] p-3">
                    <div className="text-[12px] font-semibold">
                      Impor Massal CSV (email,kode_prodi,nama)
                    </div>
                    <textarea
                      rows={3}
                      className="w-full rounded-[6px] border border-input bg-background p-2 font-mono text-[12px]"
                      placeholder={'dosen1@uns.ac.id,SD-S1,Dr. Budi\ndosen2@uns.ac.id,TI-S1,Dr. Siti'}
                      value={bulkCsvText}
                      onChange={(e) => setBulkCsvText(e.target.value)}
                    />
                    <Button type="button" size="sm" variant="outline" onClick={handleBulkCsv}>
                      Impor CSV Keanggotaan
                    </Button>
                  </div>
                </div>
              )}

              <div className="divide-y divide-[#E8EEF3] rounded-[8px] border border-[#E8EEF3]">
                {members.map((m) => (
                  <div
                    key={`${m.program_id}-${m.account_id}`}
                    className="flex items-center justify-between px-3 py-2 text-[13px]"
                  >
                    <div>
                      <div className="font-medium text-[#1E252B]">
                        {m.fullname || m.email || m.account_id}
                      </div>
                      {m.email && (
                        <div className="text-[11px] text-ink-muted">{m.email}</div>
                      )}
                    </div>
                    {canMembers && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() =>
                          removeMemberMutation.mutate({
                            program_id: m.program_id,
                            account_id: m.account_id,
                          })
                        }
                      >
                        Keluarkan
                      </Button>
                    )}
                  </div>
                ))}
                {members.length === 0 && (
                  <div className="p-4 text-center text-[13px] text-ink-muted">
                    Belum ada anggota terdaftar pada prodi ini.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
            )
          })()}
        </div>
      </div>

      <BulkImportModal
        isOpen={bulkProgramsOpen}
        onClose={() => setBulkProgramsOpen(false)}
        title="Impor Bulk Program Studi (CSV)"
        description="Tambahkan banyak program studi sekaligus dari file CSV."
        templateFilename="template-bulk-prodi.csv"
        expectedColumnsHelp="kode, nama, jenjang (S1/D3/D4/S2/FAKULTAS), scope (PRODI/FAKULTAS)"
        templateCsv={[
          'kode,nama,jenjang,scope',
          'SD-S1,S1 Sains Data,S1,PRODI',
          'TI-S1,S1 Teknik Robotika dan Kecerdasan Buatan,S1,PRODI',
        ].join('\n')}
        onImportRow={async (row) => {
          const code = (row.kode || row.code || row.sortname || '').trim().toUpperCase()
          const name = (row.nama || row.name || '').trim()
          const level = ((row.jenjang || row.level || 'S1').trim().toUpperCase() || 'S1') as
            | 'S1'
            | 'D3'
            | 'D4'
            | 'S2'
            | 'FAKULTAS'
          const kind = ((row.scope || row.kind || 'PRODI').trim().toUpperCase() || 'PRODI') as
            | 'PRODI'
            | 'FAKULTAS'
          if (!code || !name) {
            throw new Error('kode dan nama prodi wajib diisi')
          }
          await createMutation.mutateAsync({ code, name, level, kind, is_active: true })
          return { label: `${code} — ${name}`, message: `${level} · ${kind}` }
        }}
      />
    </div>
  )
}
