export const SESSION_COOKIE_NAME = 'simutu_session_token'

export function getBackendEndpoint(): string {
  return (
    process.env.BACKEND_ENDPOINT || 'https://server0.simutu.my.id'
  ).replace(/\/+$/, '')
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  }
}
