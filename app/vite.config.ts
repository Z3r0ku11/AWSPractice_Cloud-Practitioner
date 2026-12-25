/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localLogos } from './localLogos.ts'

export default defineConfig({
  plugins: [react(), localLogos()],
  base: './',
  // Local preview used by Playwright and manual review (npm run preview).
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  test: {
    environment: 'jsdom',
    globals: true,
    // Unit tests run with the courses API disconnected, whatever the developer has in .env.local.
    env: { VITE_COURSES_API_URL: '', VITE_COURSES_SIMULATED_LOGIN: '', VITE_COGNITO_DOMAIN: '', VITE_COGNITO_CLIENT_ID: '' },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})

