import { defineConfig, devices } from '@playwright/test'

const APP_HOST = process.env.APP_HOST?.trim() || 'localhost'
const APP_PORT = process.env.APP_PORT?.trim() || '5173'
const BASE_URL =
  process.env.E2E_BASE_URL?.trim() || `http://${APP_HOST}:${APP_PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'bun run dev',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
