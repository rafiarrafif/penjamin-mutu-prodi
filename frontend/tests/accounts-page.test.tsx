import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import AccountsPage from '@/app/(app)/accounts/page'
import { ToastProvider } from '@/components/ui/toast'

vi.mock('@/features/session/session-context', () => ({
  SESSION_QUERY_KEY: ['session', 'current'],
  useSession: () => ({
    role: 'director',
    account: {
      id: 'dir-1',
      fullname: 'Direktur Mutu',
      email: 'direktur@uns.ac.id',
      role: 'director',
      sex: 'male',
      is_verified: true,
    },
  }),
}))

vi.mock('@/features/accounts/use-accounts', () => ({
  ALL_ACCOUNTS_KEY: ['accounts', 'all'],
  useAllAccountsQuery: () => ({
    data: [
      {
        id: 'lec-1',
        fullname: 'Dr. Budi Santoso',
        email: 'budi@uns.ac.id',
        role: 'lecturer',
        sex: 'male',
        phone_no: '081234',
        address: 'Surakarta',
        is_verified: true,
      },
    ],
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreateAccountMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useEditFromAdminMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteFromAdminMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRestoreAccountMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSoftDeletedAccountsQuery: () => ({ data: [], isFetching: false }),
  useApproveProvisionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

describe('AccountsPage render & UserDetailModal flow', () => {
  it('renders 3 tabs, lists users, and opens UserDetailModal with inline edit', () => {
    const qc = new QueryClient()
    render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <ToastProvider>
            <AccountsPage />
          </ToastProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Semua User')).toBeInTheDocument()
    expect(screen.getByText('Buat User')).toBeInTheDocument()
    expect(screen.getByText('Verifikasi User')).toBeInTheDocument()
    expect(screen.getByText('Dr. Budi Santoso')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Dr. Budi Santoso'))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText('Detail User')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Edit' }))
    expect(screen.getByText('Edit Detail User')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Dr. Budi Santoso')).toBeInTheDocument()
  })
})
