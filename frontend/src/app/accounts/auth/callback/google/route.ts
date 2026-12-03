import { NextResponse, type NextRequest } from 'next/server'
import {
  getBackendEndpoint,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/cookies'

function buildContactAdminUrl(
  origin: string,
  opts: {
    reason: string
    status?: number
    title: string
    description: string
    name?: string
    email?: string
  },
) {
  const url = new URL('/contact-admin', origin)
  url.searchParams.set('reason', opts.reason)
  url.searchParams.set('title', opts.title)
  url.searchParams.set('description', opts.description)
  if (opts.status) url.searchParams.set('status', String(opts.status))
  if (opts.name) url.searchParams.set('name', opts.name)
  if (opts.email) url.searchParams.set('email', opts.email)
  return url
}

function decodeJwtAccountHint(token: string): {
  isVerified?: boolean
  email?: string
  fullname?: string
} | null {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = Buffer.from(base64, 'base64').toString('utf-8')
    const claims = JSON.parse(json) as {
      account?: {
        isVerified?: boolean
        email?: string
        fullname?: string
      }
    }
    return claims.account ?? null
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin
  const params = request.nextUrl.searchParams
  const providerError = params.get('error')
  const code = params.get('code')
  const state = params.get('state')

  if (providerError) {
    return NextResponse.redirect(
      buildContactAdminUrl(origin, {
        reason: 'denied',
        title: 'Otorisasi Google ditolak',
        description: `Permintaan masuk ditolak atau dibatalkan oleh Google (${providerError}).`,
      }),
    )
  }

  if (!code || !state) {
    return NextResponse.redirect(
      buildContactAdminUrl(origin, {
        reason: 'invalid_callback',
        status: 400,
        title: 'Parameter callback tidak valid',
        description:
          'URL callback tidak membawa parameter code dan state yang diperlukan.',
      }),
    )
  }

  try {
    const query = new URLSearchParams({ code, state })
    const upstream = await fetch(
      `${getBackendEndpoint()}/accounts/auth/callback/google?${query.toString()}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      },
    )

    const payload = (await upstream.json()) as {
      success?: boolean
      status?: number
      message?: { title?: string; description?: string }
      data?: Array<{ token?: string }>
    }

    const token = payload.data?.[0]?.token
    if (!upstream.ok || !payload.success || !token) {
      return NextResponse.redirect(
        buildContactAdminUrl(origin, {
          reason: 'auth_failed',
          status: payload.status ?? upstream.status,
          title: payload.message?.title || 'Akun belum terdaftar atau belum disetujui',
          description:
            payload.message?.description ||
            'Akun Google Anda belum terdaftar atau belum disetujui oleh Admin/Direktur.',
        }),
      )
    }

    const accountHint = decodeJwtAccountHint(token)
    if (accountHint?.isVerified === false) {
      const unverifiedUrl = buildContactAdminUrl(origin, {
        reason: 'unverified',
        status: 403,
        name: accountHint.fullname,
        email: accountHint.email,
        title: 'Akun Belum Disetujui Admin / Direktur',
        description:
          'Akun Google Anda sudah terdaftar namun belum mendapat persetujuan verifikasi. Silakan kirim permohonan persetujuan akun ke Admin di bawah ini.',
      })
      const response = NextResponse.redirect(unverifiedUrl)
      response.cookies.set(
        SESSION_COOKIE_NAME,
        token,
        getSessionCookieOptions(),
      )
      return response
    }

    const response = NextResponse.redirect(new URL('/dashboard', origin))
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions())
    return response
  } catch {
    return NextResponse.redirect(
      buildContactAdminUrl(origin, {
        reason: 'upstream_unreachable',
        status: 502,
        title: 'Gagal menghubungi server autentikasi',
        description:
          'Server backend tidak merespons saat memverifikasi callback Google.',
      }),
    )
  }
}
