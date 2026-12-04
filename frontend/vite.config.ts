import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { bffMiddlewarePlugin } from './src/server/vite-bff-plugin'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.BACKEND_ENDPOINT && !process.env.BACKEND_ENDPOINT) {
    process.env.BACKEND_ENDPOINT = env.BACKEND_ENDPOINT
  }
  if (env.ADMIN_REQUEST_WEBHOOK_URL && !process.env.ADMIN_REQUEST_WEBHOOK_URL) {
    process.env.ADMIN_REQUEST_WEBHOOK_URL = env.ADMIN_REQUEST_WEBHOOK_URL
  }
  if (env.VITE_ADMIN_EMAIL && !process.env.VITE_ADMIN_EMAIL) {
    process.env.VITE_ADMIN_EMAIL = env.VITE_ADMIN_EMAIL
  }
  if (env.NEXT_PUBLIC_ADMIN_EMAIL && !process.env.NEXT_PUBLIC_ADMIN_EMAIL) {
    process.env.NEXT_PUBLIC_ADMIN_EMAIL = env.NEXT_PUBLIC_ADMIN_EMAIL
  }

  return {
    plugins: [react(), bffMiddlewarePlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      allowedHosts: ['simutu.my.id'],
    },
    preview: {
      port: 5173,
      allowedHosts: ['simutu.my.id'],
    },
  }
})
