import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TasklistWidget } from '@/components/dashboard/TasklistWidget'
import { UserSearchSelect } from '@/components/shared/UserSearchSelect'
import { ToastProvider } from '@/components/ui/toast'
import {
  emptyStringToNull,
  omitEmptyStrings,
  toFormData,
  toIsoDateOnly,
} from '@/lib/adapters/payload'

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

describe('Payload Adapters & Shared Architecture', () => {
  it('normalizes empty strings, dates, and FormData cleanly', () => {
    expect(
      emptyStringToNull({ name: 'Test', description: '' }, ['description']),
    ).toEqual({
      name: 'Test',
      description: null,
    })

    expect(omitEmptyStrings({ a: '1', b: '', c: undefined })).toEqual({
      a: '1',
    })

    expect(toIsoDateOnly('2026-12-06T03:00:00.000Z')).toBe('2026-12-06')

    const fd = toFormData({ title: 'Dokumen', skip: null })
    expect(fd.get('title')).toBe('Dokumen')
    expect(fd.has('skip')).toBe(false)
  })

  it('UserSearchSelect displays Nama and NIP but emits uuid', async () => {
    const onChange = vi.fn()
    renderWithProviders(
      <UserSearchSelect
        label="Pegawai"
        value=""
        onChange={onChange}
        options={[
          {
            uuid: '11111111-1111-1111-1111-111111111111',
            fullname: 'Dr. Budi Santoso',
            nip: '198801012015041001',
            email: 'budi@uns.ac.id',
            role: 'lecturer',
          },
          {
            uuid: '22222222-2222-2222-2222-222222222222',
            fullname: 'Siti Aminah, M.Kom',
            nip: '199002022018032001',
            email: 'siti@uns.ac.id',
            role: 'admin',
          },
        ]}
      />,
    )

    const input = screen.getByLabelText(/Pegawai/i)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '19880101' } })

    await waitFor(
      () => {
        expect(
          screen.getByText(/Dr\. Budi Santoso — NIP: 198801012015041001/),
        ).toBeInTheDocument()
      },
      { timeout: 1500 },
    )

    fireEvent.click(
      screen.getByText(/Dr\. Budi Santoso — NIP: 198801012015041001/),
    )
    expect(onChange).toHaveBeenCalledWith(
      '11111111-1111-1111-1111-111111111111',
    )
  })

  it('TasklistWidget renders derived tasks and top-right Tambah Task button', async () => {
    renderWithProviders(
      <TasklistWidget
        requirements={[
          {
            id: 'req-1',
            dataCategoryId: 'cat-1',
            frequencyCode: 'semester',
            name: 'RPS Mata Kuliah',
          },
        ]}
        activePeriods={[
          {
            id: 'per-1',
            frequencyCode: 'semester',
            label: 'Ganjil 2026',
            year: 2026,
            startDate: '2026-08-01',
            endDate: '2026-12-31',
          },
        ]}
        submissions={[]}
      />,
    )

    expect(
      screen.getByRole('button', { name: /Tambah Task/i }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText(/Unggah bukti: RPS Mata Kuliah \(Ganjil 2026\)/),
    ).toBeInTheDocument()
  })
})
