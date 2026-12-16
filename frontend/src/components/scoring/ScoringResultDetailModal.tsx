'use client'

import { Link } from 'react-router-dom'
import { ActionModal } from '@/components/shared/ActionModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { ScoringMethod, ScoringResult } from '@/lib/api/schemas/scoring'
import {
  formatScoringTarget,
  getSavedTargetUnit,
} from '@/lib/scoring/target-unit'

export interface ScoringResultDetailModalProps {
  result: ScoringResult | null
  method?: ScoringMethod | null
  requirementName?: string
  programLabel?: string
  failureReason?: string | null
  canManual?: boolean
  isRecalculating?: boolean
  onClose: () => void
  onOpenManual?: () => void
  onOpenThread?: () => void
  onRecalculate?: () => void
}

export default function ScoringResultDetailModal({
  result,
  method,
  requirementName,
  programLabel,
  failureReason,
  canManual = false,
  isRecalculating = false,
  onClose,
  onOpenManual,
  onOpenThread,
  onRecalculate,
}: ScoringResultDetailModalProps) {
  if (!result) return null

  const methodId = result.scoring_method_id || result.scoringMethodId || ''
  const subId = result.submission_id || result.submissionId || ''
  const status = String(result.status || '').toLowerCase()
  const finalVal = result.final_score ?? result.score
  const displayValue =
    finalVal !== null && finalVal !== undefined
      ? String(finalVal)
      : result.result !== undefined && result.result !== null
        ? String(result.result)
        : '—'

  const rate = method?.success_rate ?? method?.successRate
  const reqId =
    method?.data_requirements_objective ||
    method?.dataRequirementsObjective ||
    result.data_requirement_id ||
    ''
  const targetUnit =
    method?.target_unit ??
    getSavedTargetUnit(method?.id, method ? `${reqId}::${method.name}` : null)

  const statusClass =
    status === 'failed'
      ? 'border border-danger-border bg-danger-soft text-danger-text'
      : status === 'loading'
        ? 'border border-amber-300 bg-amber-50 text-amber-800'
        : 'bg-surface-tinted text-brand-teal'

  return (
    <ActionModal
      isOpen={Boolean(result)}
      onClose={onClose}
      size="lg"
      title={method?.name || `Detail Hasil Scoring`}
      description={
        requirementName
          ? `Kebutuhan Data: ${requirementName}`
          : `Metode ID: ${methodId}`
      }
    >
      <div className="flex flex-col gap-4 text-[13px]">
        <div className="grid grid-cols-1 gap-3 rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-4 sm:grid-cols-3">
          <div>
            <div className="text-[11px] font-semibold uppercase text-ink-muted">
              Hasil / Skor Akhir
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-xl font-extrabold tabular-nums text-brand-deep">
                {displayValue}
              </span>
              {result.source && (
                <Badge variant="outline" className="text-[10px]">
                  {result.source}
                </Badge>
              )}
              {result.is_provisional && (
                <Badge variant="secondary" className="text-[10px]">
                  Provisional
                </Badge>
              )}
            </div>
            {result.auto_score !== null &&
              result.auto_score !== undefined &&
              String(result.auto_score) !== displayValue && (
                <div className="mt-1 text-[11px] text-ink-muted">
                  Skor Otomatis: <strong>{result.auto_score}</strong>
                </div>
              )}
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase text-ink-muted">
              Status
            </div>
            <div className="mt-1.5">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${statusClass}`}
              >
                {result.status}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase text-ink-muted">
              Target Metode
            </div>
            <div className="mt-1 font-semibold tabular-nums text-ink-primary">
              {formatScoringTarget(rate, targetUnit)}
            </div>
          </div>
        </div>

        {status === 'failed' && failureReason && (
          <div className="rounded-[8px] border border-danger-border bg-danger-soft p-3 text-[12px] text-danger-text">
            <div className="font-bold">Penyebab Kalkulasi Gagal:</div>
            <div className="mt-1 leading-relaxed">{failureReason}</div>
          </div>
        )}

        {(result.description || result.manual_reason) && (
          <div className="rounded-[8px] border border-border-default bg-surface p-3">
            <div className="text-[11px] font-bold uppercase text-ink-muted">
              Deskripsi / Catatan Penilaian
            </div>
            <p className="mt-1 whitespace-pre-wrap text-[12.5px] text-ink-primary">
              {result.description || result.manual_reason}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 rounded-[8px] border border-border-default bg-surface p-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-semibold text-ink-muted">
              Submission Terkait
            </div>
            {subId ? (
              <Link
                to={`/submissions/${subId}`}
                className="mt-0.5 inline-block font-mono text-[12px] font-semibold text-brand-teal underline-offset-2 hover:underline"
              >
                {subId} &rarr;
              </Link>
            ) : (
              <span className="text-[12px] text-ink-muted">—</span>
            )}
          </div>

          <div>
            <div className="text-[11px] font-semibold text-ink-muted">
              Program Studi
            </div>
            <div className="mt-0.5 text-[12px] font-medium text-ink-primary">
              {programLabel || result.program_code || result.program_id || '—'}
            </div>
          </div>

          {method?.formula && (
            <div className="sm:col-span-2">
              <div className="text-[11px] font-semibold text-ink-muted">
                Formula Metode
              </div>
              <code className="mt-1 block overflow-x-auto rounded bg-surface-subtle px-2.5 py-1.5 font-mono text-[11.5px] text-ink-secondary">
                {method.formula}
              </code>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {canManual && onOpenManual && (
              <Button size="sm" variant="outline" onClick={onOpenManual}>
                Input Skor Manual
              </Button>
            )}
            {onOpenThread && (
              <Button size="sm" variant="outline" onClick={onOpenThread}>
                Komentar &amp; Riwayat
              </Button>
            )}
            {status === 'failed' && onRecalculate && (
              <Button
                size="sm"
                variant="outline"
                isLoading={isRecalculating}
                onClick={onRecalculate}
              >
                Hitung Ulang
              </Button>
            )}
          </div>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </ActionModal>
  )
}
