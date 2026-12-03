'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/shared/Skeleton'
import { DangerBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { useCategoryDetailQuery } from '@/features/documents/use-documents'
import { formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'

export default function CategoryDetailPage() {
  const params = useParams<{ id: string }>()
  const categoryId = typeof params?.id === 'string' ? params.id : ''
  const { role } = useSession()

  const query = useCategoryDetailQuery(categoryId)

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          eyebrow={formatRoleLabel(role).toUpperCase()}
          title="Detail kategori data"
          backHref="/master/categories"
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
          title="Detail kategori data"
          backHref="/master/categories"
          backLabel="Kembali ke daftar"
        />
        <DangerBanner title="Kategori tidak ditemukan atau gagal dimuat">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0">
              {query.error instanceof Error
                ? query.error.message
                : 'Pastikan ID kategori valid dan Anda memiliki akses.'}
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

  const category = query.data
  const requirements = category.requirements ?? []

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Detail kategori data"
        backHref="/master/categories"
        backLabel="Kembali ke daftar"
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <Card padding="lg">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="mb-1 text-[11.5px] font-semibold text-[#64727D]">
                Kategori
              </div>
              <div className="text-[20px] font-bold text-ink-primary">
                {category.name}
              </div>
            </div>
            <Link href="/master/requirements">
              <Button variant="action">Kelola Kebutuhan Data</Button>
            </Link>
          </div>

          <div className="mb-3 text-[12px] font-bold text-[#1E252B]">
            Daftar kebutuhan ({requirements.length})
          </div>

          {requirements.length === 0 ? (
            <EmptyState
              title="Belum ada kebutuhan data"
              description="Belum ada kebutuhan dokumen yang terdaftar pada kategori ini."
            />
          ) : (
            <div className="overflow-x-auto rounded-[8px] border border-border-default">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="bg-table-head font-bold text-ink-primary">
                    <th className="px-4 py-3">Nama kebutuhan</th>
                    <th className="px-4 py-3 whitespace-nowrap">Frekuensi</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {requirements.map((req) => (
                    <tr
                      key={req.id}
                      className="border-b border-[#E9EFF4] last:border-b-0 hover:bg-[#FAFDFE]"
                    >
                      <td className="px-4 py-3 font-bold text-ink-primary">
                        {req.name}
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {req.frequency?.label ?? req.frequencyCode}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/master/requirements/${req.id}`}>
                          <Button variant="outline" size="sm">
                            Detail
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
          <CardTitle>Informasi kategori</CardTitle>
          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Nama kategori
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-ink-secondary">
            {category.name}
          </div>

          <div className="mt-4 text-[11.5px] font-bold text-[#495660]">
            Slug pengenal
          </div>
          <div className="mt-1 mb-4">
            <code className="rounded bg-surface-subtle px-2 py-0.5 text-[12px] text-ink-secondary">
              {category.slug}
            </code>
          </div>

          <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly px-3.5 py-3 text-[11px] leading-[1.5] text-[#6E7E8A]">
            Dokumen rahasia pada kebutuhan di kategori ini hanya dapat diakses
            PIC terkait, Verifikator, Admin, dan Direktur.
          </div>
        </Card>
      </div>
    </>
  )
}
