import { defineConfig } from '@playwright/test'
// Read-only smoke against a deployed STAGE URL. Usage: STAGE_URL=https://... npx playwright test -c playwright.stage.config.ts
export default defineConfig({
  testDir: './e2e',
  testMatch: /stage\.spec\.ts/,
  use: { baseURL: process.env.STAGE_URL },
})
