import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import ContactAdminPage from '@/app/(public)/contact-admin/page'
import { Button } from '@/components/ui/button'
import { ToastProvider } from '@/components/ui/toast'
import * as sessionHook from '@/features/session/session-context'

describe('Button & Contact Admin Notice Page', () => {
  it('renders Google Button with inline flex wrapper and loading text', () => {
    const { rerender } = render(
      <Button variant="google" size="lg">
        <svg data-testid="g-icon" width="18" height="18" />
        <span>Masuk dengan Google</span>
      </Button>,
    )

    const btn = screen.getByRole('button', { name: /Masuk dengan Google/i })
    expect(btn).toBeInTheDocument()
    expect(screen.getByTestId('g-icon')).toBeInTheDocument()

    rerender(
      <Button variant="google" size="lg" isLoading loadingText="Mengarahkan...">
        Masuk dengan Google
      </Button>,
    )
    expect(screen.getByRole('button', { name: /Mengarahkan.../i })).toBeDisabled()
  })

  it('renders unregistered account error notice and official Sains Data contact details', () => {
    vi.spyOn(sessionHook, 'useSession').mockReturnValue({
      account: null,
      sessionId: null,
      role: null,
      isLoading: false,
      isAuthenticated: false,
      refetchSession: vi.fn(),
      logout: vi.fn(),
      isLoggingOut: false,
    })

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={client}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/contact-admin?status=401']}>
            <ContactAdminPage />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    )

    expect(
      screen.getByRole('heading', { name: /Maaf, akun Anda belum terdaftar/i }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText(/Program Studi Sains Data/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/sd\.fatisda@unit\.uns\.ac\.id/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/Gedung FMIPA B Lt 4/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/Jl\. Ir\. Sutami 36A Surakarta, 57126/i).length,
    ).toBeGreaterThan(0)
  })
})
