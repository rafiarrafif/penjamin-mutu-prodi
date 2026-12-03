import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import {
  getBackendEndpoint,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/cookies'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_MULTIPART_BYTES = 11 * 1024 * 1024 // ~11 MB (10 MB file + multipart overhead)
const UPSTREAM_TIMEOUT_MS = 60_000

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params
  const joinedPath = path.join('/')
  const search = request.nextUrl.search
  const targetUrl = `${getBackendEndpoint()}/${joinedPath}${search}`

  const isAuthEndpoint = joinedPath.startsWith('accounts/auth/')
  const isRevokeEndpoint = joinedPath === 'sessions/revokecurrent'

  const contentType = request.headers.get('content-type') || ''
  const isMultipart = contentType.toLowerCase().includes('multipart/form-data')

  if (isMultipart) {
    const contentLengthHeader = request.headers.get('content-length')
    const contentLength = contentLengthHeader
      ? Number.parseInt(contentLengthHeader, 10)
      : 0
    if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
      return NextResponse.json(
        {
          success: false,
          status: 413,
          message: {
            title: 'Ukuran file melebihi batas',
            description: 'Ukuran file melebihi batas maksimum 10 MB.',
          },
          errors: [],
        },
        { status: 413 },
      )
    }
  }

  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value

  const headers = new Headers()
  headers.set('Accept', 'application/json')

  if (contentType) {
    headers.set('Content-Type', contentType)
  }

  if (!isAuthEndpoint && token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let body: BodyInit | undefined
  let needsDuplex = false

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    if (isMultipart && request.body) {
      body = request.body
      needsDuplex = true
    } else {
      body = await request.text()
    }
  }

  let upstreamResponse: Response
  try {
    const fetchInit: RequestInit & { duplex?: 'half' } = {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      ...(needsDuplex ? { duplex: 'half' } : {}),
    }
    upstreamResponse = await fetch(targetUrl, fetchInit)
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    return NextResponse.json(
      {
        success: false,
        status: isTimeout ? 504 : 502,
        message: {
          title: isTimeout
            ? 'Waktu tunggu server habis'
            : 'Server backend tidak terjangkau',
          description: isTimeout
            ? 'Permintaan ke backend melebihi batas waktu 60 detik.'
            : 'Proxy BFF gagal menghubungi server backend. Coba beberapa saat lagi.',
        },
        errors: [],
      },
      { status: isTimeout ? 504 : 502 },
    )
  }

  const rawText = await upstreamResponse.text()
  let parsedBody: unknown = null
  try {
    parsedBody = rawText ? JSON.parse(rawText) : null
  } catch {
    parsedBody = {
      success: false,
      status: upstreamResponse.status,
      message: {
        title: 'Respons server tidak valid',
        description: rawText || 'Server mengembalikan format non-JSON.',
      },
      errors: [],
    }
  }

  const nextResponse = NextResponse.json(parsedBody, {
    status: upstreamResponse.status,
  })

  if (
    (upstreamResponse.status === 401 && !isAuthEndpoint) ||
    (isRevokeEndpoint &&
      (upstreamResponse.ok || upstreamResponse.status === 404))
  ) {
    nextResponse.cookies.set(SESSION_COOKIE_NAME, '', {
      ...getSessionCookieOptions(),
      maxAge: 0,
    })
  }

  return nextResponse
}

export const GET = proxyRequest
export const POST = proxyRequest
export const PUT = proxyRequest
export const PATCH = proxyRequest
export const DELETE = proxyRequest
