import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { bffMiddlewarePlugin } from './src/server/vite-bff-plugin'

const ENV_KEYS_TO_PROPAGATE = [
  'BACKEND_ENDPOINT',
  'ADMIN_REQUEST_WEBHOOK_URL',
  'VITE_ADMIN_EMAIL',
  'NEXT_PUBLIC_ADMIN_EMAIL',
  'APP_HOST',
  'APP_PORT',
  'APP_ALLOWED_HOSTS',
  'E2E_BASE_URL',
] as const

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ENV_KEYS_TO_PROPAGATE) {
    if (env[key] && !process.env[key]) {
      process.env[key] = env[key]
    }
  }

  const appHost = env.APP_HOST || 'localhost'
  const appPort = Number(env.APP_PORT || 5173)
  const allowedHosts = (env.APP_ALLOWED_HOSTS || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean)

  return {
    plugins: [react(), bffMiddlewarePlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      host: appHost,
      port: appPort,
      ...(allowedHosts.length > 0 ? { allowedHosts } : {}),
    },
    preview: {
      host: appHost,
      port: appPort,
      ...(allowedHosts.length > 0 ? { allowedHosts } : {}),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            mathjs: ['mathjs'],
            zod: ['zod'],
            tanstack: ['@tanstack/react-query'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  }
})
