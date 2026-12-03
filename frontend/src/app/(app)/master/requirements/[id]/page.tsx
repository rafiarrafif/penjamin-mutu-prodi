'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useRequirementDetailQuery } from '@/features/documents/use-documents'
import { formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'

export default function RequirementDetailPage() {
  const params = useParams<{ id: string }>()
  const requirementId = typeof params?.id === 'string' ? params.id : ''
  const { role } = useSession()

  const query = useRequirementDetailQuery(requirementId)

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail kebutuhan data"
          backHref="/master/requirements"
          backLabel="Kembali ke daftar"
        />
        <Skeleton className="h-44 w-full" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail kebutuhan data"
          backHref="/master/requirements"
          backLabel="Kembali ke daftar"
        />
        <DangerBanner title="Kebutuhan data tidak ditemukan atau gagal dimuat">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {query.error instanceof Error
                ? query.error.message
                : 'Pastikan ID kebutuhan data valid dan Anda memiliki akses.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        </DangerBanner>
      </div>
    )
  }

  const req = query.data
  const pics = req.departmentPics ?? []

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Detail kebutuhan data"
        description={req.name}
        backHref="/master/requirements"
        backLabel="Kembali ke daftar"
        actions={
          <Link
            href={`/submissions/new?requirement_id=${encodeURIComponent(req.id)}`}
          >
            <Button variant="deep">+ Unggah Dokumen</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <Card padding="lg">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Departemen PIC terkait ({pics.length})</CardTitle>
              <CardDescription className="mt-0.5">
                Unit yang bertanggung jawab mengumpulkan bukti untuk kebutuhan
                ini.
              </CardDescription>
            </div>
            <Link href="/departments">
              <Button variant="outline" size="sm">
                Kelola di Departemen
              </Button>
            </Link>
          </div>

          {pics.length === 0 ? (
            <EmptyState
              title="Belum ada departemen PIC"
              description="Penugasan PIC dilakukan dari halaman detail departemen pada tab PIC."
            />
          ) : (
            <div className="overflow-x-auto rounded-[8px] border border-border-default">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="bg-table-head font-bold text-ink-primary">
                    <th className="px-4 py-3">Departemen</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pics.map((pic) => (
                    <tr
                      key={`${pic.departmentId}-${pic.dataRequirementId}`}
                      className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                    >
                      <td className="px-4 py-3 font-bold text-ink-primary">
                        {pic.department?.name ?? pic.departmentId}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/departments/${pic.departmentId}`}>
                          <Button variant="outline" size="sm">
                            Buka Departemen
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card padding="lg">
          <CardTitle>Informasi kebutuhan</CardTitle>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Nama kebutuhan
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-ink-primary">
            {req.name}
          </div>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Kategori
          </div>
          <div className="mt-1 text-[13px]">
            <Link
              href={`/master/categories/${req.dataCategoryId}`}
              className="font-semibold text-brand-deep no-underline hover:underline"
            >
              {req.category?.name ?? req.dataCategoryId}
            </Link>
          </div>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Frekuensi
          </div>
          <div className="mt-1 mb-5 text-[13px] font-medium text-ink-secondary">
            {req.frequency?.label ?? req.frequencyCode}{' '}
            <code className="ml-1 rounded bg-surface-subtle px-1.5 py-0.5 text-[11px]">
              {req.frequencyCode}
            </code>
          </div>

          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
            Hanya anggota aktif departemen PIC atau pengunggah versi sebelumnya
            yang dapat mengirim dokumen baru untuk kebutuhan ini.
          </div>
        </Card>
      </div>
    </>
  )
}
