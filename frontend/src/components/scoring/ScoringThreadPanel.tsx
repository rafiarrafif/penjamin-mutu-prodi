'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  useCreateScoringCommentMutation,
  useDeleteScoringCommentMutation,
  useScoringCommentsQuery,
  useScoringHistoryQuery,
} from '@/features/scoring/use-scoring'
import { canCommentOnScore, canCrudMasterData } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ScoringCommentFormSchema } from '@/lib/api/schemas/scoring'

export default function ScoringThreadPanel({
  resultId,
  onClose,
}: {
  resultId: string
  onClose: () => void
}) {
  const { account, role } = useSession()
  const canComment = canCommentOnScore(role)
  const isAdmin = canCrudMasterData(role)

  const commentsQuery = useScoringCommentsQuery(resultId)
  const historyQuery = useScoringHistoryQuery(resultId)
  const createComment = useCreateScoringCommentMutation()
  const deleteComment = useDeleteScoringCommentMutation()

  const [kind, setKind] = useState<'CATATAN' | 'PERTANYAAN' | 'KEPUTUSAN'>(
    'CATATAN',
  )
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const parsed = ScoringCommentFormSchema.safeParse({ kind, body })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Komentar tidak valid')
      return
    }
    await createComment.mutateAsync({
      result_id: resultId,
      kind: parsed.data.kind,
      body: parsed.data.body,
      author_id: account?.id,
      author_name: account?.fullname,
    })
    setBody('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Utas Komentar & Riwayat Skor"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[10px] border border-[#DCE7EF] bg-white p-5 shadow-lg">
        <div className="flex items-center justify-between border-b border-[#E8EEF3] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#1E252B]">
              Komentar &amp; Riwayat Skor
            </h2>
            <div className="font-mono text-[11px] text-ink-muted">
              Result ID: {resultId}
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>

        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-[13px] font-bold text-[#1E252B]">
              Utas Komentar ({commentsQuery.data?.length ?? 0})
            </h3>
            <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {(commentsQuery.data ?? []).map((c) => (
                <div
                  key={c.id}
                  className="rounded-[8px] border border-[#E8EEF3] bg-[#FAFBFD] p-2.5 text-[12px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#1E252B]">
                        {c.author_name || c.author_id}
                      </span>
                      <Badge variant="outline">{c.kind}</Badge>
                    </div>
                    {(isAdmin || c.author_id === account?.id) && (
                      <button
                        type="button"
                        className="text-[11px] text-red-600 hover:underline"
                        onClick={() =>
                          deleteComment.mutate({ id: c.id, result_id: resultId })
                        }
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[#3A4752]">
                    {c.body}
                  </p>
                  <div className="mt-1 text-[10px] text-ink-muted">
                    {c.created_at.slice(0, 19).replace('T', ' ')}
                  </div>
                </div>
              ))}
              {(commentsQuery.data ?? []).length === 0 && (
                <div className="text-[12px] text-ink-muted">
                  Belum ada komentar pada skor ini.
                </div>
              )}
            </div>

            {canComment && (
              <form onSubmit={handleAddComment} className="space-y-2 border-t border-[#E8EEF3] pt-3">
                {error && (
                  <div className="text-[11px] text-red-600">{error}</div>
                )}
                <SearchableSelect
                  aria-label="Jenis Komentar"
                  className="h-8 text-[12px]"
                  value={kind}
                  onChange={(e) =>
                    setKind(
                      e.target.value as 'CATATAN' | 'PERTANYAAN' | 'KEPUTUSAN',
                    )
                  }
                  options={[
                    { value: 'CATATAN', label: 'CATATAN' },
                    { value: 'PERTANYAAN', label: 'PERTANYAAN' },
                    { value: 'KEPUTUSAN', label: 'KEPUTUSAN' },
                  ]}
                />
                <textarea
                  rows={2}
                  className="w-full rounded-[6px] border border-input bg-background p-2 text-[12px]"
                  placeholder="Tulis balasan atau catatan..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={createComment.isPending}>
                  Kirim Komentar
                </Button>
              </form>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-[13px] font-bold text-[#1E252B]">
              Timeline Riwayat Skor (Append-only)
            </h3>
            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {(historyQuery.data ?? []).map((h) => (
                <div
                  key={h.id}
                  className="rounded-[8px] border border-[#E8EEF3] bg-white p-2.5 text-[12px]"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary">{h.event}</Badge>
                    <span className="text-[10.5px] text-ink-muted">
                      {h.created_at.slice(0, 19).replace('T', ' ')}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[12px] text-[#1E252B]">
                    {h.old_score !== null && h.old_score !== undefined
                      ? `${h.old_score} → `
                      : ''}
                    <strong>{h.new_score ?? '-'}</strong>
                  </div>
                  {h.reason && (
                    <div className="mt-0.5 text-[11.5px] text-[#3A4752]">
                      {h.reason}
                    </div>
                  )}
                  <div className="mt-0.5 text-[10.5px] text-ink-muted">
                    Oleh: {h.actor_name || h.actor_id}
                  </div>
                </div>
              ))}
              {(historyQuery.data ?? []).length === 0 && (
                <div className="text-[12px] text-ink-muted">
                  Belum ada riwayat perubahan skor.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
