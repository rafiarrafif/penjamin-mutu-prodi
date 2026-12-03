import { render, screen } from '@testing-library/react'
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { POST as contactAdminPost } from '@/app/api/contact-admin/route'
import { Button } from '@/components/ui/button'

describe('Button & Contact Admin Request Flow', () => {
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

  it('rejects invalid payload with 422 and accepts valid admin request with 201 ticketId', async () => {
    const invalidReq = new NextRequest('http://localhost:5173/api/contact-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderName: 'A',
        senderEmail: 'bukan-email',
        requestedRole: 'lecturer',
      }),
    })

    const invalidRes = await contactAdminPost(invalidReq)
    expect(invalidRes.status).toBe(422)
    const invalidJson = (await invalidRes.json()) as { success: boolean }
    expect(invalidJson.success).toBe(false)

    const validReq = new NextRequest('http://localhost:5173/api/contact-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderName: 'Rina Wulandari',
        senderEmail: 'rina@staff.uns.ac.id',
        requestedRole: 'lecturer',
        reason: 'unverified',
        status: '403',
        notes: 'Mohon persetujuan akun PIC Sains Data.',
      }),
    })

    const validRes = await contactAdminPost(validReq)
    expect(validRes.status).toBe(201)
    const validJson = (await validRes.json()) as {
      success: boolean
      ticketId: string
    }
    expect(validJson.success).toBe(true)
    expect(validJson.ticketId).toMatch(/^SPM-\d{8}-[A-Z0-9]{4}$/)
  })
})
