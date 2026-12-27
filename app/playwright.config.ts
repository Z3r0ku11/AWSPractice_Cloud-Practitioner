import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 120000,
    // The courses specs intercept this address; nothing listens on it.
    env: { VITE_COURSES_API_URL: 'http://localhost:4000', VITE_COURSES_SIMULATED_LOGIN: '1' },
  },
})
