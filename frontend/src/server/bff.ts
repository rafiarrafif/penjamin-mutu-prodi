import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  getBackendEndpoint,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../lib/auth/cookies'
import {
  handleMultiprodiFallback,
  MULTIPRODI_ROUTES,
} from './multiprodi-bff'

const MAX_MULTIPART_BYTES = 11 * 1024 * 1024 // ~11 MB (10 MB file + multipart overhead)
const UPSTREAM_TIMEOUT_MS = 60_000

function jsonResponse(
  body: unknown,
  status = 200,
  headers?: HeadersInit,
): Response {
  const resHeaders = new Headers(headers)
  if (!resHeaders.has('Content-Type')) {
    resHeaders.set('Content-Type', 'application/json; charset=utf-8')
  }
  return new Response(JSON.stringify(body), { status, headers: resHeaders })
}

function isRequestHttps(request: Request): boolean {
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
  if (forwarded) return forwarded === 'https'
  try {
    return new URL(request.url).protocol === 'https:'
  } catch {
    return false
  }
}

function serializeCookie(
  name: string,
  value: string,
  options: ReturnType<typeof getSessionCookieOptions> & { maxAge?: number },
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`]
  parts.push(`Path=${options.path || '/'}`)
  if (typeof options.maxAge === 'number') {
    parts.push(`Max-Age=${options.maxAge}`)
  }
  if (options.httpOnly) parts.push('HttpOnly')
  if (options.secure) parts.push('Secure')
  if (options.sameSite) {
    const sameSite =
      options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1)
    parts.push(`SameSite=${sameSite}`)
  }
  return parts.join('; ')
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {}
  const result: Record<string, string> = {}
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) {
      try {
        result[key] = decodeURIComponent(val)
      } catch {
        result[key] = val
      }
    }
  }
  return result
}

export async function handleProxy(
  request: Request,
  joinedPath: string,
): Promise<Response> {
  const url = new URL(request.url)
  const search = url.search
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
      return jsonResponse(
        {
          success: false,
          status: 413,
          message: {
            title: 'Ukuran file melebihi batas',
            description: 'Ukuran file melebihi batas maksimum 10 MB.',
          },
          errors: [],
        },
        413,
      )
    }
  }

  const cookies = parseCookieHeader(request.headers.get('cookie'))
  const token = cookies[SESSION_COOKIE_NAME]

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
    if (MULTIPRODI_ROUTES.has(joinedPath) && typeof body === 'string') {
      const fallback = await handleMultiprodiFallback(joinedPath, body)
      if (fallback) return fallback
    }
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    return jsonResponse(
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
      isTimeout ? 504 : 502,
    )
  }

  const rawText = await upstreamResponse.text()
  const isMiniworldRoute = joinedPath.startsWith('miniworld/')
  if (
    (MULTIPRODI_ROUTES.has(joinedPath) || isMiniworldRoute) &&
    ([404, 405, 501].includes(upstreamResponse.status) ||
      (isMiniworldRoute && upstreamResponse.status >= 500)) &&
    typeof body === 'string'
  ) {
    const fallback = await handleMultiprodiFallback(joinedPath, body)
    if (fallback) {
      const nextHeaders = new Headers(fallback.headers)
      nextHeaders.set('X-Miniworld-Mode', 'local-fallback')
      return new Response(fallback.body, {
        status: fallback.status,
        headers: nextHeaders,
      })
    }
  }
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

  const resHeaders = new Headers()
  if (
    (upstreamResponse.status === 401 && !isAuthEndpoint) ||
    (isRevokeEndpoint &&
      (upstreamResponse.ok || upstreamResponse.status === 404))
  ) {
    resHeaders.append(
      'Set-Cookie',
      serializeCookie(SESSION_COOKIE_NAME, '', {
        ...getSessionCookieOptions(isRequestHttps(request)),
        maxAge: 0,
      }),
    )
  }

  // Audit trail: operasi tulis via proxy dicatat (best-effort).
  if (
    request.method !== 'GET' &&
    request.method !== 'HEAD' &&
    !isAuthEndpoint &&
    typeof body === 'string'
  ) {
    const operationMatch = body.match(
      /"operationType"\s*:\s*"(CREATE|UPDATE|DELETE)"/,
    )
    if (operationMatch) {
      const actor = await resolveSessionActor(request)
      void appendAuditLog({
        actorId: actor?.accountId ?? 'anon',
        actorEmail: actor?.email,
        role: actor?.role ?? 'anon',
        action: operationMatch[1],
        endpoint: `/${joinedPath}`,
        method: request.method,
        status: upstreamResponse.status,
        ok: upstreamResponse.ok,
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? undefined,
      }).catch(() => undefined)
    }
  }

  return jsonResponse(parsedBody, upstreamResponse.status, resHeaders)
}

export async function handleApiAuthCallback(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const code = params.get('code')
  const state = params.get('state')
  const providerError = params.get('error')

  if (providerError) {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: {
          title: 'Otorisasi Google ditolak',
          description: `Permintaan masuk ditolak oleh Google (${providerError}).`,
        },
        errors: [],
      },
      400,
    )
  }

  if (!code || !state) {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: {
          title: 'Parameter callback tidak valid',
          description: 'Parameter code dan state wajib disertakan.',
        },
        errors: [],
      },
      400,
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
      void appendFailedLogin({
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? undefined,
        status: payload.status ?? upstream.status,
        reason: payload.message?.title || 'Auth failed',
      }).catch(() => undefined)
      return jsonResponse(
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
        payload.status ?? upstream.status ?? 400,
      )
    }

    const headers = new Headers()
    headers.append(
      'Set-Cookie',
      serializeCookie(
        SESSION_COOKIE_NAME,
        token,
        getSessionCookieOptions(isRequestHttps(request)),
      ),
    )
    return jsonResponse(
      {
        success: true,
        status: 200,
        message: payload.message ?? {
          title: 'Autentikasi berhasil',
          description: 'Sesi aktif telah disimpan.',
        },
        data: [{ authenticated: true }],
      },
      200,
      headers,
    )
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 502,
        message: {
          title: 'Server autentikasi tidak terjangkau',
          description: 'Tidak dapat menghubungi backend saat verifikasi login.',
        },
        errors: [],
      },
      502,
    )
  }
}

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
        is_verified?: boolean
        email?: string
        fullname?: string
      }
    }
    if (!claims.account) return null
    return {
      ...claims.account,
      isVerified: claims.account.isVerified ?? claims.account.is_verified,
    }
  } catch {
    return null
  }
}

function redirectResponse(location: URL | string, cookieHeader?: string): Response {
  const headers = new Headers({ Location: location.toString() })
  if (cookieHeader) {
    headers.append('Set-Cookie', cookieHeader)
  }
  return new Response(null, { status: 307, headers })
}

export async function handleGoogleCallbackRedirect(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url)
  const origin = reqUrl.origin
  const params = reqUrl.searchParams
  const providerError = params.get('error')
  const code = params.get('code')
  const state = params.get('state')

  if (providerError) {
    return redirectResponse(
      buildContactAdminUrl(origin, {
        reason: 'denied',
        title: 'Otorisasi Google ditolak',
        description: `Permintaan masuk ditolak atau dibatalkan oleh Google (${providerError}).`,
      }),
    )
  }

  if (!code || !state) {
    return redirectResponse(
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
      void appendFailedLogin({
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? undefined,
        status: payload.status ?? upstream.status,
        reason: payload.message?.title || 'Auth failed (redirect)',
      }).catch(() => undefined)
      return redirectResponse(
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

    const cookieStr = serializeCookie(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(isRequestHttps(request)),
    )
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
      return redirectResponse(unverifiedUrl, cookieStr)
    }

    return redirectResponse(new URL('/dashboard', origin), cookieStr)
  } catch {
    return redirectResponse(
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

/* ---------------------------------------------------------------------------
 * Utilitas sesi, penyimpanan lokal (BFF), notifikasi, audit & login log.
 * Seluruh fitur ini berjalan di BFF tanpa menyentuh backend.
 * ------------------------------------------------------------------------ */

export interface SessionActor {
  accountId: string
  role: string
  email?: string
  fullname?: string
}

const actorCache = new Map<string, { actor: SessionActor; expiresAt: number }>()
const ACTOR_CACHE_TTL_MS = 60_000

export async function resolveSessionActor(
  request: Request,
): Promise<SessionActor | null> {
  const cookies = parseCookieHeader(request.headers.get('cookie'))
  const token = cookies[SESSION_COOKIE_NAME]
  if (!token) return null

  const cached = actorCache.get(token)
  if (cached && cached.expiresAt > Date.now()) return cached.actor

  try {
    const res = await fetch(`${getBackendEndpoint()}/session/current`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ operationType: 'READ' }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return null
    const payload = (await res.json()) as {
      data?: Array<{
        account?: {
          id?: string
          role?: string
          email?: string
          fullname?: string
        }
      }>
    }
    const acc = payload.data?.[0]?.account
    if (!acc?.id || !acc?.role) return null
    const actor: SessionActor = {
      accountId: acc.id,
      role: String(acc.role).toLowerCase(),
      email: acc.email,
      fullname: acc.fullname,
    }
    actorCache.set(token, {
      actor,
      expiresAt: Date.now() + ACTOR_CACHE_TTL_MS,
    })
    return actor
  } catch {
    return null
  }
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || 'unknown'
}

async function readJsonStore<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(path.join(process.cwd(), '.data', file), 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function writeJsonStore(file: string, value: unknown): Promise<void> {
  try {
    const dataDir = path.join(process.cwd(), '.data')
    await mkdir(dataDir, { recursive: true })
    await writeFile(
      path.join(dataDir, file),
      JSON.stringify(value, null, 2),
      'utf-8',
    )
  } catch {
    // lingkungan read-only: penyimpanan lokal bersifat best-effort
  }
}

export interface StoredNotification {
  id: string
  title: string
  body: string
  audience:
    | 'all'
    | 'lecturer'
    | 'verificator'
    | 'admin'
    | 'director'
    | 'department'
  departmentId?: string | null
  departmentName?: string | null
  sentBy: { accountId: string; fullname?: string }
  sentAt: string
  updatedAt?: string
}

const NotificationPayloadObject = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter.').max(160),
  body: z.string().trim().min(3, 'Isi minimal 3 karakter.').max(1000),
  audience: z
    .enum(['all', 'lecturer', 'verificator', 'admin', 'director', 'department'])
    .default('all'),
  departmentId: z.string().trim().nullable().optional(),
  departmentName: z.string().trim().nullable().optional(),
})

const SendNotificationSchema = NotificationPayloadObject.refine(
  (d) => d.audience !== 'department' || Boolean(d.departmentId),
  { message: 'Pilih departemen tujuan terlebih dahulu.', path: ['departmentId'] },
)

async function isUserInDepartment(
  token: string,
  accountId: string,
  accountEmail: string,
  departmentId: string,
): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendEndpoint()}/departments/members/getlist`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        operationType: 'READ',
        department_id: departmentId,
        include_ended: false,
      }),
      cache: 'no-store',
    })
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{ account_id?: string; email?: string }>
      }
      const members = Array.isArray(json.data) ? json.data : []
      return members.some(
        (m) =>
          (m.account_id &&
            m.account_id.toLowerCase() === accountId.toLowerCase()) ||
          (accountEmail &&
            m.email &&
            m.email.toLowerCase() === accountEmail.toLowerCase()),
      )
    }
  } catch {
    // fallback ke getspecific
  }

  try {
    const res = await fetch(`${getBackendEndpoint()}/departments/getspecific`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        operationType: 'READ',
        department_id: departmentId,
      }),
      cache: 'no-store',
    })
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{ active_members?: Array<{ account_id?: string }> }>
      }
      const active = json.data?.[0]?.active_members ?? []
      return active.some(
        (m) =>
          m.account_id &&
          m.account_id.toLowerCase() === accountId.toLowerCase(),
      )
    }
  } catch {
    // ignore
  }
  return false
}

function audienceMatches(
  notification: StoredNotification,
  role: string,
): boolean {
  if (notification.audience === 'all') return true
  const normalized = role.toLowerCase()
  if (notification.audience === 'verificator' && normalized === 'verifier') {
    return true
  }
  return notification.audience === normalized
}

export async function handleListNotifications(
  request: Request,
): Promise<Response> {
  const actor = await resolveSessionActor(request)
  if (!actor) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk membaca notifikasi.',
        },
        errors: [],
      },
      401,
    )
  }

  const all = await readJsonStore<StoredNotification[]>(
    'notifications.json',
    [],
  )
  let visible: StoredNotification[]
  if (actor.role === 'admin' || actor.role === 'director') {
    visible = all
  } else {
    const cookies = parseCookieHeader(request.headers.get('cookie'))
    const token = cookies[SESSION_COOKIE_NAME] || ''
    const deptMembershipCache = new Map<string, boolean>()

    const filtered: StoredNotification[] = []
    for (const n of all) {
      if (n.audience === 'department') {
        if (!n.departmentId || !token) continue
        let isMember = deptMembershipCache.get(n.departmentId)
        if (isMember === undefined) {
          isMember = await isUserInDepartment(
            token,
            actor.accountId,
            actor.email ?? '',
            n.departmentId,
          )
          deptMembershipCache.set(n.departmentId, isMember)
        }
        if (isMember) filtered.push(n)
      } else if (audienceMatches(n, actor.role)) {
        filtered.push(n)
      }
    }
    visible = filtered
  }
  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Daftar notifikasi',
        description: `${visible.length} notifikasi dimuat.`,
      },
      data: visible.slice(0, 100),
    },
    200,
  )
}

export async function handleSendNotification(
  request: Request,
): Promise<Response> {
  const actor = await resolveSessionActor(request)
  if (!actor) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk mengirim notifikasi.',
        },
        errors: [],
      },
      401,
    )
  }
  if (actor.role !== 'admin' && actor.role !== 'director') {
    return jsonResponse(
      {
        success: false,
        status: 403,
        message: {
          title: 'Akses ditolak',
          description: 'Hanya Admin atau Direktur dapat mengirim notifikasi.',
        },
        errors: [],
      },
      403,
    )
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: { title: 'Body tidak valid', description: 'Harus JSON.' },
        errors: [],
      },
      400,
    )
  }

  const parsed = SendNotificationSchema.safeParse(rawBody)
  if (!parsed.success) {
    return jsonResponse(
      {
        success: false,
        status: 422,
        message: {
          title: 'Validasi gagal',
          description:
            parsed.error.issues[0]?.message || 'Periksa kembali isian.',
        },
        errors: parsed.error.issues.map((issue) => ({
          field: String(issue.path[0] ?? 'form'),
          message: issue.message,
        })),
      },
      422,
    )
  }

  const notification: StoredNotification = {
    id: randomUUID(),
    title: parsed.data.title,
    body: parsed.data.body,
    audience: parsed.data.audience,
    ...(parsed.data.audience === 'department'
      ? {
          departmentId: parsed.data.departmentId ?? null,
          departmentName: parsed.data.departmentName ?? null,
        }
      : { departmentId: null, departmentName: null }),
    sentBy: { accountId: actor.accountId, fullname: actor.fullname },
    sentAt: new Date().toISOString(),
  }

  const existing = await readJsonStore<StoredNotification[]>(
    'notifications.json',
    [],
  )
  await writeJsonStore(
    'notifications.json',
    [notification, ...existing].slice(0, 200),
  )

  return jsonResponse(
    {
      success: true,
      status: 201,
      message: {
        title: 'Notifikasi terkirim',
        description: 'Notifikasi tersimpan dan akan tampil bagi penerima.',
      },
      data: [notification],
    },
    201,
  )
}

const UpdateNotificationSchema = NotificationPayloadObject.extend({
  id: z.string().trim().min(1, 'ID notifikasi wajib diisi.'),
}).refine(
  (d) => d.audience !== 'department' || Boolean(d.departmentId),
  { message: 'Pilih departemen tujuan terlebih dahulu.', path: ['departmentId'] },
)

const DeleteNotificationSchema = z.object({
  id: z.string().trim().min(1, 'ID notifikasi wajib diisi.'),
})

export async function handleUpdateNotification(
  request: Request,
): Promise<Response> {
  const actor = await resolveSessionActor(request)
  if (!actor) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk mengubah notifikasi.',
        },
        errors: [],
      },
      401,
    )
  }
  if (actor.role !== 'admin' && actor.role !== 'director') {
    return jsonResponse(
      {
        success: false,
        status: 403,
        message: {
          title: 'Akses ditolak',
          description: 'Hanya Admin atau Direktur dapat mengubah notifikasi.',
        },
        errors: [],
      },
      403,
    )
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: { title: 'Body tidak valid', description: 'Harus JSON.' },
        errors: [],
      },
      400,
    )
  }

  const parsed = UpdateNotificationSchema.safeParse(rawBody)
  if (!parsed.success) {
    return jsonResponse(
      {
        success: false,
        status: 422,
        message: {
          title: 'Validasi gagal',
          description:
            parsed.error.issues[0]?.message || 'Periksa kembali isian.',
        },
        errors: parsed.error.issues.map((issue) => ({
          field: String(issue.path[0] ?? 'form'),
          message: issue.message,
        })),
      },
      422,
    )
  }

  const existing = await readJsonStore<StoredNotification[]>(
    'notifications.json',
    [],
  )
  const idx = existing.findIndex((item) => item.id === parsed.data.id)
  if (idx === -1) {
    return jsonResponse(
      {
        success: false,
        status: 404,
        message: {
          title: 'Notifikasi tidak ditemukan',
          description: 'Notifikasi mungkin sudah dihapus.',
        },
        errors: [],
      },
      404,
    )
  }

  const updated: StoredNotification = {
    ...existing[idx],
    title: parsed.data.title,
    body: parsed.data.body,
    audience: parsed.data.audience,
    departmentId:
      parsed.data.audience === 'department'
        ? (parsed.data.departmentId ?? null)
        : null,
    departmentName:
      parsed.data.audience === 'department'
        ? (parsed.data.departmentName ?? null)
        : null,
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  await writeJsonStore('notifications.json', next)

  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Notifikasi diperbarui',
        description: 'Perubahan notifikasi berhasil disimpan.',
      },
      data: [updated],
    },
    200,
  )
}

export async function handleDeleteNotification(
  request: Request,
): Promise<Response> {
  const actor = await resolveSessionActor(request)
  if (!actor) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk menghapus notifikasi.',
        },
        errors: [],
      },
      401,
    )
  }
  if (actor.role !== 'admin' && actor.role !== 'director') {
    return jsonResponse(
      {
        success: false,
        status: 403,
        message: {
          title: 'Akses ditolak',
          description: 'Hanya Admin atau Direktur dapat menghapus notifikasi.',
        },
        errors: [],
      },
      403,
    )
  }

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: { title: 'Body tidak valid', description: 'Harus JSON.' },
        errors: [],
      },
      400,
    )
  }

  const parsed = DeleteNotificationSchema.safeParse(rawBody)
  if (!parsed.success) {
    return jsonResponse(
      {
        success: false,
        status: 422,
        message: {
          title: 'Validasi gagal',
          description:
            parsed.error.issues[0]?.message || 'ID notifikasi wajib diisi.',
        },
        errors: [],
      },
      422,
    )
  }

  const existing = await readJsonStore<StoredNotification[]>(
    'notifications.json',
    [],
  )
  const filtered = existing.filter((item) => item.id !== parsed.data.id)
  if (filtered.length === existing.length) {
    return jsonResponse(
      {
        success: false,
        status: 404,
        message: {
          title: 'Notifikasi tidak ditemukan',
          description: 'Notifikasi mungkin sudah dihapus.',
        },
        errors: [],
      },
      404,
    )
  }

  await writeJsonStore('notifications.json', filtered)

  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Notifikasi dihapus',
        description: 'Notifikasi berhasil dihapus.',
      },
      data: [],
    },
    200,
  )
}

/* ------------------------------ Audit log ------------------------------- */

export interface AuditLogEntry {
  id: string
  ts: string
  actorId: string
  actorEmail?: string
  role: string
  action: string
  endpoint: string
  method: string
  status: number
  ok: boolean
  ip: string
  userAgent?: string
}

export async function appendAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'ts'>,
): Promise<void> {
  const full: AuditLogEntry = {
    ...entry,
    id: randomUUID(),
    ts: new Date().toISOString(),
  }
  const existing = await readJsonStore<AuditLogEntry[]>('audit-logs.json', [])
  await writeJsonStore('audit-logs.json', [full, ...existing].slice(0, 1000))
}

async function requireAdminActor(
  request: Request,
): Promise<{ actor: SessionActor } | { response: Response }> {
  const actor = await resolveSessionActor(request)
  if (!actor) {
    return {
      response: jsonResponse(
        {
          success: false,
          status: 401,
          message: {
            title: 'Tidak terautentikasi',
            description: 'Sesi aktif diperlukan.',
          },
          errors: [],
        },
        401,
      ),
    }
  }
  if (actor.role !== 'admin' && actor.role !== 'director') {
    return {
      response: jsonResponse(
        {
          success: false,
          status: 403,
          message: {
            title: 'Akses ditolak',
            description: 'Hanya Admin atau Direktur dapat membaca log.',
          },
          errors: [],
        },
        403,
      ),
    }
  }
  return { actor }
}

export async function handleListAuditLogs(
  request: Request,
): Promise<Response> {
  const guard = await requireAdminActor(request)
  if ('response' in guard) return guard.response

  const logs = await readJsonStore<AuditLogEntry[]>('audit-logs.json', [])
  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Audit log',
        description: `${logs.length} entri dimuat.`,
      },
      data: logs.slice(0, 200),
    },
    200,
  )
}

/* --------------------------- Failed login log --------------------------- */

export interface FailedLoginEntry {
  id: string
  ts: string
  ip: string
  userAgent?: string
  status: number
  reason: string
}

export async function appendFailedLogin(entry: {
  ip: string
  userAgent?: string
  status: number
  reason: string
}): Promise<void> {
  const full: FailedLoginEntry = {
    ...entry,
    id: randomUUID(),
    ts: new Date().toISOString(),
  }
  const existing = await readJsonStore<FailedLoginEntry[]>(
    'failed-login-logs.json',
    [],
  )
  await writeJsonStore(
    'failed-login-logs.json',
    [full, ...existing].slice(0, 500),
  )
}

export async function handleListFailedLoginLogs(
  request: Request,
): Promise<Response> {
  const guard = await requireAdminActor(request)
  if ('response' in guard) return guard.response

  const logs = await readJsonStore<FailedLoginEntry[]>(
    'failed-login-logs.json',
    [],
  )
  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Log login gagal',
        description: `${logs.length} entri dimuat.`,
      },
      data: logs.slice(0, 200),
    },
    200,
  )
}

const ContactAdminPayloadSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(255, 'Nama lengkap maksimal 255 karakter.'),
  senderEmail: z
    .string()
    .trim()
    .email('Format email Google tidak valid.')
    .max(255, 'Email maksimal 255 karakter.'),
  requestedRole: z.enum(['lecturer', 'verificator', 'admin']),
  reason: z.string().trim().max(80).optional().default('manual'),
  status: z.string().trim().max(20).optional().default(''),
  errorTitle: z.string().trim().max(255).optional().default(''),
  errorDescription: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
})

export interface StoredAdminRequest {
  ticketId: string
  submittedAt: string
  senderName: string
  senderEmail: string
  requestedRole: 'lecturer' | 'verificator' | 'admin'
  reason: string
  status: string
  errorTitle: string
  errorDescription: string
  notes: string
  reviewStatus?: 'pending' | 'approved' | 'rejected'
  reviewedAt?: string
}

const DEFAULT_ADMIN_EMAIL =
  process.env.VITE_ADMIN_EMAIL?.trim() ||
  process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() ||
  'spm-prodi@staff.uns.ac.id'

function generateTicketId(now: Date): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SPM-${y}${m}${d}-${rand}`
}

async function persistAdminRequest(entry: StoredAdminRequest): Promise<void> {
  try {
    const dataDir = path.join(process.cwd(), '.data')
    const filePath = path.join(dataDir, 'admin-requests.json')
    await mkdir(dataDir, { recursive: true })

    let existing: StoredAdminRequest[] = []
    try {
      const raw = await readFile(filePath, 'utf-8')
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        existing = parsed as StoredAdminRequest[]
      }
    } catch {
      existing = []
    }

    const existingIdx = existing.findIndex(
      (item) =>
        (item.reviewStatus ?? 'pending') === 'pending' &&
        item.senderEmail.trim().toLowerCase() ===
          entry.senderEmail.trim().toLowerCase(),
    )

    let updated: StoredAdminRequest[]
    if (existingIdx >= 0) {
      const prev = existing[existingIdx]
      const merged: StoredAdminRequest = {
        ...prev,
        ...entry,
        ticketId: prev.ticketId,
        reviewStatus: 'pending',
      }
      updated = [
        merged,
        ...existing.filter((_, idx) => idx !== existingIdx),
      ].slice(0, 200)
    } else {
      updated = [entry, ...existing].slice(0, 200)
    }
    await writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8')
  } catch {
    // Non-fatal fallback on read-only environments
  }
}

export async function handleContactAdmin(request: Request): Promise<Response> {
  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: {
          title: 'Permintaan tidak valid',
          description: 'Body request harus berupa JSON yang valid.',
        },
        errors: [],
      },
      400,
    )
  }

  const parsed = ContactAdminPayloadSchema.safeParse(rawBody)
  if (!parsed.success) {
    return jsonResponse(
      {
        success: false,
        status: 422,
        message: {
          title: 'Validasi formulir gagal',
          description:
            parsed.error.issues[0]?.message ||
            'Periksa kembali isian formulir Anda.',
        },
        errors: parsed.error.issues.map((issue) => ({
          field: String(issue.path[0] ?? 'form'),
          message: issue.message,
        })),
      },
      422,
    )
  }

  const now = new Date()
  const ticketId = generateTicketId(now)
  const submittedAt = now.toISOString()

  const record: StoredAdminRequest = {
    ticketId,
    submittedAt,
    senderName: parsed.data.senderName,
    senderEmail: parsed.data.senderEmail,
    requestedRole: parsed.data.requestedRole,
    reason: parsed.data.reason,
    status: parsed.data.status,
    errorTitle: parsed.data.errorTitle,
    errorDescription: parsed.data.errorDescription,
    notes: parsed.data.notes,
    reviewStatus: 'pending',
  }

  await persistAdminRequest(record)

  const webhookUrl = process.env.ADMIN_REQUEST_WEBHOOK_URL?.trim()
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // Do not fail user feedback if optional webhook is unreachable
    }
  }

  return jsonResponse(
    {
      success: true,
      status: 201,
      ticketId,
      submittedAt,
      adminEmail: DEFAULT_ADMIN_EMAIL,
      message: {
        title: 'Permohonan akses berhasil dikirim',
        description: `Pesan Anda telah diteruskan kepada Admin dengan nomor tiket ${ticketId}.`,
      },
    },
    201,
  )
}

async function readAdminRequestsFile(): Promise<StoredAdminRequest[]> {
  try {
    const filePath = path.join(process.cwd(), '.data', 'admin-requests.json')
    const raw = await readFile(filePath, 'utf-8')
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    const seenPendingEmails = new Set<string>()
    const deduped: StoredAdminRequest[] = []
    for (const item of parsed as StoredAdminRequest[]) {
      const status = item.reviewStatus ?? 'pending'
      const emailKey = (item.senderEmail ?? '').trim().toLowerCase()
      if (status === 'pending' && emailKey) {
        if (seenPendingEmails.has(emailKey)) continue
        seenPendingEmails.add(emailKey)
      }
      deduped.push(item)
    }
    return deduped
  } catch {
    return []
  }
}

export async function handleListAdminRequests(
  request: Request,
): Promise<Response> {
  const cookies = parseCookieHeader(request.headers.get('cookie'))
  if (!cookies[SESSION_COOKIE_NAME]) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk melihat permohonan akun.',
        },
        errors: [],
      },
      401,
    )
  }

  const items = await readAdminRequestsFile()
  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Daftar permohonan akun',
        description: 'Berhasil memuat permohonan akses.',
      },
      data: items.map((item) => ({
        ...item,
        reviewStatus: item.reviewStatus ?? 'pending',
      })),
    },
    200,
  )
}

const UpdateAdminRequestSchema = z.object({
  ticketId: z.string().min(1),
  reviewStatus: z.enum(['approved', 'rejected']),
})

export async function handleUpdateAdminRequest(
  request: Request,
): Promise<Response> {
  const cookies = parseCookieHeader(request.headers.get('cookie'))
  if (!cookies[SESSION_COOKIE_NAME]) {
    return jsonResponse(
      {
        success: false,
        status: 401,
        message: {
          title: 'Tidak terautentikasi',
          description: 'Sesi aktif diperlukan untuk memproses permohonan.',
        },
        errors: [],
      },
      401,
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonResponse(
      {
        success: false,
        status: 400,
        message: { title: 'Body tidak valid', description: 'Harus JSON.' },
        errors: [],
      },
      400,
    )
  }

  const parsed = UpdateAdminRequestSchema.safeParse(body)
  if (!parsed.success) {
    return jsonResponse(
      {
        success: false,
        status: 422,
        message: {
          title: 'Payload tidak valid',
          description: 'ticketId dan reviewStatus wajib diisi.',
        },
        errors: [],
      },
      422,
    )
  }

  const items = await readAdminRequestsFile()
  const now = new Date().toISOString()
  let found = false
  const updated = items.map((item) => {
    if (item.ticketId === parsed.data.ticketId) {
      found = true
      return {
        ...item,
        reviewStatus: parsed.data.reviewStatus,
        reviewedAt: now,
      }
    }
    return item
  })

  if (!found) {
    return jsonResponse(
      {
        success: false,
        status: 404,
        message: {
          title: 'Tiket tidak ditemukan',
          description: `Tiket ${parsed.data.ticketId} tidak ditemukan.`,
        },
        errors: [],
      },
      404,
    )
  }

  const dataDir = path.join(process.cwd(), '.data')
  await mkdir(dataDir, { recursive: true })
  await writeFile(
    path.join(dataDir, 'admin-requests.json'),
    JSON.stringify(updated, null, 2),
    'utf-8',
  )

  return jsonResponse(
    {
      success: true,
      status: 200,
      message: {
        title: 'Status permohonan diperbarui',
        description: `Tiket ${parsed.data.ticketId} ditandai sebagai ${parsed.data.reviewStatus}.`,
      },
      data: updated.filter((i) => i.ticketId === parsed.data.ticketId),
    },
    200,
  )
}
