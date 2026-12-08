export const SESSION_COOKIE_NAME = 'simutu_session_token'

export function getBackendEndpoint(): string {
  return (
    process.env.BACKEND_ENDPOINT || 'https://server0.simutu.my.id'
  ).replace(/\/+$/, '')
}

export type CookieSameSite = 'lax' | 'strict' | 'none'

function parseSameSite(raw: string | undefined): CookieSameSite {
  const normalized = raw?.trim().toLowerCase()
  if (normalized === 'strict' || normalized === 'none' || normalized === 'lax') {
    return normalized
  }
  return 'lax'
}

export function getSessionCookieOptions(isHttps?: boolean) {
  const sameSite = parseSameSite(process.env.COOKIE_SAME_SITE)

  const secure =
    sameSite === 'none'
      ? true
      : process.env.COOKIE_SECURE !== undefined
        ? process.env.COOKIE_SECURE.trim().toLowerCase() === 'true'
        : isHttps !== undefined
          ? isHttps
          : process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  }
}
