import {
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import type { SubmissionStatus } from '@/lib/api/schemas/submission'
import { cn } from '@/lib/utils'

interface StatusVisual {
  label: string
  classes: string
  Icon: LucideIcon
}

const STATUS_MAP: Record<SubmissionStatus, StatusVisual> = {
  hold: {
    label: 'Menunggu review',
    classes: 'bg-warning-soft text-warning-text border-warning-border',
    Icon: Clock,
  },
  accept: {
    label: 'Diterima',
    classes: 'bg-success-soft text-success-text border-success-border',
    Icon: CheckCircle2,
  },
  reject: {
    label: 'Ditolak',
    classes: 'bg-danger-soft text-danger-text border-danger-border',
    Icon: XCircle,
  },
  revision: {
    label: 'Perlu revisi',
    classes: 'bg-[#FDF0E6] text-[#C86D2D] border-[#F3D1B8]',
    Icon: RotateCcw,
  },
}

export function StatusBadge({
  status,
  compact = false,
  isLate = false,
  className,
}: {
  status: SubmissionStatus
  compact?: boolean
  isLate?: boolean
  className?: string
}) {
  const cfg = STATUS_MAP[status] ?? STATUS_MAP.hold
  const Icon = cfg.Icon
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-[4px] border font-bold whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-0.5 text-[11px]',
          cfg.classes,
          className,
        )}
      >
        <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
        <span>{cfg.label}</span>
      </span>
      {isLate && (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-[4px] border border-[#F3D1B8] bg-[#FDF0E6] font-bold text-[#C86D2D] whitespace-nowrap',
            compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-0.5 text-[11px]',
          )}
          title="Diunggah melewati tanggal berakhir periode"
        >
          <Clock className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
          <span>Terlambat</span>
        </span>
      )}
    </span>
  )
}
