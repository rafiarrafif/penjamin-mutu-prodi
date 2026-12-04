'use client'

import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { getActivePeriods } from '@/features/derived/use-derived'
import { usePeriodsQuery } from '@/features/documents/use-documents'

export function PageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel = 'Kembali',
  subbarLeft,
  subbarRight,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  backHref?: string
  backLabel?: string
  subbarLeft?: ReactNode
  subbarRight?: ReactNode
  actions?: ReactNode
}) {
  const periodsQuery = usePeriodsQuery()
  const periods = periodsQuery.data ?? []
  const activePeriods = getActivePeriods(periods)
  const activePeriod = activePeriods[0]

  const resolvedLeft =
    subbarLeft ??
    (activePeriod ? (
      <>
        Periode kerja:{' '}
        <strong className="font-bold text-[#1E252B]">
          {activePeriod.label} ({activePeriod.year})
        </strong>
      </>
    ) : (
      <>
        Periode pelaporan:{' '}
        <strong className="font-bold text-[#1E252B]">
          {periodsQuery.isLoading
            ? 'Memuat...'
            : `${periods.length} periode terdaftar`}
        </strong>
      </>
    ))

  const resolvedRight =
    subbarRight ??
    (activePeriod ? (
      <>
        <strong className="font-bold text-brand-teal">AKTIF</strong> &middot;{' '}
        {activePeriod.startDate.slice(0, 10)} s.d.{' '}
        {activePeriod.endDate.slice(0, 10)}
      </>
    ) : (
      <span>Belum ada periode aktif hari ini</span>
    ))

  return (
    <div className="-mx-4 -mt-6 mb-0 lg:-mx-8">
      <div className="border-b border-border-default bg-surface px-4 pt-5 pb-4 lg:px-8">
        {backHref && (
          <Link
            to={backHref}
            className="mb-1.5 inline-block text-[12px] font-semibold text-brand-teal no-underline hover:underline"
          >
            &larr; {backLabel}
          </Link>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {eyebrow && (
              <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.05em] text-[#8A99A4]">
                {eyebrow}
              </div>
            )}
            <h1 className="m-0 text-[24px] font-bold tracking-[-0.02em] text-ink-primary">
              {title}
            </h1>
            {description && (
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#7C8B96]">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EDF2] bg-[#F8FBFD] px-4 py-[11px] text-[12px] text-[#5A6872] lg:px-8">
        <div>{resolvedLeft}</div>
        <div className="rounded-[6px] border border-[#D3E3ED] bg-[#EAF3F8] px-3 py-[5px] text-[11px] font-medium text-[#495660]">
          {resolvedRight}
        </div>
      </div>
    </div>
  )
}
