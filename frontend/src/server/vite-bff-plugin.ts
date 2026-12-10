import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import type { Plugin, Connect } from 'vite'
import {
  handleApiAuthCallback,
  handleContactAdmin,
  handleGoogleCallbackRedirect,
  handleListAdminRequests,
  handleProxy,
  handleUpdateAdminRequest,
  handleListNotifications,
  handleSendNotification,
  handleUpdateNotification,
  handleDeleteNotification,
  handleListAuditLogs,
  handleListFailedLoginLogs,
} from './bff'

function firstHeaderValue(header: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(header) ? header[0] : header
  return raw?.split(',')[0]?.trim() || undefined
}

function defaultAppAuthority(): string {
  const host = process.env.APP_HOST?.trim() || 'localhost'
  const port = process.env.APP_PORT?.trim() || '5173'
  return `${host}:${port}`
}

function toWebRequest(req: IncomingMessage): Request {
  const proto = firstHeaderValue(req.headers['x-forwarded-proto']) || 'http'
  const host =
    firstHeaderValue(req.headers['x-forwarded-host']) ||
    firstHeaderValue(req.headers.host) ||
    defaultAppAuthority()
  const url = `${proto}://${host}${req.url || '/'}`

  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v)
    } else {
      headers.set(key, value)
    }
  }

  const method = req.method || 'GET'
  const hasBody = method !== 'GET' && method !== 'HEAD'
  const init: RequestInit & { duplex?: 'half' } = {
    method,
    headers,
    ...(hasBody
      ? {
          body: Readable.toWeb(req) as ReadableStream<Uint8Array>,
          duplex: 'half' as const,
        }
      : {}),
  }

  return new Request(url, init)
}

async function sendWebResponse(res: ServerResponse, webRes: Response): Promise<void> {
  res.statusCode = webRes.status

  const setCookies =
    typeof webRes.headers.getSetCookie === 'function'
      ? webRes.headers.getSetCookie()
      : []

  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return
    res.setHeader(key, value)
  })

  if (setCookies.length > 0) {
    res.setHeader('Set-Cookie', setCookies)
  }

  const buffer = Buffer.from(await webRes.arrayBuffer())
  res.end(buffer)
}

function createBffMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const rawUrl = req.url || '/'
    const pathname = rawUrl.split('?')[0] || '/'

    try {
      if (pathname.startsWith('/api/proxy/')) {
        const joinedPath = pathname.slice('/api/proxy/'.length)
        const webRes = await handleProxy(toWebRequest(req), joinedPath)
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/auth/callback' && req.method === 'GET') {
        const webRes = await handleApiAuthCallback(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/accounts/auth/callback/google' && req.method === 'GET') {
        const webRes = await handleGoogleCallbackRedirect(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/contact-admin' && req.method === 'POST') {
        const webRes = await handleContactAdmin(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/admin-requests' && req.method === 'GET') {
        const webRes = await handleListAdminRequests(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/admin-requests' && req.method === 'PATCH') {
        const webRes = await handleUpdateAdminRequest(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/notifications' && req.method === 'GET') {
        const webRes = await handleListNotifications(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/notifications' && req.method === 'POST') {
        const webRes = await handleSendNotification(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/notifications' && req.method === 'PATCH') {
        const webRes = await handleUpdateNotification(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/notifications' && req.method === 'DELETE') {
        const webRes = await handleDeleteNotification(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/audit-logs' && req.method === 'GET') {
        const webRes = await handleListAuditLogs(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }

      if (pathname === '/api/failed-login-logs' && req.method === 'GET') {
        const webRes = await handleListFailedLoginLogs(toWebRequest(req))
        await sendWebResponse(res, webRes)
        return
      }
    } catch (err) {
      next(err)
      return
    }

    next()
  }
}

export function bffMiddlewarePlugin(): Plugin {
  return {
    name: 'spm-prodi-bff-middleware',
    configureServer(server) {
      server.middlewares.use(createBffMiddleware())
    },
    configurePreviewServer(server) {
      server.middlewares.use(createBffMiddleware())
    },
  }
}
