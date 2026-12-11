'use client'

import { Suspense, lazy, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { FormDialog } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { PageHeaderAction } from '@/components/shared/PageHeaderAction'
import { RoleGate } from '@/components/shared/RoleGate'
import { SegmentedTabs } from '@/components/shared/SegmentedTabs'
import { TableSkeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import {
  useDeleteDepartmentMutation,
  useDepartmentDetailQuery,
  useDepartmentMembersQuery,
  useDepartmentsQuery,
  useEditDepartmentMutation,
  useUnassignMemberMutation,
  useUnassignPicMutation,
} from '@/features/departments/use-departments'
import { canCrudDepartments, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError } from '@/lib/api/errors'
import {
  CreateDepartmentFormSchema,
  type CreateDepartmentFormValues,
  type DepartmentMember,
} from '@/lib/api/schemas/department'

const LazyAssignMemberModal = lazy(
  () => import('@/components/departments/AssignMemberModal'),
)
const LazyEditMemberModal = lazy(
  () => import('@/components/departments/EditMemberModal'),
)
const LazyAssignPicModal = lazy(
  () => import('@/components/departments/AssignPicModal'),
)

type DetailTab = 'members' | 'pic' | 'info'

export default function DepartmentDetailPage() {
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  const departmentId = params.id ?? ''
  const { role } = useSession()
  const { showToast } = useToast()

  const [tab, setTab] = useState<DetailTab>('members')
  const [includeEnded, setIncludeEnded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<DepartmentMember | null>(
    null,
  )
  const [picModalOpen, setPicModalOpen] = useState(false)

  const listQuery = useDepartmentsQuery()
  const detailQuery = useDepartmentDetailQuery(departmentId)
  const membersQuery = useDepartmentMembersQuery(departmentId, includeEnded)

  const editMut = useEditDepartmentMutation(departmentId)
  const deleteMut = useDeleteDepartmentMutation()
  const unassignMemberMut = useUnassignMemberMutation(departmentId)
  const unassignPicMut = useUnassignPicMutation(departmentId)

  const editForm = useForm<CreateDepartmentFormValues>({
    resolver: zodResolver(CreateDepartmentFormSchema),
    defaultValues: { name: '', description: '' },
  })

  const dept = detailQuery.data
  const detailErr = detailQuery.error
  const canManage = canCrudDepartments(role)

  const fallbackDept = listQuery.data?.find((d) => d.id === departmentId)

  if (detailErr instanceof ApiError && detailErr.status === 403) {
    return (
      <>
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title={fallbackDept?.name || 'Detail departemen'}
          description={fallbackDept?.description ?? undefined}
          backHref="/departments"
          backLabel="Kembali ke Daftar Departemen"
        />
        {fallbackDept ? (
          <Card padding="lg">
            <CardTitle>Ringkasan Departemen</CardTitle>
            <CardDescription className="mt-1">
              Informasi ringkas departemen dari daftar unit aktif.
            </CardDescription>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Anggota Aktif
                </dt>
                <dd className="mt-1 text-[16px] font-bold text-ink-primary">
                  {fallbackDept.active_member_count ?? 0}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.04em] text-ink-subtle">
                  Kebutuhan Data PIC
                </dt>
                <dd className="mt-1 text-[16px] font-bold text-ink-primary">
                  {fallbackDept.active_pic_assignment_count ?? 0}
                </dd>
              </div>
            </dl>
          </Card>
        ) : (
          <DangerBanner title="Akses terbatas">
            Detail anggota departemen ini hanya dapat dilihat oleh anggota aktif atau Admin/Direktur.
          </DangerBanner>
        )}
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

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title={dept?.name || 'Detail departemen'}
        description={
          dept?.description || 'Pemetaan anggota aktif dan PIC kebutuhan data.'
        }
        backHref="/departments"
        backLabel="Kembali ke Daftar Departemen"
        actions={
          <RoleGate min="admin">
            {dept && (
              <>
                {tab === 'members' && (
                  <PageHeaderAction
                    label="Tambah Anggota"
                    variant="action"
                    onClick={() => setMemberModalOpen(true)}
                  />
                )}
                {tab === 'pic' && (
                  <PageHeaderAction
                    label="Tetapkan PIC"
                    variant="action"
                    onClick={() => setPicModalOpen(true)}
                  />
                )}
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
            ) : (() => {
              const memberRows =
                membersQuery.data && membersQuery.data.length > 0
                  ? membersQuery.data
                  : (dept?.active_members ?? []).map((am) => ({
                      account_id: am.account_id,
                      fullname: am.fullname,
                      email: '',
                      start_date: am.start_date,
                      end_date: null as string | null,
                    }))

              if (memberRows.length === 0) {
                return (
                  <EmptyState
                    title="Belum ada anggota"
                    description={
                      canManage
                        ? 'Klik tombol + Tambah Anggota di pojok kanan atas untuk menugaskan anggota.'
                        : 'Belum ada anggota aktif yang terdaftar di departemen ini.'
                    }
                  />
                )
              }

              return (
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
                      {memberRows.map((m) => (
                        <tr
                          key={`${m.account_id}-${m.start_date}`}
                          className="border-b border-[#E9EFF4] text-[12.5px] last:border-b-0 hover:bg-[#FAFDFE]"
                        >
                          <td className="px-4 py-3 font-bold text-ink-primary">
                            {m.fullname}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11.5px] text-ink-muted">
                            {m.email || '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.start_date}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.end_date ?? 'Aktif'}
                          </td>
                          {canManage && (
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setEditingMember(m)}
                                >
                                  Edit
                                </Button>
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
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })()}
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
                description="Klik tombol + Tetapkan PIC di pojok kanan atas untuk menetapkan PIC."
              />
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-border-default">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-table-head text-[11.5px] font-bold text-ink-primary">
                      <th className="px-4 py-3">Nama kebutuhan</th>
                      <th className="px-4 py-3">Kode ID</th>
                      {canManage && (
                        <th className="px-4 py-3 text-right">Aksi</th>
                      )}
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
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="danger-outline"
                              isLoading={unassignPicMut.isPending}
                              onClick={() => {
                                void unassignPicMut
                                  .mutateAsync({ data_requirement_id: item.id })
                                  .then(() =>
                                    showToast({
                                      variant: 'success',
                                      title: 'PIC dicopot',
                                      description: `${item.name} berhasil dicopot dari departemen ini.`,
                                    }),
                                  )
                                  .catch((err: unknown) => {
                                    if (err instanceof ApiError) {
                                      showToast({
                                        variant: 'error',
                                        title: err.title,
                                        description: err.description,
                                      })
                                    }
                                  })
                              }}
                            >
                              Copot PIC
                            </Button>
                          </td>
                        )}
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

      {memberModalOpen && (
        <Suspense fallback={null}>
          <LazyAssignMemberModal
            isOpen={memberModalOpen}
            departmentId={departmentId}
            existingMemberIds={Array.from(
              new Set([
                ...(membersQuery.data ?? [])
                  .filter((m) => !m.end_date)
                  .map((m) => m.account_id),
                ...(dept?.active_members ?? []).map((am) => am.account_id),
              ]),
            )}
            onClose={() => setMemberModalOpen(false)}
          />
        </Suspense>
      )}

      {editingMember && (
        <Suspense fallback={null}>
          <LazyEditMemberModal
            isOpen={Boolean(editingMember)}
            departmentId={departmentId}
            member={editingMember}
            onClose={() => setEditingMember(null)}
          />
        </Suspense>
      )}

      {picModalOpen && (
        <Suspense fallback={null}>
          <LazyAssignPicModal
            isOpen={picModalOpen}
            departmentId={departmentId}
            existingRequirementIds={(dept?.assigned_data_requirements ?? []).map(
              (r) => r.id,
            )}
            onClose={() => setPicModalOpen(false)}
          />
        </Suspense>
      )}
    </>
  )
}
