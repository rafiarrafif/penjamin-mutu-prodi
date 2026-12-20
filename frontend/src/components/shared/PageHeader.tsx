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
    <div className="-mx-3.5 -mt-5 mb-0 sm:-mx-4 sm:-mt-6 lg:-mx-8">
      <div className="border-b border-border-default bg-surface px-3.5 pt-4 pb-4 sm:px-4 sm:pt-5 lg:px-8">
        {backHref && (
          <Link
            to={backHref}
            className="mb-1.5 inline-block text-[12px] font-semibold text-brand-teal no-underline hover:underline"
          >
            &larr; {backLabel}
          </Link>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.05em] text-[#8A99A4]">
                {eyebrow}
              </div>
            )}
            <h1 className="m-0 text-[19px] font-bold tracking-[-0.02em] text-ink-primary sm:text-[24px]">
              {title}
            </h1>
            {description && (
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#7C8B96]">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
              {actions}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EDF2] bg-[#F8FBFD] px-3.5 py-2.5 text-[11.5px] text-[#5A6872] sm:px-4 sm:py-[11px] sm:text-[12px] lg:px-8">
        <div className="min-w-0">{resolvedLeft}</div>
        <div className="rounded-[6px] border border-[#D3E3ED] bg-[#EAF3F8] px-2.5 py-1 text-[11px] font-medium text-[#495660] sm:px-3 sm:py-[5px]">
          {resolvedRight}
        </div>
      </div>
    </div>
  )
}
