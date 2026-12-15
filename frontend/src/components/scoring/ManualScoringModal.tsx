'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useManualScoringMutation } from '@/features/scoring/use-scoring'
import {
  canFinalizeOrOverrideScore,
  canInputManualScore,
} from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { formatApiError } from '@/lib/api/errors'
import { ManualScoreFormSchema } from '@/lib/api/schemas/scoring'

interface ManualScoringModalProps {
  open: boolean
  onClose: () => void
  resultId?: string
  programId: string
  scoringMethodId: string
  periodId?: string
  dataSubmissionId?: string
  currentAutoScore?: number | null
  currentFinalScore?: number | null
  isProvisional?: boolean
}

export default function ManualScoringModal({
  open,
  onClose,
  resultId,
  programId,
  scoringMethodId,
  periodId,
  dataSubmissionId,
  currentAutoScore,
  currentFinalScore,
  isProvisional,
}: ManualScoringModalProps) {
  const { account, role } = useSession()
  const manualMut = useManualScoringMutation()

  const canDraft = canInputManualScore(role)
  const canFinal = canFinalizeOrOverrideScore(role)

  const [score, setScore] = useState(
    currentFinalScore !== null && currentFinalScore !== undefined
      ? String(currentFinalScore)
      : '',
  )
  const [reason, setReason] = useState('')
  const [source, setSource] = useState<'MANUAL' | 'OVERRIDE'>(
    currentAutoScore !== null && currentAutoScore !== undefined
      ? 'OVERRIDE'
      : 'MANUAL',
  )
  const [status, setStatus] = useState<'DRAFT' | 'FINAL'>(
    canFinal ? 'FINAL' : 'DRAFT',
  )
  const [error, setError] = useState<string | null>(null)

  if (!open || !canDraft) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const parsed = ManualScoreFormSchema.safeParse({
      manual_score: score,
      manual_reason: reason,
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Input tidak valid')
      return
    }
    try {
      await manualMut.mutateAsync({
        result_id: resultId,
        program_id: programId,
        scoring_method_id: scoringMethodId,
        period_id: periodId,
        data_submission_id: dataSubmissionId,
        manual_score: parsed.data.manual_score,
        manual_reason: parsed.data.manual_reason,
        source,
        status: canFinal ? status : 'DRAFT',
        is_provisional: isProvisional,
        actor_id: account?.id,
        actor_name: account?.fullname,
      })
      onClose()
    } catch (err) {
      setError(formatApiError(err))
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Input Skor Manual atau Override"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-[10px] border border-[#DCE7EF] bg-white p-5 shadow-lg">
        <h2 className="text-base font-bold text-[#1E252B]">
          Input Skor Manual / Override
        </h2>
        <p className="mt-1 text-[12px] text-ink-muted">
          {canFinal
            ? 'Admin/Dekan/Direktur dapat memfinalkan (FINAL) atau meng-override skor otomatis.'
            : 'Verifikator menginput skor manual berstatus DRAFT untuk difinalkan Admin/Dekan.'}
        </p>

        {currentAutoScore !== null && currentAutoScore !== undefined && (
          <div className="mt-3 rounded-[6px] bg-[#F5F9FC] px-3 py-2 text-[12px]">
            Skor Otomatis Saat Ini:{' '}
            <strong className="font-mono">{currentAutoScore.toFixed(4)}</strong>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <Label htmlFor="manual-score" className="text-[12px]">
              Skor (0 – 4) *
            </Label>
            <Input
              id="manual-score"
              type="number"
              step="0.01"
              min="0"
              max="4"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="Contoh: 3.50"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <Label htmlFor="manual-source" className="text-[12px]">
                Sumber
              </Label>
              <select
                id="manual-source"
                className="h-9 w-full rounded-[6px] border border-input bg-background px-2.5 text-[13px]"
                value={source}
                onChange={(e) =>
                  setSource(e.target.value as 'MANUAL' | 'OVERRIDE')
                }
              >
                <option value="MANUAL">MANUAL</option>
                <option value="OVERRIDE">OVERRIDE</option>
              </select>
            </div>
            <div>
              <Label htmlFor="manual-status" className="text-[12px]">
                Status
              </Label>
              <select
                id="manual-status"
                disabled={!canFinal}
                className="h-9 w-full rounded-[6px] border border-input bg-background px-2.5 text-[13px] disabled:opacity-60"
                value={canFinal ? status : 'DRAFT'}
                onChange={(e) =>
                  setStatus(e.target.value as 'DRAFT' | 'FINAL')
                }
              >
                <option value="DRAFT">DRAFT</option>
                {canFinal && <option value="FINAL">FINAL</option>}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="manual-reason" className="text-[12px]">
              Deskripsi / Alasan Scoring Manual *
            </Label>
            <textarea
              id="manual-reason"
              rows={3}
              className="w-full rounded-[6px] border border-input bg-background p-2.5 text-[13px]"
              placeholder="Jelaskan deskripsi penilaian manual (disimpan ke scoring_result.description)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={manualMut.isPending}>
              {manualMut.isPending ? 'Menyimpan...' : 'Simpan Skor'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
