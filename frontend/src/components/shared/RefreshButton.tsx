'use client'

import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface RefreshButtonProps {
  onRefresh: () => void | Promise<unknown>
  isRefreshing?: boolean
  label?: string
  title?: string
  className?: string
}

export function RefreshButton({
  onRefresh,
  isRefreshing = false,
  label = 'Muat Ulang',
  title = 'Muat ulang data bagian ini saja tanpa me-refresh seluruh halaman',
  className,
}: RefreshButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      title={title}
      disabled={isRefreshing}
      onClick={() => void onRefresh()}
      className={className}
    >
      <RefreshCw
        className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
      />
      {isRefreshing ? 'Memuat...' : label}
    </Button>
  )
}
