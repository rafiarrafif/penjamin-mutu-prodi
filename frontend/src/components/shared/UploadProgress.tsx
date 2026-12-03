import { Button } from '@/components/ui/button'

export function UploadProgress({
  progress,
  isUploading,
  onCancel,
}: {
  progress: number
  isUploading: boolean
  onCancel?: () => void
}) {
  if (!isUploading) return null
  const clamped = Math.max(0, Math.min(100, progress))

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2 rounded-[8px] border border-border-tinted bg-surface-tinted p-3.5"
    >
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-semibold text-ink-primary">
          Mengunggah berkas ke server...
        </span>
        <span className="font-mono font-semibold text-brand-deep tabular-nums">
          {clamped}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div
          className="h-full rounded-full bg-brand-action transition-all duration-200"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {onCancel && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Batalkan Unggah
          </Button>
        </div>
      )}
    </div>
  )
}
