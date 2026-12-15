import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  canCrudDepartments,
  canCrudMasterData,
  canReadReferenceData,
  canReviewSubmissions,
  canUploadSubmissions,
  isReadOnlyRole,
} from '@/features/session/rbac'
import {
  CreateSubmissionFormSchema,
  SubmissionSchema,
} from '@/lib/api/schemas/submission'
import { validateScoringFormula } from '@/lib/scoring/formula-engine'

describe('System Smoke & Contract Verification', () => {
  it('verifies all frontend API call paths exist in OpenAPI specs or BFF fallbacks', () => {
    const specFiles = [
      'docs/openapi-server1.json',
      'docs/openapi-backend-v3-multiprodi.json',
    ]
    const specPaths = new Set<string>(['/accounts/restore'])
    for (const rel of specFiles) {
      const full = path.resolve(process.cwd(), rel)
      if (!fs.existsSync(full)) continue
      const spec = JSON.parse(fs.readFileSync(full, 'utf8')) as {
        paths: Record<string, unknown>
      }
      for (const p of Object.keys(spec.paths)) specPaths.add(p)
    }

    const srcRoot = path.resolve(process.cwd(), 'src')
    const discoveredCalls: Array<{ file: string; apiPath: string }> = []

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir)) {
        const full = path.join(dir, entry)
        if (fs.statSync(full).isDirectory()) {
          walk(full)
        } else if (/\.(ts|tsx)$/.test(entry)) {
          const text = fs.readFileSync(full, 'utf8')
          const re = /\bcall(?:Multipart)?(?:<[^>]+>)?\(\s*['"]([^'"]+)['"]/g
          let match: RegExpExecArray | null
          while ((match = re.exec(text))) {
            discoveredCalls.push({
              file: path.relative(srcRoot, full),
              apiPath: match[1],
            })
          }
        }
      }
    }

    walk(srcRoot)

    expect(discoveredCalls.length).toBeGreaterThan(0)
    const missing = discoveredCalls.filter(
      (c) => !specPaths.has(c.apiPath) && !specPaths.has(`/scoring${c.apiPath}`),
    )
    expect(missing).toEqual([])
  })

  it('validates submission proof_link and is_public contract', () => {
    const parsed = SubmissionSchema.parse({
      id: '123e4567-e89b-12d3-a456-426614174000',
      data_requirement_id: '123e4567-e89b-12d3-a456-426614174001',
      period_id: '123e4567-e89b-12d3-a456-426614174002',
      status: 'hold',
      created_at: '2026-12-10T18:49:19.275Z',
      proof_link: 'https://drive.google.com/file/d/example',
      is_public: true,
      entry: {
        id: '123e4567-e89b-12d3-a456-426614174003',
        file_name: 'eap.csv',
        file_type: 'text/csv',
        file_size_bytes: 1024,
        is_secret: false,
      },
    })
    expect(parsed.is_public).toBe(true)
    expect(parsed.proof_link).toBe('https://drive.google.com/file/d/example')

    const validForm = CreateSubmissionFormSchema.safeParse({
      data_requirement_id: 'req-1',
      period_id: 'per-1',
      proof_link: 'https://uns.ac.id/dokumen.pdf',
      is_secret: false,
      is_public: true,
    })
    expect(validForm.success).toBe(true)

    const invalidUrlForm = CreateSubmissionFormSchema.safeParse({
      data_requirement_id: 'req-1',
      period_id: 'per-1',
      proof_link: 'not-a-valid-url',
      is_secret: false,
      is_public: false,
    })
    expect(invalidUrlForm.success).toBe(false)
  })

  it('enforces A/B role permission matrix across lecturer, verificator, admin, and director', () => {
    expect(canReadReferenceData('lecturer')).toBe(true)
    expect(canUploadSubmissions('lecturer')).toBe(true)
    expect(canReviewSubmissions('lecturer')).toBe(false)
    expect(canCrudMasterData('lecturer')).toBe(false)

    expect(isReadOnlyRole('verificator')).toBe(true)
    expect(canReadReferenceData('verificator')).toBe(true)
    expect(canUploadSubmissions('verificator')).toBe(false)
    expect(canReviewSubmissions('verificator')).toBe(false)

    expect(canCrudMasterData('admin')).toBe(true)
    expect(canCrudDepartments('admin')).toBe(true)
    expect(canReviewSubmissions('admin')).toBe(true)

    expect(canCrudMasterData('director')).toBe(true)
    expect(canCrudDepartments('director')).toBe(true)
    expect(canReviewSubmissions('director')).toBe(true)
  })

  it('validates standard mathjs scoring functions and rejects unsupported aliases', () => {
    expect(validateScoringFormula('round(mean(nilai_eap), 2)', ['nilai_eap']).valid).toBe(true)
    expect(validateScoringFormula('sum(nilai_eap) / count(nilai_eap)', ['nilai_eap']).valid).toBe(true)

    const avgAttempt = validateScoringFormula('avg(nilai_eap)', ['nilai_eap'])
    expect(avgAttempt.valid).toBe(false)
    expect(avgAttempt.error).toContain('mean')
  })
})
