import { NextResponse, type NextRequest } from 'next/server'
import {
  getBackendEndpoint,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/cookies'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const code = params.get('code')
  const state = params.get('state')
  const providerError = params.get('error')

  if (providerError) {
    return NextResponse.json(
      {
        success: false,
        status: 400,
        message: {
          title: 'Otorisasi Google ditolak',
          description: `Permintaan masuk ditolak oleh Google (${providerError}).`,
        },
        errors: [],
      },
      { status: 400 },
    )
  }

  if (!code || !state) {
    return NextResponse.json(
      {
        success: false,
        status: 400,
        message: {
          title: 'Parameter callback tidak valid',
          description: 'Parameter code dan state wajib disertakan.',
        },
        errors: [],
      },
      { status: 400 },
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
      errors?: unknown[]
    }

    const token = payload.data?.[0]?.token
    if (!upstream.ok || !payload.success || !token) {
      return NextResponse.json(
        {
          success: false,
          status: payload.status ?? upstream.status,
          message: payload.message ?? {
            title: 'Autentikasi gagal',
            description:
              'Akun belum terdaftar atau email Google belum terverifikasi.',
          },
          errors: payload.errors ?? [],
        },
        { status: payload.status ?? upstream.status ?? 400 },
      )
    }

    const response = NextResponse.json({
      success: true,
      status: 200,
      message: payload.message ?? {
        title: 'Autentikasi berhasil',
        description: 'Sesi aktif telah disimpan.',
      },
      data: [{ authenticated: true }],
    })
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions())
    return response
  } catch {
    return NextResponse.json(
      {
        success: false,
        status: 502,
        message: {
          title: 'Server autentikasi tidak terjangkau',
          description: 'Tidak dapat menghubungi backend saat verifikasi login.',
        },
        errors: [],
      },
      { status: 502 },
    )
  }
}
