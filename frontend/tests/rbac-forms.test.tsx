import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { describe, expect, it, vi } from 'vitest'
import { RoleGate } from '@/components/shared/RoleGate'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import * as sessionHook from '@/features/session/session-context'
import {
  CreateFrequencyFormSchema,
  PeriodFormSchema,
  type PeriodFormValues,
} from '@/lib/api/schemas/document'

function renderWithQueryClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  )
}

function mockRole(role: 'lecturer' | 'verificator' | 'admin' | 'director') {
  vi.spyOn(sessionHook, 'useSession').mockReturnValue({
    account: {
      id: 'acc-1',
      fullname: 'Pengguna Uji',
      email: 'uji@simutu.ac.id',
      role,
      sex: 'male',
      isVerified: true,
    },
    sessionId: 'sess-1',
    role,
    isLoading: false,
    isAuthenticated: true,
    refetchSession: vi.fn(),
    logout: vi.fn(),
    isLoggingOut: false,
  })
}

describe('RoleGate & Master Document Form Validation', () => {
  it('hides admin actions for lecturer/verificator and shows them for admin/director', () => {
    mockRole('lecturer')
    const { rerender } = renderWithQueryClient(
      <RoleGate min="admin" fallback={<span>Akses terbatas</span>}>
        <button type="button">Buat Akun</button>
      </RoleGate>,
    )
    expect(screen.queryByText('Buat Akun')).not.toBeInTheDocument()
    expect(screen.getByText('Akses terbatas')).toBeInTheDocument()

    mockRole('verificator')
    rerender(
      <RoleGate min="admin" fallback={<span>Akses terbatas</span>}>
        <button type="button">Buat Akun</button>
      </RoleGate>,
    )
    expect(screen.queryByText('Buat Akun')).not.toBeInTheDocument()

    mockRole('admin')
    rerender(
      <RoleGate min="admin" fallback={<span>Akses terbatas</span>}>
        <button type="button">Buat Akun</button>
      </RoleGate>,
    )
    expect(screen.getByText('Buat Akun')).toBeInTheDocument()

    mockRole('director')
    rerender(
      <RoleGate min="director">
        <button type="button">Approve Akun</button>
      </RoleGate>,
    )
    expect(screen.getByText('Approve Akun')).toBeInTheDocument()
  })

  it('validates frequency code pattern and prevents invalid submit', async () => {
    const onValidSubmit = vi.fn()

    function TestFrequencyForm() {
      const form = useForm({
        resolver: zodResolver(CreateFrequencyFormSchema),
        defaultValues: { code: '', label: '' },
      })
      return (
        <form onSubmit={form.handleSubmit(onValidSubmit)}>
          <FormField
            label="Kode Frekuensi"
            error={form.formState.errors.code?.message}
            {...form.register('code')}
          />
          <FormField
            label="Label Frekuensi"
            error={form.formState.errors.label?.message}
            {...form.register('label')}
          />
          <Button type="submit">Simpan</Button>
        </form>
      )
    }

    render(<TestFrequencyForm />)

    fireEvent.change(screen.getByLabelText(/Kode Frekuensi/i), {
      target: { value: 'kode pakai spasi!' },
    })
    fireEvent.change(screen.getByLabelText(/Label Frekuensi/i), {
      target: { value: 'Label Valid' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText(
        /Hanya huruf, angka, garis bawah \(_\), dan tanda hubung \(-\)/i,
      ),
    ).toBeInTheDocument()
    expect(onValidSubmit).not.toHaveBeenCalled()
  })

  it('validates period end_date >= start_date on form submit', async () => {
    const onValidSubmit = vi.fn()

    function TestPeriodForm() {
      const form = useForm<z.input<typeof PeriodFormSchema>, unknown, PeriodFormValues>({
        resolver: zodResolver(PeriodFormSchema),
        defaultValues: {
          frequency_code: 'SEMESTER',
          label: 'Ganjil 2026',
          year: 2026,
          month: '',
          semester: '1',
          start_date: '2026-10-01',
          end_date: '2026-09-01',
        },
      })
      return (
        <form onSubmit={form.handleSubmit(onValidSubmit)}>
          <FormField
            label="Tanggal Mulai"
            error={form.formState.errors.start_date?.message}
            {...form.register('start_date')}
          />
          <FormField
            label="Tanggal Selesai"
            error={form.formState.errors.end_date?.message}
            {...form.register('end_date')}
          />
          <Button type="submit">Simpan Periode</Button>
        </form>
      )
    }

    render(<TestPeriodForm />)
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Periode' }))

    expect(
      await screen.findByText(
        /Tanggal selesai harus sama atau setelah tanggal mulai/i,
      ),
    ).toBeInTheDocument()
    expect(onValidSubmit).not.toHaveBeenCalled()

    await waitFor(() => expect(onValidSubmit).not.toHaveBeenCalled())
  })
})
