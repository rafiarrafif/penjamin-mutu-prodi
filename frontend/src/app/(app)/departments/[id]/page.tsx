'use client'

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { FormDialog } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { RoleGate } from '@/components/shared/RoleGate'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import {
  FormField,
  SelectField,
  TextareaField,
} from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useSessionAccountCache } from '@/features/accounts/account-cache'
import {
  useAssignMemberMutation,
  useAssignPicMutation,
  useDeleteDepartmentMutation,
  useDepartmentDetailQuery,
  useDepartmentMembersQuery,
  useEditDepartmentMutation,
  useUnassignMemberMutation,
} from '@/features/departments/use-departments'
import { useRequirementsQuery } from '@/features/documents/use-documents'
import { canCrudDepartments, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError } from '@/lib/api/errors'
import {
  AssignMemberFormSchema,
  AssignPicFormSchema,
  CreateDepartmentFormSchema,
  type AssignMemberFormValues,
  type AssignPicFormValues,
  type CreateDepartmentFormValues,
} from '@/lib/api/schemas/department'

type DetailTab = 'members' | 'pic' | 'info'

export default function DepartmentDetailPage() {
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  const departmentId = params.id ?? ''
  const { role } = useSession()
  const { showToast } = useToast()
  const cachedAccounts = useSessionAccountCache()

  const [tab, setTab] = useState<DetailTab>('members')
  const [includeEnded, setIncludeEnded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const detailQuery = useDepartmentDetailQuery(departmentId)
  const membersQuery = useDepartmentMembersQuery(departmentId, includeEnded)
  const requirementsQuery = useRequirementsQuery()

  const editMut = useEditDepartmentMutation(departmentId)
  const deleteMut = useDeleteDepartmentMutation()
  const assignMemberMut = useAssignMemberMutation(departmentId)
  const unassignMemberMut = useUnassignMemberMutation(departmentId)
  const assignPicMut = useAssignPicMutation(departmentId)

  const editForm = useForm<CreateDepartmentFormValues>({
    resolver: zodResolver(CreateDepartmentFormSchema),
    defaultValues: { name: '', description: '' },
  })

  const memberForm = useForm<AssignMemberFormValues>({
    resolver: zodResolver(AssignMemberFormSchema),
    defaultValues: { account_id: '', start_date: '' },
  })

  const picForm = useForm<AssignPicFormValues>({
    resolver: zodResolver(AssignPicFormSchema),
    defaultValues: { data_requirement_id: '' },
  })

  const dept = detailQuery.data
  const detailErr = detailQuery.error
  const canManage = canCrudDepartments(role)

  if (detailErr instanceof ApiError && detailErr.status === 403) {
    return (
      <>
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail departemen"
          backHref="/departments"
          backLabel="Kembali ke Daftar Departemen"
        />
        <DangerBanner title="Akses Ditolak (403)">
          Anda bukan anggota aktif departemen ini sehingga tidak dapat melihat
          detail maupun daftar anggotanya.
        </DangerBanner>
      </>
    )
  }

  async function handleSaveEdit(values: CreateDepartmentFormValues) {
    try {
      const res = await editMut.mutateAsync({
        department_id: departmentId,
        name: values.name,
        description: values.description ? values.description : null,
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      setEditOpen(false)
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

  async function handleDelete() {
    try {
      const res = await deleteMut.mutateAsync(departmentId)
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      navigate('/departments', { replace: true })
    } catch (err) {
      setDeleteOpen(false)
      if (err instanceof ApiError) {
        const desc =
          err.status === 409
            ? 'Departemen masih memiliki PIC aktif. Periksa tab PIC.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
        if (err.status === 409) setTab('pic')
      }
    }
  }

  async function handleAssignMember(values: AssignMemberFormValues) {
    try {
      const res = await assignMemberMut.mutateAsync({
        account_id: values.account_id,
        ...(values.start_date ? { start_date: values.start_date } : {}),
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      memberForm.reset()
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 409
            ? 'Akun ini sudah menjadi anggota aktif di departemen ini.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  async function handleUnassignMember(accountId: string) {
    try {
      const res = await unassignMemberMut.mutateAsync({ account_id: accountId })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 404
            ? 'Tidak ada keanggotaan aktif yang ditemukan.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  async function handleAssignPic(values: AssignPicFormValues) {
    try {
      const res = await assignPicMut.mutateAsync(values.data_requirement_id)
      showToast({
        variant: 'success',
        title: res.message.title,
        description:
          res.status === 201
            ? 'Penugasan PIC berhasil dibuat atau dipulihkan.'
            : res.message.description,
      })
      picForm.reset()
    } catch (err) {
      if (err instanceof ApiError) {
        const desc =
          err.status === 409
            ? 'PIC aktif untuk kebutuhan data ini sudah ada.'
            : err.description
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title={dept?.name || 'Detail departemen'}
        description={dept?.description || 'Pemetaan anggota aktif dan PIC kebutuhan data.'}
        backHref="/departments"
        backLabel="Kembali ke Daftar Departemen"
        actions={
          <RoleGate min="admin">
            {dept && (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    editForm.reset({
                      name: dept.name,
                      description: dept.description ?? '',
                    })
                    setEditOpen(true)
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="danger-outline"
                  onClick={() => setDeleteOpen(true)}
                >
                  Hapus
                </Button>
              </>
            )}
          </RoleGate>
        }
      />

      <div
        className={
          canManage
            ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'
            : 'flex flex-col gap-5'
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <SegmentedTabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'members', label: 'Anggota Departemen' },
              { id: 'pic', label: 'Kebutuhan Data PIC' },
              { id: 'info', label: 'Informasi Unit' },
            ]}
          />

          {detailQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : tab === 'members' ? (
            <Card padding="lg">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Daftar anggota departemen</CardTitle>
                  <CardDescription className="mt-0.5">
                    Anggota aktif berhak mengakses dan mengunggah bukti PIC.
                  </CardDescription>
                </div>
                <label className="inline-flex items-center gap-2 text-[12px] text-ink-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEnded}
                    onChange={(e) => setIncludeEnded(e.target.checked)}
                    className="h-3.5 w-3.5 accent-brand-deep"
                  />
                  Tampilkan riwayat berakhir
                </label>
              </div>

              {membersQuery.isLoading ? (
                <TableSkeleton rows={4} />
              ) : !membersQuery.data?.length ? (
                <EmptyState
                  title="Belum ada anggota"
                  description="Gunakan formulir di panel kanan untuk menugaskan anggota."
                />
              ) : (
                <div className="overflow-x-auto rounded-[8px] border border-border-default">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                        <th className="px-4 py-3">Nama</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Mulai</th>
                        <th className="px-4 py-3">Berakhir</th>
                        {canManage && (
                          <th className="px-4 py-3 text-right">Aksi</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {membersQuery.data.map((m) => (
                        <tr
                          key={`${m.account_id}-${m.start_date}`}
                          className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-3 font-bold text-ink-primary">
                            {m.fullname}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11.5px] text-ink-muted">
                            {m.email}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.start_date}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.end_date ?? 'Aktif'}
                          </td>
                          {canManage && (
                            <td className="px-4 py-3 text-right">
                              {!m.end_date && (
                                <Button
                                  size="sm"
                                  variant="danger-outline"
                                  isLoading={unassignMemberMut.isPending}
                                  onClick={() => {
                                    void handleUnassignMember(m.account_id)
                                  }}
                                >
                                  Akhiri
                                </Button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : tab === 'pic' ? (
            <Card padding="lg">
              <CardTitle>Kebutuhan data PIC departemen</CardTitle>
              <CardDescription className="mt-0.5 mb-4">
                Daftar kebutuhan bukti mutu yang ditanggung departemen ini.
              </CardDescription>

              {!dept?.assigned_data_requirements?.length ? (
                <EmptyState
                  title="Belum ada PIC kebutuhan data"
                  description="Gunakan formulir di panel kanan untuk menetapkan PIC."
                />
              ) : (
                <div className="overflow-x-auto rounded-[8px] border border-border-default">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                        <th className="px-4 py-3">Nama kebutuhan</th>
                        <th className="px-4 py-3">Kode ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dept.assigned_data_requirements.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-3 font-bold text-ink-primary">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11.5px] text-ink-muted">
                            {item.id}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-4 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
                Penghapusan departemen tidak dapat dilakukan apabila masih
                terdapat penugasan PIC aktif pada departemen tersebut.
              </div>
            </Card>
          ) : (
            dept && (
              <Card padding="lg">
                <CardTitle>Informasi unit / departemen</CardTitle>
                <dl className="mt-4 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold text-ink-subtle">
                      ID Departemen
                    </dt>
                    <dd className="mt-0.5 font-mono text-[12px] text-ink-secondary">
                      {dept.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold text-ink-subtle">
                      Nama
                    </dt>
                    <dd className="mt-0.5 font-bold text-ink-primary">
                      {dept.name}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-bold text-ink-subtle">
                      Deskripsi
                    </dt>
                    <dd className="mt-0.5 text-ink-secondary">
                      {dept.description || '-'}
                    </dd>
                  </div>
                </dl>
              </Card>
            )
          )}
        </div>

        <RoleGate min="admin">
          <aside className="flex flex-col gap-5">
            <Card padding="lg">
              <CardTitle>Tambah anggota departemen</CardTitle>
              <CardDescription className="mt-0.5">
                Pilih akun dari direktori sesi atau masukkan UUID akun.
              </CardDescription>

              <form
                onSubmit={memberForm.handleSubmit((v) =>
                  void handleAssignMember(v),
                )}
                className="mt-4 flex flex-col gap-3.5"
              >
                {cachedAccounts.length > 0 && (
                  <SelectField
                    label="Pilih Cepat dari Direktori"
                    placeholder="— Pilih akun —"
                    options={cachedAccounts.map((a) => ({
                      value: a.id,
                      label: `${a.fullname} (${a.email})`,
                    }))}
                    onChange={(e) => {
                      if (e.target.value) {
                        memberForm.setValue('account_id', e.target.value)
                      }
                    }}
                  />
                )}

                <FormField
                  label="Account ID (UUID)"
                  required
                  placeholder="Tempel UUID akun"
                  className="font-mono text-[12px]"
                  error={memberForm.formState.errors.account_id?.message}
                  {...memberForm.register('account_id')}
                />

                <FormField
                  label="Tanggal Mulai (Opsional)"
                  type="date"
                  {...memberForm.register('start_date')}
                />

                <Button
                  type="submit"
                  variant="action"
                  isLoading={assignMemberMut.isPending}
                  loadingText="Menugaskan..."
                >
                  Tambah Anggota
                </Button>
              </form>
            </Card>

            <Card padding="lg">
              <CardTitle>Tetapkan PIC baru</CardTitle>
              <CardDescription className="mt-0.5">
                Petakan kebutuhan data yang ditangani departemen ini.
              </CardDescription>

              <form
                onSubmit={picForm.handleSubmit((v) => void handleAssignPic(v))}
                className="mt-4 flex flex-col gap-3.5"
              >
                <SelectField
                  label="Kebutuhan Data"
                  required
                  placeholder="— Pilih kebutuhan data —"
                  error={picForm.formState.errors.data_requirement_id?.message}
                  options={(requirementsQuery.data ?? []).map((r) => ({
                    value: r.id,
                    label: `${r.name} (${r.frequencyCode})`,
                  }))}
                  {...picForm.register('data_requirement_id')}
                />
                <Button
                  type="submit"
                  variant="action"
                  isLoading={assignPicMut.isPending}
                  loadingText="Menugaskan..."
                >
                  Tetapkan PIC
                </Button>
              </form>
            </Card>
          </aside>
        </RoleGate>
      </div>

      <FormDialog
        open={editOpen}
        title="Edit Departemen"
        onClose={() => setEditOpen(false)}
      >
        <form
          onSubmit={editForm.handleSubmit((v) => void handleSaveEdit(v))}
          className="flex flex-col gap-3.5"
        >
          <FormField
            label="Nama Departemen"
            required
            maxLength={115}
            error={editForm.formState.errors.name?.message}
            {...editForm.register('name')}
          />
          <TextareaField
            label="Deskripsi"
            maxLength={255}
            error={editForm.formState.errors.description?.message}
            {...editForm.register('description')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="action"
              isLoading={editMut.isPending}
              loadingText="Menyimpan..."
            >
              Simpan
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Hapus Departemen?"
        description={`Departemen "${dept?.name ?? ''}" akan di-soft-delete.`}
        confirmLabel="Ya, Hapus"
        isLoading={deleteMut.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  )
}
