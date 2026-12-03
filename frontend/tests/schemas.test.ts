import { describe, expect, it } from 'vitest'
import {
  CreateAccountFormSchema,
  DeleteFromAdminFormSchema,
} from '@/lib/api/schemas/account'
import {
  AssignMemberFormSchema,
  CreateDepartmentFormSchema,
} from '@/lib/api/schemas/department'
import {
  CreateCategoryFormSchema,
  CreateFrequencyFormSchema,
  PeriodFormSchema,
  RequirementFormSchema,
} from '@/lib/api/schemas/document'
import {
  CreateSubmissionFormSchema,
  ReviewSubmissionFormSchema,
} from '@/lib/api/schemas/submission'

describe('Zod Form Schemas', () => {
  describe('CreateAccountFormSchema', () => {
    it('accepts valid account payload', () => {
      const result = CreateAccountFormSchema.safeParse({
        fullname: 'Dr. Budi Santoso',
        email: 'budi@simutu.ac.id',
        role: 'lecturer',
        sex: 'male',
        phone_no: '08123456789',
        address: 'Jl. Kampus No. 1',
      })
      expect(result.success).toBe(true)
    })

    it('rejects director role creation and invalid email', () => {
      const result = CreateAccountFormSchema.safeParse({
        fullname: 'Admin Test',
        email: 'bukan-email',
        role: 'director',
        sex: 'male',
      })
      expect(result.success).toBe(false)
    })

    it('enforces max 15 chars on phone_no', () => {
      const result = CreateAccountFormSchema.safeParse({
        fullname: 'User',
        email: 'user@simutu.ac.id',
        role: 'admin',
        sex: 'female',
        phone_no: '0812345678901234',
      })
      expect(result.success).toBe(false)
    })
  })

  describe('DeleteFromAdminFormSchema', () => {
    it('requires valid email', () => {
      expect(
        DeleteFromAdminFormSchema.safeParse({
          email: 'invalid',
          confirmEmail: 'invalid',
        }).success,
      ).toBe(false)
    })
  })

  describe('CreateDepartmentFormSchema & AssignMemberFormSchema', () => {
    it('enforces max 115 chars on department name', () => {
      expect(
        CreateDepartmentFormSchema.safeParse({
          name: 'A'.repeat(116),
          description: '',
        }).success,
      ).toBe(false)
    })

    it('requires valid UUID for member account_id', () => {
      expect(
        AssignMemberFormSchema.safeParse({
          account_id: 'not-a-uuid',
        }).success,
      ).toBe(false)

      expect(
        AssignMemberFormSchema.safeParse({
          account_id: '11111111-1111-4111-8111-111111111111',
        }).success,
      ).toBe(true)
    })
  })

  describe('Master Document Schemas', () => {
    it('validates frequency code pattern ^[A-Za-z0-9_-]+$', () => {
      expect(
        CreateFrequencyFormSchema.safeParse({
          code: 'SEM_2026-1',
          label: 'Per Semester',
        }).success,
      ).toBe(true)

      expect(
        CreateFrequencyFormSchema.safeParse({
          code: 'TIDAK VALID!',
          label: 'Ada Spasi',
        }).success,
      ).toBe(false)
    })

    it('validates category max 250 chars', () => {
      expect(
        CreateCategoryFormSchema.safeParse({ name: 'B'.repeat(251) }).success,
      ).toBe(false)
    })

    it('validates PeriodFormSchema end_date >= start_date and year bounds', () => {
      const invalidDates = PeriodFormSchema.safeParse({
        frequency_code: 'SEMESTER',
        label: 'Ganjil 2026',
        year: 2026,
        semester: '1',
        month: '',
        start_date: '2026-09-01',
        end_date: '2026-08-01',
      })
      expect(invalidDates.success).toBe(false)

      const invalidYear = PeriodFormSchema.safeParse({
        frequency_code: 'SEMESTER',
        label: 'Tahun Lama',
        year: 1999,
        semester: '',
        month: '',
        start_date: '1999-01-01',
        end_date: '1999-12-31',
      })
      expect(invalidYear.success).toBe(false)

      const valid = PeriodFormSchema.safeParse({
        frequency_code: 'SEMESTER',
        label: 'Ganjil 2026',
        year: '2026',
        semester: '1',
        month: '9',
        start_date: '2026-09-01',
        end_date: '2026-12-31',
      })
      expect(valid.success).toBe(true)
      if (valid.success) {
        expect(valid.data.year).toBe(2026)
        expect(valid.data.month).toBe(9)
      }
    })

    it('validates RequirementFormSchema UUID category and non-empty name', () => {
      expect(
        RequirementFormSchema.safeParse({
          category_id: '22222222-2222-4222-8222-222222222222',
          frequency_code: 'SEMESTER',
          name: 'RPS Mata Kuliah Wajib',
        }).success,
      ).toBe(true)

      expect(
        RequirementFormSchema.safeParse({
          category_id: 'slug-bukan-uuid',
          frequency_code: 'SEMESTER',
          name: 'RPS',
        }).success,
      ).toBe(false)
    })
  })

  describe('Submission & Review Schemas (v2)', () => {
    it('requires reviewer_message when review status is reject or revision', () => {
      expect(
        ReviewSubmissionFormSchema.safeParse({
          status: 'accept',
          reviewer_message: '',
        }).success,
      ).toBe(true)

      expect(
        ReviewSubmissionFormSchema.safeParse({
          status: 'reject',
          reviewer_message: '   ',
        }).success,
      ).toBe(false)

      expect(
        ReviewSubmissionFormSchema.safeParse({
          status: 'revision',
          reviewer_message: 'Mohon lampirkan halaman tanda tangan.',
        }).success,
      ).toBe(true)
    })

    it('validates CreateSubmissionFormSchema required fields', () => {
      expect(
        CreateSubmissionFormSchema.safeParse({
          data_requirement_id: 'req-1',
          period_id: 'per-1',
          is_secret: true,
        }).success,
      ).toBe(true)

      expect(
        CreateSubmissionFormSchema.safeParse({
          data_requirement_id: '',
          period_id: 'per-1',
        }).success,
      ).toBe(false)
    })
  })
})
