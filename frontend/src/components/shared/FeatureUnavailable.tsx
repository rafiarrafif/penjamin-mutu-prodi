'use client'

import { Card, CardDescription, CardTitle } from '@/components/ui/card'

export function FeatureUnavailable({
  title = 'Fitur tidak tersedia',
  description = 'Fitur ini tidak termasuk kewenangan peran Anda saat ini.',
}: {
  title?: string
  description?: string
}) {
  return (
    <Card padding="lg" className="max-w-[560px]">
      <CardTitle className="text-[16px]">{title}</CardTitle>
      <CardDescription className="mt-1">{description}</CardDescription>
    </Card>
  )
}
