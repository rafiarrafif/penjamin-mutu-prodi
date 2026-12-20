'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call } from '@/lib/api/client'
import { z } from 'zod'

export const MiniworldRowSchema = z
  .object({
    id: z.string(),
    submission_id: z.string().optional(),
    data_requirement_id: z.string().optional(),
    requirement_name: z.string().nullable().optional(),
    program_study_id: z.string().nullable().optional(),
    program_code: z.string().nullable().optional(),
    period_id: z.string().nullable().optional(),
    period_label: z.string().nullable().optional(),
    cohort_year: z.string().nullable().optional(),
    miniworld_table: z.string().default('custom_csv'),
    row_index: z.number().optional(),
    data: z.record(z.unknown()).default({}),
    is_superseded: z.boolean().optional(),
    created_at: z.string().optional(),
  })
  .passthrough()

export type MiniworldRow = z.infer<typeof MiniworldRowSchema>

export const MiniworldViewCalcResultSchema = z
  .object({
    view_name: z.string(),
    row_count: z.number(),
    cohort_years: z.array(z.string()).default([]),
    formula: z.string(),
    ok: z.boolean(),
    value: z.unknown().nullable(),
    error: z.string().nullable().optional(),
    sample_columns: z.array(z.string()).default([]),
  })
  .passthrough()

export type MiniworldViewCalcResult = z.infer<
  typeof MiniworldViewCalcResultSchema
>

export const MINIWORLD_TABLES = [
  { value: '', label: 'Semua Tabel Miniworld' },
  { value: 'lecturers', label: 'lecturers (Dosen / NDTPS)' },
  { value: 'cohorts', label: 'cohorts (Angkatan & Mahasiswa)' },
  { value: 'research', label: 'research (Penelitian)' },
  { value: 'community_service', label: 'community_service (PkM)' },
  { value: 'publications', label: 'publications (Publikasi & HKI)' },
  { value: 'achievements', label: 'achievements (Prestasi)' },
  { value: 'tracer_responses', label: 'tracer_responses (Tracer Study)' },
  { value: 'courses', label: 'courses (Kurikulum & Praktikum)' },
  { value: 'partnerships', label: 'partnerships (Kerjasama)' },
  { value: 'custom_csv', label: 'custom_csv (Lainnya)' },
] as const

export const MINIWORLD_VIEWS = [
  {
    value: 'vw_all_rows',
    label: 'vw_all_rows — Evaluasi Formula Atas Baris Terfilter',
    table: '',
    defaultFormula: 'count(submission_id)',
  },
  {
    value: 'vw_ndtps',
    label: 'vw_ndtps — Rekap Dosen Tetap (lecturers)',
    table: 'lecturers',
    defaultFormula: 'count(NIDN)',
  },
  {
    value: 'vw_cohorts_summary',
    label: 'vw_cohorts_summary — Rekap Angkatan (cohorts)',
    table: 'cohorts',
    defaultFormula: 'mean(Nilai_EAP)',
  },
  {
    value: 'vw_research_summary',
    label: 'vw_research_summary — Rekap Penelitian (research)',
    table: 'research',
    defaultFormula: 'count(Judul)',
  },
  {
    value: 'vw_pkm_summary',
    label: 'vw_pkm_summary — Rekap Pengabdian (community_service)',
    table: 'community_service',
    defaultFormula: 'count(Judul)',
  },
  {
    value: 'vw_publications_summary',
    label: 'vw_publications_summary — Rekap Publikasi (publications)',
    table: 'publications',
    defaultFormula: 'count(Judul)',
  },
  {
    value: 'vw_achievements_summary',
    label: 'vw_achievements_summary — Rekap Prestasi (achievements)',
    table: 'achievements',
    defaultFormula: 'count(Nama)',
  },
  {
    value: 'vw_tracer_summary',
    label: 'vw_tracer_summary — Rekap Tracer Study (tracer_responses)',
    table: 'tracer_responses',
    defaultFormula: 'count(NIM)',
  },
] as const

export const MINIWORLD_KEYS = {
  rows: (filters?: Record<string, unknown>) =>
    ['miniworld', 'rows', filters ?? {}] as const,
}

export function useMiniworldRowsQuery(filters?: {
  miniworld_table?: string
  program_study_id?: string
  period_id?: string
  cohort_year?: string
  data_requirement_id?: string
  search?: string
  include_superseded?: boolean
}) {
  return useQuery<MiniworldRow[]>({
    queryKey: MINIWORLD_KEYS.rows(filters),
    staleTime: 15_000,
    queryFn: async () => {
      const res = await call('/miniworld/rows', 'READ', filters ?? {}, {
        schema: MiniworldRowSchema,
      })
      return res.data
    },
  })
}

export function useIngestCsvToMiniworldMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      submission_id: string
      data_requirement_id: string
      requirement_name?: string
      program_study_id?: string | null
      program_code?: string | null
      period_id?: string | null
      period_label?: string | null
      default_year?: number | string | null
      headers: string[]
      rows: string[][]
    }) => call('/miniworld/ingest', 'CREATE', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['miniworld'] })
    },
  })
}

export function useCalculateMiniworldViewMutation() {
  return useMutation({
    mutationFn: (payload: {
      view_name: string
      miniworld_table?: string
      data_requirement_id?: string
      program_study_id?: string
      period_id?: string
      cohort_year?: string
      formula?: string
    }) =>
      call('/miniworld/views/calculate', 'READ', payload, {
        schema: MiniworldViewCalcResultSchema,
      }),
  })
}

export function useBackendMiniworldRecordsQuery(
  endpoint:
    | '/miniworld/lecturers/getalllist'
    | '/miniworld/students/cohorts/getalllist'
    | '/miniworld/research/projects/getalllist'
    | '/miniworld/communityservice/projects/getalllist'
    | '/miniworld/publications/getalllist'
    | '/miniworld/achievements/records/getalllist'
    | '/miniworld/achievements/tracer/getalllist'
    | '/miniworld/curriculum/courses/getalllist',
  enabled = true,
) {
  return useQuery<Record<string, unknown>[]>({
    queryKey: ['miniworld', 'backend-records', endpoint] as const,
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      try {
        const res = await call(endpoint, 'READ', { page: 1, limit: 100 })
        return Array.isArray(res.data)
          ? (res.data as Record<string, unknown>[])
          : []
      } catch {
        return []
      }
    },
  })
}
