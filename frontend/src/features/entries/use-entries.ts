'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import {
  DownloadEntryResponseSchema,
  SetEntrySecretResponseSchema,
} from '@/lib/api/schemas/submission'
import {
  SUBMISSIONS_KEY,
  submissionKey,
} from '@/features/submissions/use-submissions'

export function useDownloadEntryMutation() {
  return useMutation({
    gcTime: 0,
    mutationFn: async (entryId: string) => {
      const res = await call(
        '/entries/download',
        'READ',
        { entry_id: entryId },
        { schema: DownloadEntryResponseSchema },
      )
      const payload = res.data[0]
      if (!payload) {
        throw new Error('Berkas tidak ditemukan pada respons server.')
      }
      return payload
    },
  })
}

export function useSetEntrySecretMutation(submissionId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { entry_id: string; is_secret: boolean }) =>
      call(
        '/entries/setsecret',
        'UPDATE',
        { entry_id: vars.entry_id, is_secret: vars.is_secret },
        { schema: SetEntrySecretResponseSchema },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY })
      if (submissionId) {
        void queryClient.invalidateQueries({
          queryKey: submissionKey(submissionId),
        })
      }
    },
  })
}
