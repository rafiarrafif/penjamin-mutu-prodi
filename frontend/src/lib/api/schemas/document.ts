import { z } from 'zod'

export const CategorySchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .passthrough()

export const FrequencySchema = z
  .object({
    code: z.string(),
    label: z.string(),
  })
  .passthrough()

export const PeriodSchema = z
  .object({
    id: z.string(),
    frequencyCode: z.string(),
    label: z.string(),
    year: z.number(),
    month: z.number().nullable().optional(),
    semester: z.number().nullable().optional(),
    startDate: z.string(),
    endDate: z.string(),
    frequency: FrequencySchema.optional(),
  })
  .passthrough()

export const RequirementPicSchema = z
  .object({
    departmentId: z.string(),
    dataRequirementId: z.string(),
    department: z
      .object({
        id: z.string(),
        name: z.string(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()

export const RequirementSchema = z
  .object({
    id: z.string(),
    dataCategoryId: z.string(),
    frequencyCode: z.string(),
    name: z.string(),
    category: CategorySchema.optional(),
    frequency: FrequencySchema.optional(),
    departmentPics: z.array(RequirementPicSchema).optional(),
  })
  .passthrough()

export const CategoryDetailSchema = CategorySchema.extend({
  requirements: z.array(RequirementSchema).optional().default([]),
}).passthrough()

export const CreateCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama kategori wajib diisi')
    .max(250, 'Maksimal 250 karakter'),
})

export const EditCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama kategori wajib diisi')
    .max(255, 'Maksimal 255 karakter'),
})

export const CreateFrequencyFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Kode wajib diisi')
    .max(32, 'Maksimal 32 karakter')
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'Hanya huruf, angka, garis bawah (_), dan tanda hubung (-)',
    ),
  label: z
    .string()
    .trim()
    .min(1, 'Label wajib diisi')
    .max(225, 'Maksimal 225 karakter'),
})

export const EditFrequencyFormSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Label wajib diisi')
    .max(225, 'Maksimal 225 karakter'),
})

export const PeriodFormSchema = z
  .object({
    frequency_code: z.string().trim().min(1, 'Frekuensi wajib dipilih').max(32),
    label: z
      .string()
      .trim()
      .min(1, 'Label periode wajib diisi')
      .max(64, 'Maksimal 64 karakter'),
    year: z.coerce
      .number()
      .int('Harus bilangan bulat')
      .min(2000, 'Minimal tahun 2000')
      .max(2100, 'Maksimal tahun 2100'),
    month: z
      .union([
        z.literal(''),
        z.coerce
          .number()
          .int()
          .min(1, 'Bulan 1–12')
          .max(12, 'Bulan 1–12'),
      ])
      .optional(),
    semester: z.enum(['', '1', '2']).optional(),
    start_date: z.string().min(1, 'Tanggal mulai wajib diisi'),
    end_date: z.string().min(1, 'Tanggal selesai wajib diisi'),
  })
  .refine((data) => data.end_date >= data.start_date, {
    path: ['end_date'],
    message: 'Tanggal selesai harus sama atau setelah tanggal mulai',
  })

export const RequirementFormSchema = z.object({
  category_id: z.string().uuid('Kategori wajib dipilih'),
  frequency_code: z.string().trim().min(1, 'Frekuensi wajib dipilih').max(32),
  name: z
    .string()
    .trim()
    .min(1, 'Nama kebutuhan wajib diisi')
    .max(500, 'Maksimal 500 karakter'),
})

export const ColumnDataTypeSchema = z.enum(['string', 'number', 'boolean'])
export type ColumnDataType = z.infer<typeof ColumnDataTypeSchema>

export const RequirementColumnSchema = z
  .object({
    id: z.string().optional(),
    data_requirement_id: z.string().optional(),
    dataRequirementId: z.string().optional(),
    column_no: z.coerce.number().optional(),
    columnNo: z.coerce.number().optional(),
    name: z.string().optional(),
    column_name: z.string().optional(),
    columnName: z.string().optional(),
    column: z.string().optional(),
    label: z.string().optional(),
    order: z.number().optional(),
    column_order: z.number().optional(),
    position: z.number().optional(),
    data_type: z.string().nullable().optional(),
    dataType: z.string().nullable().optional(),
    column_type: z.string().nullable().optional(),
    columnType: z.string().nullable().optional(),
    type: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
  })
  .passthrough()

export function getRequirementColumnName(
  col: z.infer<typeof RequirementColumnSchema>,
): string {
  return (
    col.name ||
    col.column_name ||
    col.columnName ||
    col.column ||
    col.label ||
    col.id ||
    'kolom'
  )
}

export function getRequirementColumnType(
  col: z.infer<typeof RequirementColumnSchema>,
): ColumnDataType | null {
  const raw = (
    col.data_type ??
    col.dataType ??
    col.column_type ??
    col.columnType ??
    col.type ??
    ''
  )
    .toString()
    .trim()
    .toLowerCase()
  if (raw === 'string' || raw === 'number' || raw === 'boolean') {
    return raw
  }
  return null
}

export type Category = z.infer<typeof CategorySchema>
export type CategoryDetail = z.infer<typeof CategoryDetailSchema>
export type Frequency = z.infer<typeof FrequencySchema>
export type Period = z.infer<typeof PeriodSchema>
export type DataRequirement = z.infer<typeof RequirementSchema>
export type RequirementColumn = z.infer<typeof RequirementColumnSchema>
export type PeriodFormValues = z.infer<typeof PeriodFormSchema>
export type RequirementFormValues = z.infer<typeof RequirementFormSchema>
