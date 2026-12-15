'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useAssignProgramMembersMutation,
  useCreateProgramMutation,
  useDeleteProgramMutation,
  useProgramMembersQuery,
  useProgramRequirementsQuery,
  useProgramsQuery,
  useRemoveProgramMemberMutation,
  useToggleProgramRequirementMutation,
  useUpdateProgramMutation,
} from '@/features/programs/use-programs'
import { useRequirementsQuery } from '@/features/documents/use-documents'
import { canCrudPrograms, canManageProgramMembers } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ProgramFormSchema } from '@/lib/api/schemas/program'
import { formatApiError } from '@/lib/api/errors'

export default function ProgramsPage() {
  const { role } = useSession()
  const canEdit = canCrudPrograms(role)
  const canMembers = canManageProgramMembers(role)

  const programsQuery = useProgramsQuery()
  const requirementsQuery = useRequirementsQuery()
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const activeProgramId =
    selectedProgramId || programsQuery.data?.[0]?.id || ''

  const membersQuery = useProgramMembersQuery(activeProgramId || undefined)
  const programReqsQuery = useProgramRequirementsQuery(
    activeProgramId || undefined,
  )

  const createMutation = useCreateProgramMutation()
  const updateMutation = useUpdateProgramMutation()
  const deleteMutation = useDeleteProgramMutation()
  const assignMembersMutation = useAssignProgramMembersMutation()
  const removeMemberMutation = useRemoveProgramMemberMutation()
  const toggleReqMutation = useToggleProgramRequirementMutation()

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
  const requirements = requirementsQuery.data ?? []
  const members = membersQuery.data ?? []

  const reqStatusMap = useMemo(() => {
    const map = new Map<string, boolean>()
    for (const item of programReqsQuery.data ?? []) {
      map.set(item.requirement_id, item.is_active)
    }
    return map
  }, [programReqsQuery.data])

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
                    <select
                      id="prog-level"
                      className="h-9 w-full rounded-[6px] border border-input bg-background px-2.5 text-[13px]"
                      value={level}
                      onChange={(e) =>
                        setLevel(
                          e.target.value as 'S1' | 'D3' | 'D4' | 'S2' | 'FAKULTAS',
                        )
                      }
                    >
                      <option value="S1">S1</option>
                      <option value="D4">D4</option>
                      <option value="D3">D3 (Provisional S1)</option>
                      <option value="FAKULTAS">FAKULTAS</option>
                    </select>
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
                    <select
                      id="prog-kind"
                      className="h-9 w-full rounded-[6px] border border-input bg-background px-2.5 text-[13px]"
                      value={kind}
                      onChange={(e) =>
                        setKind(e.target.value as 'PRODI' | 'FAKULTAS')
                      }
                    >
                      <option value="PRODI">PRODI</option>
                      <option value="FAKULTAS">FAKULTAS</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" size="sm" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Tambah Prodi'}
                </Button>
              </form>
            )}

            <div className="divide-y divide-[#E8EEF3] rounded-[8px] border border-[#E8EEF3]">
              {programs.map((p) => {
                const selected = p.id === activeProgramId
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                      selected ? 'bg-[#F0F7FB]' : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProgramId(p.id)}
                      className="flex flex-1 flex-col text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-bold text-brand-teal">
                          {p.code}
                        </span>
                        <Badge variant={p.is_active ? 'default' : 'secondary'}>
                          {p.level}
                        </Badge>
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
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Keanggotaan Prodi{' '}
                {programs.find((p) => p.id === activeProgramId)?.code
                  ? `(${programs.find((p) => p.id === activeProgramId)?.code})`
                  : ''}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {canMembers && activeProgramId && (
                <div className="grid gap-4 md:grid-cols-2">
                  <form onSubmit={handleAddMember} className="space-y-2.5 rounded-[8px] border border-[#E8EEF3] p-3">
                    <div className="text-[12px] font-semibold">Tambah Anggota Satuan</div>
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
                      Tambahkan ke Prodi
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Matriks Kewajiban Kebutuhan Data (Program Requirements)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[320px] divide-y divide-[#E8EEF3] overflow-y-auto rounded-[8px] border border-[#E8EEF3]">
                {requirements.map((req) => {
                  const isActive = reqStatusMap.get(req.id) ?? true
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]"
                    >
                      <span className="text-[#1E252B]">{req.name}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant={isActive ? 'default' : 'secondary'}>
                          {isActive ? 'Wajib' : 'Dikecualikan'}
                        </Badge>
                        {canEdit && activeProgramId && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              toggleReqMutation.mutate({
                                program_id: activeProgramId,
                                requirement_id: req.id,
                                is_active: !isActive,
                              })
                            }
                          >
                            {isActive ? 'Kecualikan' : 'Wajibkan'}
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
                {requirements.length === 0 && (
                  <div className="p-4 text-center text-[13px] text-ink-muted">
                    Belum ada kebutuhan data.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
