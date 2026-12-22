import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  countSubmissionsByStatus,
  filterPeriodsByFrequency,
  getActivePeriods,
  parseBulkApproveEmails,
} from '@/features/derived/use-derived'
import {
  base64ToBlob,
  isSafePreviewMimeType,
} from '@/lib/api/download'
import type { Period } from '@/lib/api/schemas/document'
import { MAX_FILE_SIZE_BYTES, type Submission } from '@/lib/api/schemas/submission'

describe('SIMUTU v2 Submissions, Entries & Derived Helpers', () => {
  it('decodes base64 to Blob accurately in chunks', async () => {
    const sampleText = 'SIMUTU Penjaminan Mutu PDF/Doc Test Content 12345!'
    const encoded = btoa(sampleText)
    const blob = base64ToBlob(encoded, 'text/plain')

    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('text/plain')
    expect(blob.size).toBe(sampleText.length)
  })

  it('allows preview only for PDF and safe raster images (blocks HTML/SVG)', () => {
    expect(isSafePreviewMimeType('application/pdf', 'pdf')).toBe(true)
    expect(isSafePreviewMimeType('image/png', 'png')).toBe(true)
    expect(isSafePreviewMimeType('image/jpeg', 'jpg')).toBe(true)
    expect(isSafePreviewMimeType('text/html', 'html')).toBe(false)
    expect(isSafePreviewMimeType('image/svg+xml', 'svg')).toBe(false)
    expect(
      isSafePreviewMimeType(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'docx',
      ),
    ).toBe(false)
  })

  it('filters periods by frequencyCode and active date range', () => {
    const periods: Period[] = [
      {
        id: 'p1',
        frequencyCode: 'SEMESTER',
        label: 'Ganjil 2026',
        year: 2026,
        month: null,
        semester: 1,
        startDate: '2026-08-01',
        endDate: '2026-12-31',
      },
      {
        id: 'p2',
        frequencyCode: 'TAHUNAN',
        label: 'Tahun 2025',
        year: 2025,
        month: null,
        semester: null,
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      },
    ]

    expect(filterPeriodsByFrequency(periods, 'SEMESTER')).toHaveLength(1)
    expect(filterPeriodsByFrequency(periods, 'TAHUNAN')[0].id).toBe('p2')
    expect(getActivePeriods(periods, '2026-12-03').map((p) => p.id)).toEqual([
      'p1',
    ])
  })

  it('counts submission statuses and parses unique bulk approve emails', () => {
    const subs: Submission[] = [
      {
        id: 's1',
        data_requirement_id: 'r1',
        period_id: 'p1',
        account_id_submitter: 'u1',
        program_study_id: null,
        program_id: null,
        program_code: null,
        program_name: null,
        program_study: null,
        status: 'hold',
        version: 1,
        is_late: false,
        created_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 's2',
        data_requirement_id: 'r2',
        period_id: 'p1',
        account_id_submitter: 'u1',
        program_study_id: null,
        program_id: null,
        program_code: null,
        program_name: null,
        program_study: null,
        status: 'accept',
        version: 1,
        is_late: false,
        created_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 's3',
        data_requirement_id: 'r3',
        period_id: 'p1',
        account_id_submitter: 'u1',
        program_study_id: null,
        program_id: null,
        program_code: null,
        program_name: null,
        program_study: null,
        status: 'revision',
        version: 1,
        is_late: false,
        created_at: '2026-12-01T00:00:00Z',
      },
    ]

    expect(countSubmissionsByStatus(subs)).toEqual({
      total: 3,
      hold: 1,
      accept: 1,
      reject: 0,
      revision: 1,
    })

    expect(
      parseBulkApproveEmails(
        'a@simutu.ac.id, b@simutu.ac.id\nA@simutu.ac.id; c@simutu.ac.id',
      ),
    ).toEqual(['a@simutu.ac.id', 'b@simutu.ac.id', 'c@simutu.ac.id'])
  })

  it('renders StatusBadge labels for all submission states', () => {
    const { rerender } = render(<StatusBadge status="hold" />)
    expect(screen.getByText('Menunggu review')).toBeInTheDocument()

    rerender(<StatusBadge status="accept" />)
    expect(screen.getByText('Diterima')).toBeInTheDocument()

    rerender(<StatusBadge status="reject" />)
    expect(screen.getByText('Ditolak')).toBeInTheDocument()

    rerender(<StatusBadge status="revision" />)
    expect(screen.getByText('Perlu revisi')).toBeInTheDocument()
  })

  it('rejects files larger than 10.485.760 bytes in FileDropzone', () => {
    const onSelect = vi.fn()
    const onClientError = vi.fn()

    render(
      <FileDropzone
        file={null}
        onFileSelect={onSelect}
        onClientError={onClientError}
      />,
    )

    const input = screen.getByLabelText(/Unggah berkas/i) as HTMLInputElement
    const bigFile = new File(['x'], 'terlalu-besar.pdf', {
      type: 'application/pdf',
    })
    Object.defineProperty(bigFile, 'size', { value: MAX_FILE_SIZE_BYTES + 1 })

    fireEvent.change(input, { target: { files: [bigFile] } })

    expect(onSelect).toHaveBeenCalledWith(null)
    expect(screen.getByRole('alert')).toHaveTextContent(/melebihi batas maksimum 10 MB/i)

    const validFile = new File(['ok'], 'dokumen-mutu.pdf', {
      type: 'application/pdf',
    })
    fireEvent.change(input, { target: { files: [validFile] } })
    expect(onSelect).toHaveBeenLastCalledWith(validFile)
  })
})
